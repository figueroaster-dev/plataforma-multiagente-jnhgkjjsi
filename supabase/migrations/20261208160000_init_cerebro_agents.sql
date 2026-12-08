-- ============================================================
-- Cérebro Agents 0.0.13 — Persistência real no Supabase
-- Modelo de acesso desta fase: UM workspace compartilhado.
-- Qualquer usuário autenticado lê e escreve todos os dados.
-- ============================================================

-- ---------- Workspaces (seletor visual/demo) ----------
CREATE TABLE IF NOT EXISTS public.workspaces (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  plan TEXT NOT NULL,
  initials TEXT NOT NULL,
  color TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- Perfil do usuário autenticado ----------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'Admin',
  initials TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name, initials)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'name', ''), split_part(COALESCE(NEW.email, ''), '@', 1)),
    UPPER(SUBSTRING(REGEXP_REPLACE(COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'name', ''), split_part(COALESCE(NEW.email, ''), '@', 1)), '^\S+\s+', '') FROM 1 FOR 2))
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ---------- Agentes ----------
CREATE TABLE IF NOT EXISTS public.agents (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  purpose TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  channel TEXT NOT NULL DEFAULT 'WhatsApp',
  channel_type TEXT NOT NULL DEFAULT 'whatsapp',
  status TEXT NOT NULL DEFAULT 'rascunho',
  last_activity TEXT NOT NULL DEFAULT 'agora',
  instructions TEXT,
  initial_message TEXT,
  fallback_message TEXT,
  temperature NUMERIC(3,2) NOT NULL DEFAULT 0.3,
  model TEXT NOT NULL DEFAULT 'gpt-4o-mini',
  human_handoff_enabled BOOLEAN NOT NULL DEFAULT true,
  conversations_count INTEGER NOT NULL DEFAULT 0,
  api_integration JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- Fontes de conhecimento ----------
CREATE TABLE IF NOT EXISTS public.knowledge_bases (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pronto',
  size TEXT,
  description TEXT,
  sources_count INTEGER NOT NULL DEFAULT 1,
  error_message TEXT,
  file_name TEXT,
  file_size TEXT,
  site_url TEXT,
  faq_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Vínculo N:N agente ↔ fonte
CREATE TABLE IF NOT EXISTS public.agent_knowledge_links (
  agent_id TEXT NOT NULL REFERENCES public.agents(id) ON DELETE CASCADE,
  knowledge_base_id TEXT NOT NULL REFERENCES public.knowledge_bases(id) ON DELETE CASCADE,
  PRIMARY KEY (agent_id, knowledge_base_id)
);

-- ---------- Conversas + mensagens ----------
CREATE TABLE IF NOT EXISTS public.conversations (
  id TEXT PRIMARY KEY,
  contact_name TEXT NOT NULL,
  contact_phone_or_email TEXT NOT NULL DEFAULT '',
  channel TEXT NOT NULL DEFAULT 'WhatsApp',
  channel_type TEXT NOT NULL DEFAULT 'whatsapp',
  status TEXT NOT NULL DEFAULT 'aberta',
  last_message TEXT NOT NULL DEFAULT '',
  updated_at_text TEXT NOT NULL DEFAULT 'agora',
  assigned_agent_id TEXT REFERENCES public.agents(id) ON DELETE SET NULL,
  assigned_agent_name TEXT,
  assigned_human_id TEXT,
  assigned_human_name TEXT,
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  summary_notes TEXT,
  contact_details JSONB,
  sort_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender TEXT NOT NULL,
  sender_name TEXT NOT NULL DEFAULT '',
  text TEXT NOT NULL,
  timestamp_text TEXT NOT NULL DEFAULT '',
  seq INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation ON public.messages (conversation_id, seq);

-- ---------- Leads (CRM nativo) ----------
CREATE TABLE IF NOT EXISTS public.leads (
  id TEXT PRIMARY KEY,
  contact_name TEXT NOT NULL,
  company TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT,
  origin TEXT NOT NULL DEFAULT 'Outbound',
  assigned_agent_id TEXT,
  assigned_agent_name TEXT,
  assigned_user_id TEXT,
  assigned_user_name TEXT,
  assigned_team TEXT,
  stage TEXT NOT NULL DEFAULT 'novo',
  estimated_value NUMERIC(12,2) NOT NULL DEFAULT 0,
  last_conversation_text TEXT NOT NULL DEFAULT '',
  last_conversation_date TEXT NOT NULL DEFAULT '',
  linked_conversation_id TEXT,
  next_activity JSONB,
  qualification JSONB,
  ai_summary TEXT,
  sort_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at_text TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- Configurações por workspace (demo, mas salvas) ----------
CREATE TABLE IF NOT EXISTS public.workspace_settings (
  workspace_id TEXT PRIMARY KEY REFERENCES public.workspaces(id) ON DELETE CASCADE,
  ai_settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  crm_settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  whatsapp_connections JSONB NOT NULL DEFAULT '[]'::jsonb,
  users_list JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- RLS: qualquer usuário autenticado lê/escreve (workspace único compartilhado)
-- ============================================================
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_bases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_knowledge_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_settings ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  t TEXT;
  tables TEXT[] := ARRAY[
    'workspaces', 'profiles', 'agents', 'knowledge_bases',
    'agent_knowledge_links', 'conversations', 'messages',
    'leads', 'workspace_settings'
  ];
  op TEXT;
BEGIN
  FOREACH t IN ARRAY tables LOOP
    FOREACH op IN ARRAY ARRAY['select', 'insert', 'update', 'delete'] LOOP
      EXECUTE format(
        'DROP POLICY IF EXISTS %I ON public.%I',
        'shared_authenticated_' || op, t
      );
      IF op = 'select' THEN
        EXECUTE format(
          'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (true)', 'shared_authenticated_' || op, t);
      ELSIF op = 'insert' THEN
        EXECUTE format(
          'CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (true)', 'shared_authenticated_' || op, t);
      ELSIF op = 'update' THEN
        EXECUTE format(
          'CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (true) WITH CHECK (true)', 'shared_authenticated_' || op, t);
      ELSE
        EXECUTE format(
          'CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (true)', 'shared_authenticated_' || op, t);
      END IF;
    END LOOP;
  END LOOP;
END $$;

-- ============================================================
-- SEED: dados fictícios atuais do protótipo
-- ============================================================
INSERT INTO public.workspaces (id, name, plan, initials, color) VALUES
  ('cerebro-digital', 'Cérebro Digital', 'Enterprise', 'CD', '#7C5CFC'),
  ('cliente-demo', 'Cliente Demo', 'Pro', 'CD', '#2563EB'),
  ('nova-empresa', 'Nova Empresa', 'Starter', 'NE', '#059669')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.agents (id, name, purpose, description, channel, channel_type, status, last_activity, instructions, temperature, model, human_handoff_enabled, conversations_count) VALUES
  ('ag-1', 'Assistente Comercial', 'Vendas', 'Qualificação de leads B2B, apresentação de catálogo e dúvidas comerciais.', 'WhatsApp', 'whatsapp', 'ativo', 'há 2 min', 'Responda sempre em tom cordial, consultivo e profissional em português do Brasil. Ajude clientes a escolher produtos, colete informações da empresa e faça qualificação antes de solicitar agendamento comercial.', 0.3, 'gpt-4o-mini', true, 184),
  ('ag-2', 'Atendimento Geral', 'Atendimento', 'Resolução de dúvidas frequentes, horários de funcionamento e direcionamento.', 'Chat do site', 'webchat', 'ativo', 'há 15 min', 'Seja rápido e acolhedor. Responda perguntas gerais com base no FAQ oficial e direcione clientes para os setores corretos caso necessitem.', 0.2, 'gpt-4o-mini', true, 112),
  ('ag-3', 'Suporte Técnico', 'Suporte', 'Diagnóstico inicial de dúvidas técnicas e triagem de chamados.', 'Chat do site', 'webchat', 'rascunho', 'há 3 horas', 'Peça detalhes do problema apresentado e guie o usuário pelas etapas de conferência dos manuais em PDF.', 0.1, 'gpt-4o-mini', true, 0),
  ('ag-4', 'Agente de Vendas WhatsApp', 'Vendas', 'Recuperação de contatos inativos e ofertas sazonais.', 'WhatsApp', 'whatsapp', 'pausado', 'ontem', 'Aborde contatos com propostas exclusivas e mantenha tom descontraído sem ser invasivo.', 0.5, 'gpt-4o-mini', false, 51)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.knowledge_bases (id, name, type, status, size, description, sources_count, error_message, file_name, file_size, site_url, faq_items) VALUES
  ('kb-1', 'Manual do Cliente (PDF)', 'PDF', 'pronto', '4.2 MB', 'Manual de onboarding, produtos e termos de contratação.', 1, NULL, 'Manual_do_Cliente_2024.pdf', '4.2 MB', NULL, '[]'::jsonb),
  ('kb-2', 'FAQ do Site (Site)', 'Site', 'pronto', '18 URLs', 'Páginas públicas de perguntas e respostas sincronizadas.', 18, NULL, NULL, NULL, 'https://cerebrodigital.com.br/ajuda', '[]'::jsonb),
  ('kb-3', 'Perguntas Frequentes 2024 (FAQ)', 'FAQ', 'processando', '3 itens', 'Tabela estruturada de respostas padronizadas para vendas.', 3, NULL, NULL, NULL, NULL, '[{"id":"faq-1","pergunta":"Quais são as formas de pagamento aceitas?","resposta":"Aceitamos cartões de crédito em até 12x, boleto bancário e PIX com 5% de desconto."},{"id":"faq-2","pergunta":"Como funciona a garantia e o suporte técnico?","resposta":"Oferecemos garantia de 12 meses e suporte técnico via WhatsApp e chat em horário comercial."},{"id":"faq-3","pergunta":"Existe período de teste gratuito para os agentes?","resposta":"Sim, disponibilizamos 14 dias de teste com todas as funcionalidades liberadas."}]'::jsonb),
  ('kb-4', 'Base Corporativa (PDF)', 'PDF', 'erro', '12.8 MB', 'Documento confidencial com tabelas escaneadas não legíveis.', 1, 'Falha no processamento: documento protegido ou páginas sem OCR legível.', 'Politica_Seguranca_Corporativa.pdf', '12.8 MB', NULL, '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.agent_knowledge_links (agent_id, knowledge_base_id) VALUES
  ('ag-1', 'kb-1'), ('ag-1', 'kb-2'),
  ('ag-2', 'kb-1'),
  ('ag-3', 'kb-1'),
  ('ag-4', 'kb-2')
ON CONFLICT DO NOTHING;

INSERT INTO public.conversations (id, contact_name, contact_phone_or_email, channel, channel_type, status, last_message, updated_at_text, assigned_agent_id, assigned_agent_name, assigned_human_id, assigned_human_name, tags, summary_notes, contact_details, sort_at) VALUES
  ('conv-1', 'Juliana Mendes', '+55 (11) 98765-4321', 'WhatsApp', 'whatsapp', 'aguardando', 'Gostaria de agendar uma reunião comercial para 50 licenças da plataforma.', 'há 4 min', 'ag-1', 'Assistente Comercial', NULL, NULL, '["Lead B2B","Alta Prioridade","Enterprise","Orçamento"]'::jsonb, 'Lead qualificado. Quer proposta customizada para 50 assentos corporativos.', '{"phone":"+55 (11) 98765-4321","email":"juliana.mendes@grupoinova.com.br","company":"Grupo Inova Logística","location":"São Paulo, SP","totalPreviousConversations":3,"firstInteractionDate":"14 de Jan de 2024"}'::jsonb, NOW() - INTERVAL '4 minutes'),
  ('conv-2', 'Carlos Eduardo Rocha', 'carlos.rocha@techcorp.com.br', 'Chat do site', 'webchat', 'aguardando', 'Não estou conseguindo entender os limites do plano Enterprise.', 'há 18 min', 'ag-2', 'Atendimento Geral', NULL, NULL, '["Dúvida Comercial","Webchat","Retorno"]'::jsonb, 'Cliente perguntou sobre limites de tokens e instâncias dedicadas.', '{"email":"carlos.rocha@techcorp.com.br","phone":"+55 (19) 99762-1100","company":"TechCorp Sistemas","location":"Campinas, SP","totalPreviousConversations":1,"firstInteractionDate":"Ontem"}'::jsonb, NOW() - INTERVAL '18 minutes'),
  ('conv-3', 'Fernanda Becker', '+55 (41) 99123-8899', 'WhatsApp', 'whatsapp', 'aberta', 'Vou enviar nosso escopo técnico detalhado para análise.', 'há 32 min', 'ag-1', 'Assistente Comercial', 'u-1', 'Marcelo Figueiroa', '["Pré-venda","Urgente"]'::jsonb, 'Interessada no módulo WhatsApp oficial e integração com API interna.', '{"phone":"+55 (41) 99123-8899","email":"f.becker@beckerconsultoria.com.br","company":"Becker Consultoria","location":"Curitiba, PR","totalPreviousConversations":4,"firstInteractionDate":"02 de Fev de 2024"}'::jsonb, NOW() - INTERVAL '32 minutes'),
  ('conv-4', 'Lucas Albuquerque', 'lucas@albuquerque.adv.br', 'Chat do site', 'webchat', 'resolvida', 'Perfeito, obrigado pelas respostas!', 'ontem às 17:40', 'ag-2', 'Atendimento Geral', 'u-2', 'Amanda Silveira', '["Encerrado","Suporte"]'::jsonb, 'Dúvidas de LGPD esclarecidas com link para a política de privacidade.', '{"email":"lucas@albuquerque.adv.br","phone":"+55 (21) 98844-3322","company":"Albuquerque Advocacia Empresarial","location":"Rio de Janeiro, RJ","totalPreviousConversations":2,"firstInteractionDate":"10 de Fev de 2024"}'::jsonb, NOW() - INTERVAL '1 day'),
  ('conv-5', 'Mariana Duarte', '+55 (31) 98711-2233', 'WhatsApp', 'whatsapp', 'aberta', 'Poderiam me informar se existe desconto para pagamento anual?', 'há 1 hora', 'ag-1', 'Assistente Comercial', NULL, NULL, '["Orçamento","WhatsApp"]'::jsonb, 'Lead com potencial de fechamento de contrato anual.', '{"phone":"+55 (31) 98711-2233","email":"mariana.duarte@clinicaviver.com.br","company":"Clínica Viver Bem","location":"Belo Horizonte, MG","totalPreviousConversations":1,"firstInteractionDate":"Hoje"}'::jsonb, NOW() - INTERVAL '1 hour'),
  ('conv-6', 'Rodrigo Vasconcelos', 'rodrigo.v@varejoexpress.com', 'Chat do site', 'webchat', 'resolvida', 'Tudo certo, já consegui testar o widget no meu ambiente local.', 'ontem às 14:15', 'ag-3', 'Suporte Técnico', 'u-3', 'Roberto Dantas', '["Suporte","Resolvido"]'::jsonb, 'Ajuda com o script de incorporação do chat no site.', '{"email":"rodrigo.v@varejoexpress.com","phone":"+55 (51) 98112-9988","company":"Varejo Express","location":"Porto Alegre, RS","totalPreviousConversations":5,"firstInteractionDate":"05 de Jan de 2024"}'::jsonb, NOW() - INTERVAL '1 day 2 hours')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.messages (id, conversation_id, sender, sender_name, text, timestamp_text, seq) VALUES
  ('m1',  'conv-1', 'user',  'Juliana Mendes',        'Olá! Sou diretora de operações e estamos avaliando o Cérebro Agents para o nosso time.', '10:40', 1),
  ('m2',  'conv-1', 'agent', 'Assistente Comercial',  'Olá Juliana! Muito prazer. Fico feliz em ajudar. Quantos agentes vocês estimam colocar em operação no primeiro momento?', '10:41', 2),
  ('m3',  'conv-1', 'user',  'Juliana Mendes',        'Gostaria de agendar uma reunião comercial para 50 licenças da plataforma.', '10:43', 3),
  ('m4',  'conv-2', 'user',  'Carlos Rocha',          'Bom dia! Onde encontro o comparativo detalhado entre os planos?', '10:22', 1),
  ('m5',  'conv-2', 'agent', 'Atendimento Geral',     'Bom dia Carlos! Nossos planos atendem desde empresas iniciando com 1 agente até estruturas dedicadas no Enterprise.', '10:23', 2),
  ('m6',  'conv-2', 'user',  'Carlos Rocha',          'Não estou conseguindo entender os limites do plano Enterprise.', '10:29', 3),
  ('m7',  'conv-3', 'user',  'Fernanda Becker',       'Oi! Vocês integram direto com o WhatsApp Business oficial?', '09:55', 1),
  ('m8',  'conv-3', 'agent', 'Assistente Comercial',  'Olá Fernanda! Sim, a plataforma foi concebida para integração com WhatsApp através das APIs oficiais.', '09:56', 2),
  ('m9',  'conv-3', 'user',  'Fernanda Becker',       'Qual é o prazo médio de implementação de um agente de vendas?', '10:15', 3),
  ('m9-hum', 'conv-3', 'human', 'Marcelo Figueiroa',  'Olá Fernanda, tudo bem? Assumi o atendimento para te dar mais agilidade. O prazo médio de homologação do número é de 24h e você já pode rodar!', '10:18', 4),
  ('m9-user2', 'conv-3', 'user', 'Fernanda Becker',   'Vou enviar nosso escopo técnico detalhado para análise.', '10:20', 5),
  ('m10', 'conv-4', 'user',  'Lucas Albuquerque',     'Como vocês tratam a privacidade dos dados das conversas segundo a LGPD?', '17:35', 1),
  ('m11', 'conv-4', 'agent', 'Atendimento Geral',     'Olá Lucas! Todos os dados são criptografados em repouso e trânsito com isolamento de tenant.', '17:36', 2),
  ('m11-hum', 'conv-4', 'human', 'Amanda Silveira',   'Caso precise do anexo de conformidade jurídica DPA, podemos encaminhar em PDF por e-mail.', '17:38', 3),
  ('m12', 'conv-4', 'user',  'Lucas Albuquerque',     'Perfeito, obrigado pelas respostas!', '17:39', 4),
  ('m13', 'conv-5', 'user',  'Mariana Duarte',        'Olá, bom dia! Gostei muito da demonstração do agente de agendamento.', '09:10', 1),
  ('m14', 'conv-5', 'agent', 'Assistente Comercial',  'Bom dia Mariana! Que excelente notícia! Qual é o tamanho da sua equipe atual de recepção?', '09:11', 2),
  ('m15', 'conv-5', 'user',  'Mariana Duarte',        'Poderiam me informar se existe desconto para pagamento anual?', '09:15', 3),
  ('m16', 'conv-6', 'user',  'Rodrigo Vasconcelos',   'Olá suporte, como injeto o widget do webchat em uma SPA React?', '14:02', 1),
  ('m17', 'conv-6', 'human', 'Roberto Dantas',        'Olá Rodrigo! Basta importar nosso script no index.html ou usar o hook useChatWidget que disponibilizamos no repositório.', '14:08', 2),
  ('m18', 'conv-6', 'user',  'Rodrigo Vasconcelos',   'Tudo certo, já consegui testar o widget no meu ambiente local.', '14:15', 3)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.leads (id, contact_name, company, phone, email, origin, assigned_agent_id, assigned_agent_name, assigned_user_id, assigned_user_name, assigned_team, stage, estimated_value, last_conversation_text, last_conversation_date, linked_conversation_id, next_activity, qualification, ai_summary, created_at_text, sort_at) VALUES
  ('lead-1', 'Juliana Mendes', 'Grupo Inova Logística', '+55 (11) 98765-4321', 'juliana.mendes@grupoinova.com.br', 'WhatsApp', 'ag-1', 'Assistente Comercial', 'u-1', 'Marcelo Figueiroa', 'Vendas Enterprise', 'reuniao_agendada', 48000, 'Gostaria de agendar uma reunião comercial para 50 licenças da plataforma.', 'Hoje às 10:43', 'conv-1', '{"id":"act-1","type":"reuniao","title":"Apresentação Executiva (Demo Enterprise)","dueDate":"Amanhã às 14:30","status":"pendente","assigneeName":"Marcelo Figueiroa"}'::jsonb, '{"segment":"Logística & Transporte","budget":"R$ 40k - 60k anuais","decisionTimeline":"Até 30 dias","headcount":"150 funcionários","score":94,"needsSummary":"Triagem automática em WhatsApp corporativo de frotas e integração com SAP/ERP."}'::jsonb, 'Lead corporativo de alto potencial. Tomadora de decisão com urgência de implantação para o trimestre. Solicitou 50 assentos.', '14 de Jan de 2024', NOW() - INTERVAL '4 minutes'),
  ('lead-2', 'Carlos Eduardo Rocha', 'TechCorp Sistemas', '+55 (19) 99762-1100', 'carlos.rocha@techcorp.com.br', 'Chat do site', 'ag-2', 'Atendimento Geral', 'u-4', 'Camila Guimarães', 'SDR Inbound', 'qualificado', 18500, 'Não estou conseguindo entender os limites do plano Enterprise.', 'Hoje às 10:29', 'conv-2', '{"id":"act-2","type":"ligacao","title":"Alinhar dimensionamento de tokens e instâncias","dueDate":"Hoje às 16:00","status":"pendente","assigneeName":"Camila Guimarães"}'::jsonb, '{"segment":"SaaS B2B / Software","budget":"R$ 15k - 25k anuais","decisionTimeline":"Em avaliação técnica","headcount":"45 funcionários","score":78,"needsSummary":"Dúvidas em escala de tokens e isolamento multitenant."}'::jsonb, 'CTO avaliando viabilidade de substituir chatbot interno pelo Cérebro Agents. Focado em estabilidade de API.', 'Ontem', NOW() - INTERVAL '18 minutes'),
  ('lead-3', 'Fernanda Becker', 'Becker Consultoria', '+55 (41) 99123-8899', 'f.becker@beckerconsultoria.com.br', 'WhatsApp', 'ag-1', 'Assistente Comercial', 'u-1', 'Marcelo Figueiroa', 'Vendas Enterprise', 'proposta_enviada', 32000, 'Vou enviar nosso escopo técnico detalhado para análise.', 'Hoje às 10:20', 'conv-3', '{"id":"act-3","type":"proposta","title":"Follow-up de aceite de proposta comercial","dueDate":"Sexta-feira às 11:00","status":"pendente","assigneeName":"Marcelo Figueiroa"}'::jsonb, '{"segment":"Consultoria Empresarial","budget":"R$ 30k anuais","decisionTimeline":"Imediato após homologação de número","headcount":"28 consultores","score":88,"needsSummary":"Necessidade de WhatsApp oficial e transbordo rápido para equipe de plantão."}'::jsonb, 'Proposta formal já encaminhada. Aguardando conferência jurídica de anexo DPA/LGPD.', '02 de Fev de 2024', NOW() - INTERVAL '32 minutes'),
  ('lead-4', 'Mariana Duarte', 'Clínica Viver Bem', '+55 (31) 98711-2233', 'mariana.duarte@clinicaviver.com.br', 'WhatsApp', 'ag-1', 'Assistente Comercial', 'u-2', 'Amanda Silveira', 'Closer Mid-Market', 'em_negociacao', 24000, 'Poderiam me informar se existe desconto para pagamento anual?', 'Hoje às 09:15', 'conv-5', '{"id":"act-4","type":"whatsapp","title":"Apresentar condições de desconto para plano anual","dueDate":"Hoje às 15:00","status":"pendente","assigneeName":"Amanda Silveira"}'::jsonb, '{"segment":"Saúde & Clínicas","budget":"R$ 20k - 30k anuais","decisionTimeline":"Até o fim desta semana","headcount":"18 médicos e atendentes","score":85,"needsSummary":"Agendamento de consultas via WhatsApp sem intervenção da recepcionista."}'::jsonb, 'Negociação final em andamento. Cliente validou o piloto de agendamento e quer fechar anual com 10% de desconto.', 'Hoje', NOW() - INTERVAL '1 hour'),
  ('lead-5', 'Lucas Albuquerque', 'Albuquerque Advocacia Empresarial', '+55 (21) 98844-3322', 'lucas@albuquerque.adv.br', 'Chat do site', 'ag-2', 'Atendimento Geral', 'u-2', 'Amanda Silveira', 'Closer Mid-Market', 'ganho', 14400, 'Perfeito, obrigado pelas respostas!', 'Ontem às 17:39', 'conv-4', '{"id":"act-5","type":"tarefa","title":"Kick-off de onboarding e implantação da base de conhecimento","dueDate":"Segunda-feira às 10:00","status":"pendente","assigneeName":"Roberto Dantas"}'::jsonb, '{"segment":"Jurídico","budget":"R$ 14.4k anuais","decisionTimeline":"Concluído","headcount":"12 advogados","score":90,"needsSummary":"Triagem de novos clientes e FAQs sobre áreas de atuação."}'::jsonb, 'Contrato assinado. Cliente optou pelo plano Pro com agente de triagem no site.', '10 de Fev de 2024', NOW() - INTERVAL '1 day'),
  ('lead-6', 'Rodrigo Vasconcelos', 'Varejo Express', '+55 (51) 98112-9988', 'rodrigo.v@varejoexpress.com', 'Campanha Meta Ads', 'ag-3', 'Suporte Técnico', NULL, NULL, 'Fila sem responsável', 'novo', 9800, 'Tudo certo, já consegui testar o widget no meu ambiente local.', 'Ontem às 14:15', 'conv-6', '{"id":"act-6","type":"ligacao","title":"Primeiro contato SDR para qualificação","dueDate":"Hoje às 17:00","status":"pendente","assigneeName":"Pendente de atribuição"}'::jsonb, '{"segment":"Varejo Online","budget":"A definir","decisionTimeline":"Em prospecção","headcount":"35 funcionários","score":52,"needsSummary":"Testando widget em ambiente local."}'::jsonb, 'Lead novo vindo de anúncio no Meta Ads. Precisa de contato humano para qualificar volume de chat.', 'Ontem', NOW() - INTERVAL '1 day 2 hours'),
  ('lead-7', 'Patricia Linhares', 'Nova Era Farmacêutica', '+55 (11) 97123-0099', 'p.linhares@novaerafarma.com.br', 'Indicação', 'ag-1', 'Assistente Comercial', 'u-1', 'Marcelo Figueiroa', 'Vendas Enterprise', 'novo', 65000, 'Recebi indicação do grupo Inova e quero estruturar SAC 24/7 com IA.', 'Hoje às 08:30', NULL, '{"id":"act-7","type":"whatsapp","title":"Enviar apresentação institucional do Cérebro Agents","dueDate":"Hoje às 14:00","status":"pendente","assigneeName":"Marcelo Figueiroa"}'::jsonb, '{"segment":"Farmacêutico / Distribuição","budget":"R$ 60k - 80k anuais","decisionTimeline":"Próximos 15 dias","headcount":"210 funcionários","score":96,"needsSummary":"Atendimento contínuo ao consumidor com integração a catálogo de bulas."}'::jsonb, 'Lead indicado de altíssimo valor e alta propensão de fechamento.', 'Hoje', NOW() - INTERVAL '2 hours')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.workspace_settings (workspace_id, ai_settings, crm_settings, whatsapp_connections, users_list) VALUES
  ('cerebro-digital',
   '{"provider":"openai","model":"gpt-4o","byokEnabled":false,"maskedKeyExample":"sk-proj-•••••••••••••••••••••••••demo","temperatureDefault":0.3,"status":"conexao_demonstrativa","lastTestedAt":"Hoje às 11:20"}'::jsonb,
   '{"mode":"nativo","activeProvider":null,"events":{"onNewLead":true,"onLeadQualified":true,"onStageChange":true,"onAssigneeChange":true,"onConversationSummary":true,"onConversationClosed":false},"fieldMappings":[{"platformField":"contactName","crmField":"Nome do Contato","required":true},{"platformField":"company","crmField":"Nome da Organização","required":true},{"platformField":"phone","crmField":"Telefone Celular","required":true},{"platformField":"email","crmField":"E-mail Comercial","required":false},{"platformField":"origin","crmField":"Origem da Oportunidade","required":false},{"platformField":"estimatedValue","crmField":"Valor Estimado (R$)","required":false},{"platformField":"aiSummary","crmField":"Resumo Gerado pela IA","required":false},{"platformField":"stage","crmField":"Etapa do Pipeline","required":true}],"distributionRules":[{"id":"rule-1","name":"Leads de WhatsApp Corporativo","type":"por_equipe","description":"Direciona contatos vindos de WhatsApp para o time comercial Enterprise.","targetTeamOrUser":"Vendas Enterprise","isActive":true},{"id":"rule-2","name":"Distribuição Round-Robin Inbound","type":"round_robin","description":"Alterna leads qualificados pelo agente entre Amanda Silveira e Camila Guimarães.","targetTeamOrUser":"Amanda Silveira / Camila Guimarães","isActive":true},{"id":"rule-3","name":"Chat do Site para SDR","type":"por_origem","description":"Leads captados via widget webchat entram diretamente para a fila SDR Inbound.","targetTeamOrUser":"SDR Inbound","isActive":true},{"id":"rule-4","name":"Grandes Contas (Valor > R$ 30k)","type":"por_assunto","description":"Propostas com mais de 30 assentos são atribuídas a Marcelo Figueiroa.","targetTeamOrUser":"Marcelo Figueiroa (Admin)","isActive":true}],"unassignedQueueEnabled":true,"unassignedQueueCount":1,"lastSyncAt":"Hoje às 10:45 (Simulação)"}'::jsonb,
   '[{"id":"wa-conn-1","workspaceId":"cerebro-digital","providerType":"meta_cloud_api","displayName":"Número Comercial Matriz","phoneNumber":"+55 (11) 98765-4321","status":"conectado_demonstracao","connectedAt":"15 de Jan de 2024","lastCheckedAt":"Há 5 min","notes":"Canal oficial configurado via Meta Cloud API corporativa (demonstração)."},{"id":"wa-conn-2","workspaceId":"cerebro-digital","providerType":"evolution_api","subType":"evolution_baileys","displayName":"WhatsApp Web - Instância de Testes","phoneNumber":"+55 (11) 97654-3210","status":"atencao_conexao","connectedAt":"02 de Fev de 2024","lastCheckedAt":"Há 12 min","notes":"Sessão Baileys experimental sujeita a reconexão por QR Code."}]'::jsonb,
   '[{"id":"u-1","name":"Marcelo Figueiroa","email":"marcelo@cerebrodigital.com.br","role":"Admin","initials":"MF","addedAt":"12 Jan 2024"},{"id":"u-2","name":"Amanda Silveira","email":"amanda.silveira@cerebrodigital.com.br","role":"Editor","initials":"AS","addedAt":"03 Fev 2024"},{"id":"u-3","name":"Roberto Dantas","email":"roberto@cerebrodigital.com.br","role":"Operador","initials":"RD","addedAt":"19 Mar 2024"},{"id":"u-4","name":"Camila Guimarães","email":"camila.vendas@cerebrodigital.com.br","role":"Operador","initials":"CG","addedAt":"10 Abr 2024"}]'::jsonb)
ON CONFLICT (workspace_id) DO NOTHING;

-- ============================================================
-- Contas de teste (Filipe Andrade e usuário principal) foram
-- provisionadas UMA ÚNICA VEZ diretamente no ambiente Supabase
-- durante a migração — dados de acesso não ficam neste arquivo
-- (repositório sincroniza com GitHub). Novos usuários entram
-- pelo cadastro na tela de login.
-- ============================================================
