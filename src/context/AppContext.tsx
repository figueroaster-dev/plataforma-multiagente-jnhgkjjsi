import React, { createContext, useContext, useEffect, useState } from 'react'
import {
  Workspace,
  WorkspaceId,
  Agent,
  KnowledgeBase,
  Conversation,
  ConversationStatus,
  WorkspaceUser,
  WhatsAppConnectionConfig,
  CompanyAISettings,
  Lead,
  LeadStageId,
  LeadStageConfig,
  CRMSettings,
  CRMOperationMode,
  CRMProviderId,
} from '@/types/domain'
import {
  INITIAL_WORKSPACES,
  WORKSPACE_USERS,
  DEFAULT_LEAD_STAGES,
  INITIAL_COMPANY_AI_SETTINGS,
  INITIAL_WHATSAPP_CONNECTIONS,
  INITIAL_CRM_SETTINGS,
} from '@/data/mockData'
import { useToast } from '@/hooks/use-toast'
import * as db from '@/lib/data-service'
import { useAuth } from '@/hooks/use-auth'

interface AppContextType {
  workspaces: Workspace[]
  currentWorkspace: Workspace
  switchWorkspace: (id: WorkspaceId) => void

  loading: boolean
  reload: () => Promise<void>

  agents: Agent[]
  getAgentById: (id: string) => Agent | undefined
  updateAgent: (agent: Partial<Agent> & { id: string }) => Promise<void>
  deleteAgent: (id: string) => Promise<void>
  createAgent: (
    agentData: Omit<Agent, 'id' | 'lastActivity' | 'conversationsCount'> & { id?: string },
  ) => Promise<Agent>
  syncKnowledgeBasesForAgent: (agentId: string, knowledgeIds: string[]) => Promise<void>
  dataVersion: number
  reloadLeads: () => Promise<void>

  knowledgeBases: KnowledgeBase[]
  addKnowledgeBaseDemo: () => void
  createKnowledgeBase: (
    data: Omit<KnowledgeBase, 'id' | 'updatedAt' | 'linkedAgentIds'> & {
      id?: string
      linkedAgentIds?: string[]
    },
  ) => Promise<KnowledgeBase>
  updateKnowledgeBase: (data: Partial<KnowledgeBase> & { id: string }) => Promise<void>
  deleteKnowledgeBase: (id: string) => Promise<void>
  unlinkKnowledgeBaseFromAgent: (knowledgeId: string, agentId: string) => Promise<void>

  conversations: Conversation[]
  selectedConversationId: string | null
  setSelectedConversationId: (id: string | null) => void
  addMessageToConversation: (convId: string, text: string, senderName?: string) => Promise<void>
  assignConversationAgent: (convId: string, agentId: string) => Promise<void>
  assignConversationHuman: (convId: string, humanUserId: string | null) => Promise<void>
  takeOverConversation: (convId: string) => Promise<void>
  updateConversationStatus: (convId: string, status: ConversationStatus) => Promise<void>
  addConversationTag: (convId: string, tag: string) => Promise<void>
  removeConversationTag: (convId: string, tag: string) => Promise<void>
  resolveConversation: (convId: string) => Promise<void>
  returnToAgent: (convId: string) => Promise<void>

  users: WorkspaceUser[]

  // Conexões de WhatsApp (salvas por workspace, mas ainda demonstrativas na interface)
  whatsAppConnections: WhatsAppConnectionConfig[]
  addWhatsAppConnection: (
    conn: Omit<WhatsAppConnectionConfig, 'id' | 'workspaceId'>,
  ) => Promise<WhatsAppConnectionConfig>
  updateWhatsAppConnectionStatus: (id: string, status: WhatsAppConnectionConfig['status']) => void
  removeWhatsAppConnection: (id: string) => Promise<void>

  // Configurações de Modelos de IA da Empresa (salvas por workspace)
  companyAISettings: CompanyAISettings
  updateCompanyAISettings: (settings: Partial<CompanyAISettings>) => Promise<void>
  testAIConnectionSimulation: () => Promise<{
    success: boolean
    latencyMs: number
    message: string
  }>

  // ==========================================
  // CRM NATIVO & LEADS
  // ==========================================
  leads: Lead[]
  leadStages: LeadStageConfig[]
  selectedLeadId: string | null
  setSelectedLeadId: (id: string | null) => void
  getLeadById: (id: string) => Lead | undefined
  getLeadByConversationId: (conversationId: string) => Lead | undefined
  updateLeadStage: (leadId: string, newStage: LeadStageId) => Promise<void>
  assignLeadOwner: (
    leadId: string,
    options: { userId?: string; userName?: string; team?: string },
  ) => Promise<void>
  updateLead: (leadId: string, updates: Partial<Lead>) => Promise<void>
  createLead: (lead: Omit<Lead, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Lead>
  crmSettings: CRMSettings
  updateCRMSettings: (settings: Partial<CRMSettings>) => Promise<void>
  simulateCRMSync: (providerId?: CRMProviderId) => Promise<{ success: boolean; message: string }>
}

const AppContext = createContext<AppContextType | undefined>(undefined)

const WORKSPACE_ID: WorkspaceId = 'cerebro-digital'

function nowTimeStr(): string {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toast } = useToast()
  const { user } = useAuth()
  const [workspaces] = useState<Workspace[]>(INITIAL_WORKSPACES)
  const [loading, setLoading] = useState(true)
  const [dataVersion, setDataVersion] = useState(0)

  const [agents, setAgents] = useState<Agent[]>([])
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([])
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [leads, setLeads] = useState<Lead[]>([])
  const [whatsAppConnections, setWhatsAppConnections] = useState<WhatsAppConnectionConfig[]>(
    INITIAL_WHATSAPP_CONNECTIONS,
  )
  const [companyAISettings, setCompanyAISettings] = useState<CompanyAISettings>(
    INITIAL_COMPANY_AI_SETTINGS,
  )
  const [crmSettings, setCrmSettings] = useState<CRMSettings>(INITIAL_CRM_SETTINGS)

  const [currentWorkspaceId, setCurrentWorkspaceId] = useState<WorkspaceId>(WORKSPACE_ID)
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>('conv-1')
  const [users] = useState<WorkspaceUser[]>(WORKSPACE_USERS)
  const [leadStages] = useState<LeadStageConfig[]>(DEFAULT_LEAD_STAGES)
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null)

  const currentWorkspace = workspaces.find((w) => w.id === currentWorkspaceId) || workspaces[0]

  const reload = React.useCallback(async () => {
    try {
      const [wss, ags, kbs, convs, lds] = await Promise.all([
        db.fetchWorkspaces(),
        db.listAgents(),
        db.listKnowledge(),
        db.listConversations(),
        db.listLeads(),
      ])
      if (wss.length > 0) setWorkspacesFromDb(workspaces, wss)
      setAgents(ags)
      setKnowledgeBases(kbs)
      setConversations(convs)
      setLeads(lds)
      const settings = await db.fetchWorkspaceSettings(WORKSPACE_ID)
      if (settings.aiSettings && Object.keys(settings.aiSettings).length > 0) {
        setCompanyAISettings(settings.aiSettings as unknown as CompanyAISettings)
      }
      if (settings.crmSettings && Object.keys(settings.crmSettings).length > 0) {
        setCrmSettings(settings.crmSettings as unknown as CRMSettings)
      }
      if ((settings.whatsappConnections as unknown[]).length > 0) {
        setWhatsAppConnections(
          settings.whatsappConnections as unknown as WhatsAppConnectionConfig[],
        )
      }
      if ((settings.usersList as unknown[]).length > 0) {
        setUsersListState(settings.usersList as unknown as WorkspaceUser[])
      }
    } catch (err) {
      console.error('Falha ao carregar dados do Supabase', err)
      toast({
        title: 'Erro ao carregar dados',
        description: 'Não foi possível carregar os dados do servidor. Tente recarregar a página.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
      setDataVersion((v) => v + 1)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Estado local derivado de dados do banco (workspace/users são apenas visuais)
  const [dbWorkspaces, setDbWorkspaces] = useState<Workspace[]>([])
  const [usersListState, setUsersListState] = useState<WorkspaceUser[]>([])

  function setWorkspacesFromDb(local: Workspace[], remote: Workspace[]) {
    setDbWorkspaces(remote)
    void local
  }

  // Carrega quando o usuário autentica
  useEffect(() => {
    if (user) {
      setLoading(true)
      void reload()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  const effectiveWorkspaces = dbWorkspaces.length > 0 ? dbWorkspaces : workspaces
  const effectiveUsers = usersListState.length > 0 ? usersListState : users

  const switchWorkspace = (id: WorkspaceId) => {
    setCurrentWorkspaceId(id)
    const target = effectiveWorkspaces.find((w) => w.id === id)
    toast({
      title: 'Espaço de trabalho alterado',
      description: `Ambiente ativo alternado para "${target?.name}". (Demonstração)`,
    })
  }

  const getAgentById = (id: string) => agents.find((a) => a.id === id)

  const updateAgent = async (updated: Partial<Agent> & { id: string }) => {
    const { id, ...changes } = updated
    setAgents((prev) => prev.map((item) => (item.id === id ? { ...item, ...updated } : item)))
    try {
      await db.updateAgent(id, changes)
    } catch (err) {
      console.error('Falha ao salvar agente', err)
      toast({
        title: 'Erro ao salvar agente',
        description: 'A alteração não foi persistida no servidor.',
        variant: 'destructive',
      })
      await reload()
    }
  }

  const deleteAgent = async (id: string) => {
    setAgents((prev) => prev.filter((item) => item.id !== id))
    setKnowledgeBases((prev) =>
      prev.map((kb) =>
        kb.linkedAgentIds.includes(id)
          ? { ...kb, linkedAgentIds: kb.linkedAgentIds.filter((agId) => agId !== id) }
          : kb,
      ),
    )
    try {
      await db.deleteAgent(id)
    } catch (err) {
      console.error('Falha ao excluir agente', err)
      toast({ title: 'Erro ao excluir agente', variant: 'destructive' })
      await reload()
    }
  }

  const createAgent = async (
    agentData: Omit<Agent, 'id' | 'lastActivity' | 'conversationsCount'> & { id?: string },
  ): Promise<Agent> => {
    const created = await db.createAgent({
      name: agentData.name,
      purpose: agentData.purpose,
      description: agentData.description,
      channel: agentData.channel,
      channelType: agentData.channelType,
      status: agentData.status || 'rascunho',
      instructions: agentData.instructions,
      initialMessage: agentData.initialMessage,
      fallbackMessage: agentData.fallbackMessage,
      temperature: agentData.temperature ?? 0.3,
      model: agentData.model ?? 'gpt-4o-mini',
      humanHandoffEnabled: agentData.humanHandoffEnabled ?? true,
      knowledgeIds: agentData.knowledgeBaseIds ?? [],
    } as any)
    const knowledgeIds: string[] = (created as any).knowledgeBaseIds ?? []
    const agentWithKb = { ...created, knowledgeBaseIds: knowledgeIds } as Agent
    setAgents((prev) => [agentWithKb, ...prev])
    if (knowledgeIds.length > 0) {
      setKnowledgeBases((prev) =>
        prev.map((kb) =>
          knowledgeIds.includes(kb.id) && !kb.linkedAgentIds.includes(created.id)
            ? { ...kb, linkedAgentIds: [...kb.linkedAgentIds, created.id] }
            : kb,
        ),
      )
    }
    return agentWithKb
  }

  const syncKnowledgeBasesForAgent = async (agentId: string, knowledgeIds: string[]) => {
    setAgents((prev) =>
      prev.map((a) => (a.id === agentId ? { ...a, knowledgeBaseIds: knowledgeIds } : a)),
    )
    setKnowledgeBases((prev) =>
      prev.map((kb) => {
        const shouldBeLinked = knowledgeIds.includes(kb.id)
        const isCurrentlyLinked = kb.linkedAgentIds.includes(agentId)
        if (shouldBeLinked && !isCurrentlyLinked) {
          return { ...kb, linkedAgentIds: [...kb.linkedAgentIds, agentId] }
        }
        if (!shouldBeLinked && isCurrentlyLinked) {
          return { ...kb, linkedAgentIds: kb.linkedAgentIds.filter((id) => id !== agentId) }
        }
        return kb
      }),
    )
    try {
      await db.setAgentKnowledge(agentId, knowledgeIds)
    } catch (err) {
      console.error('Falha ao salvar vínculos', err)
      toast({ title: 'Erro ao salvar vínculos', variant: 'destructive' })
    }
  }

  const addKnowledgeBaseDemo = () => {
    toast({
      title: 'Adicionar fonte de conhecimento',
      description: 'Interação apenas demonstrativa; nenhum upload real é realizado.',
    })
  }

  const createKnowledgeBase = async (
    data: Omit<KnowledgeBase, 'id' | 'updatedAt' | 'linkedAgentIds'> & {
      id?: string
      linkedAgentIds?: string[]
    },
  ): Promise<KnowledgeBase> => {
    const created = await db.createKnowledge({
      name: data.name.trim(),
      type: data.type,
      status: data.status || 'pronto',
      size: data.size,
      description: data.description,
      sourcesCount: data.sourcesCount ?? 1,
      errorMessage: data.errorMessage,
      fileName: data.fileName,
      fileSize: data.fileSize,
      siteUrl: data.siteUrl,
      faqItems: data.faqItems,
      linkedAgentIds: data.linkedAgentIds ?? [],
    } as any)
    setKnowledgeBases((prev) => [created, ...prev])
    if (created.linkedAgentIds.length > 0) {
      setAgents((prev) =>
        prev.map((ag) =>
          created.linkedAgentIds.includes(ag.id) &&
          !(ag.knowledgeBaseIds ?? []).includes(created.id)
            ? { ...ag, knowledgeBaseIds: [...(ag.knowledgeBaseIds ?? []), created.id] }
            : ag,
        ),
      )
    }
    toast({
      title: 'Fonte adicionada com sucesso!',
      description: `A base "${created.name}" foi cadastrada na biblioteca de Conhecimento.`,
    })
    return created
  }

  const updateKnowledgeBase = async (data: Partial<KnowledgeBase> & { id: string }) => {
    setKnowledgeBases((prev) =>
      prev.map((kb) =>
        kb.id === data.id ? { ...kb, ...data, updatedAt: `Hoje às ${nowTimeStr()}` } : kb,
      ),
    )
    try {
      await db.updateKnowledge(data.id, data)
    } catch (err) {
      console.error('Falha ao atualizar fonte', err)
      toast({ title: 'Erro ao atualizar fonte', variant: 'destructive' })
    }
    toast({
      title: 'Fonte atualizada com sucesso!',
      description: 'As alterações na base de conhecimento foram salvas.',
    })
  }

  const deleteKnowledgeBase = async (id: string) => {
    const target = knowledgeBases.find((kb) => kb.id === id)
    setKnowledgeBases((prev) => prev.filter((kb) => kb.id !== id))
    setAgents((prev) =>
      prev.map((agent) =>
        agent.knowledgeBaseIds?.includes(id)
          ? { ...agent, knowledgeBaseIds: agent.knowledgeBaseIds.filter((kbId) => kbId !== id) }
          : agent,
      ),
    )
    try {
      await db.deleteKnowledge(id)
    } catch (err) {
      console.error('Falha ao excluir fonte', err)
      toast({ title: 'Erro ao excluir fonte', variant: 'destructive' })
      await reload()
    }
  }

  const unlinkKnowledgeBaseFromAgent = async (knowledgeId: string, agentId: string) => {
    setKnowledgeBases((prev) =>
      prev.map((kb) =>
        kb.id === knowledgeId
          ? { ...kb, linkedAgentIds: kb.linkedAgentIds.filter((agId) => agId !== agentId) }
          : kb,
      ),
    )
    setAgents((prev) =>
      prev.map((ag) =>
        ag.id === agentId
          ? {
              ...ag,
              knowledgeBaseIds: (ag.knowledgeBaseIds || []).filter((kbId) => kbId !== knowledgeId),
            }
          : ag,
      ),
    )
    try {
      await db.setAgentKnowledge(
        agentId,
        (getAgentById(agentId)?.knowledgeBaseIds ?? []).filter((kbId) => kbId !== knowledgeId),
      )
    } catch (err) {
      console.error('Falha ao remover vínculo', err)
      toast({ title: 'Erro ao remover vínculo', variant: 'destructive' })
    }
  }

  const addMessageToConversation = async (
    convId: string,
    text: string,
    senderName = user?.name || 'Atendente',
  ) => {
    const trimmed = text.trim()
    if (!trimmed) return

    const timeStr = nowTimeStr()

    const newMsg = {
      id: `msg-${Date.now()}`,
      sender: 'human' as const,
      senderName,
      text: trimmed,
      timestamp: timeStr,
    }

    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? {
              ...c,
              lastMessage: trimmed,
              updatedAt: 'agora',
              assignedHumanName: c.assignedHumanName || senderName,
              messages: [...c.messages, newMsg],
            }
          : c,
      ),
    )

    try {
      await db.sendMessage(convId, {
        sender: 'human',
        senderName,
        text: trimmed,
        timestamp: timeStr,
      })
    } catch (err) {
      console.error('Falha ao enviar mensagem', err)
      toast({ title: 'Erro ao enviar mensagem', variant: 'destructive' })
    }
  }

  const assignConversationAgent = async (convId: string, agentId: string) => {
    const ag = agents.find((a) => a.id === agentId)
    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? {
              ...c,
              assignedAgentId: agentId,
              assignedAgentName: ag ? ag.name : c.assignedAgentName,
            }
          : c,
      ),
    )
    try {
      await db.updateConversation(convId, {
        assignedAgentId: agentId,
        assignedAgentName: ag?.name,
      })
    } catch (err) {
      console.error('Falha ao atribuir agente', err)
      toast({ title: 'Erro ao atribuir agente', variant: 'destructive' })
    }
  }

  const assignConversationHuman = async (convId: string, humanUserId: string | null) => {
    const userTarget = humanUserId ? effectiveUsers.find((u) => u.id === humanUserId) : null
    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? {
              ...c,
              assignedHumanId: userTarget ? userTarget.id : undefined,
              assignedHumanName: userTarget ? userTarget.name : undefined,
            }
          : c,
      ),
    )
    try {
      await db.updateConversation(convId, {
        assignedHumanId: userTarget?.id,
        assignedHumanName: userTarget?.name,
      })
    } catch (err) {
      console.error('Falha ao atribuir atendente', err)
      toast({ title: 'Erro ao atribuir atendente', variant: 'destructive' })
    }
  }

  const takeOverConversation = async (convId: string) => {
    const currentUser = {
      id: 'auth-user',
      name: user?.name || 'Atendente',
    }
    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? {
              ...c,
              assignedHumanId: currentUser.id,
              assignedHumanName: currentUser.name,
              status: c.status === 'resolvida' ? 'aberta' : c.status,
            }
          : c,
      ),
    )
    try {
      await db.updateConversation(convId, {
        assignedHumanId: currentUser.id,
        assignedHumanName: currentUser.name,
      })
    } catch (err) {
      console.error('Falha ao assumir conversa', err)
      toast({ title: 'Erro ao assumir conversa', variant: 'destructive' })
    }
  }

  const updateConversationStatus = async (convId: string, status: ConversationStatus) => {
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== convId) return c
        const updated = { ...c, status, updatedAt: 'Agora' }
        if (status === 'resolvida' && !c.tags.includes('resolvida')) {
          updated.tags = [...c.tags, 'resolvida']
        }
        return updated
      }),
    )
    try {
      await db.updateConversation(convId, { status })
      if (status === 'resolvida') {
        const conv = conversations.find((c) => c.id === convId)
        if (conv && !conv.tags.includes('resolvida')) {
          await db.updateConversation(convId, { tags: [...conv.tags, 'resolvida'] })
        }
      }
    } catch (err) {
      console.error('Falha ao atualizar status', err)
      toast({ title: 'Erro ao atualizar status', variant: 'destructive' })
    }
  }

  const addConversationTag = async (convId: string, tag: string) => {
    const cleanTag = tag.trim()
    if (!cleanTag) return
    const conv = conversations.find((c) => c.id === convId)
    if (!conv || conv.tags.includes(cleanTag)) return
    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, tags: [...c.tags, cleanTag] } : c)),
    )
    try {
      await db.updateConversation(convId, { tags: [...conv.tags, cleanTag] })
    } catch (err) {
      console.error('Falha ao adicionar etiqueta', err)
      toast({ title: 'Erro ao adicionar etiqueta', variant: 'destructive' })
    }
  }

  const removeConversationTag = async (convId: string, tagToRemove: string) => {
    const conv = conversations.find((c) => c.id === convId)
    if (!conv) return
    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId ? { ...c, tags: c.tags.filter((t) => t !== tagToRemove) } : c,
      ),
    )
    try {
      await db.updateConversation(convId, { tags: conv.tags.filter((t) => t !== tagToRemove) })
    } catch (err) {
      console.error('Falha ao remover etiqueta', err)
      toast({ title: 'Erro ao remover etiqueta', variant: 'destructive' })
    }
  }

  const resolveConversation = async (convId: string) => {
    await updateConversationStatus(convId, 'resolvida')
  }

  const returnToAgent = async (convId: string) => {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? { ...c, status: 'aberta', assignedHumanName: undefined, assignedHumanId: undefined }
          : c,
      ),
    )
    try {
      await db.updateConversation(convId, {
        status: 'aberta',
        assignedHumanId: undefined,
        assignedHumanName: undefined,
      })
    } catch (err) {
      console.error('Falha ao devolver ao agente', err)
      toast({ title: 'Erro ao devolver ao agente', variant: 'destructive' })
    }
  }

  const addWhatsAppConnection = async (
    conn: Omit<WhatsAppConnectionConfig, 'id' | 'workspaceId'>,
  ): Promise<WhatsAppConnectionConfig> => {
    const newConn: WhatsAppConnectionConfig = {
      ...conn,
      id: `wa-${Date.now().toString(36)}`,
      workspaceId: currentWorkspaceId,
      connectedAt: 'Agora mesmo',
      lastCheckedAt: 'Há poucos instantes',
    }
    const next = [newConn, ...whatsAppConnections]
    setWhatsAppConnections(next)
    try {
      await db.updateWorkspaceSettings(WORKSPACE_ID, { whatsappConnections: next })
    } catch (err) {
      console.error('Falha ao salvar conexão', err)
      toast({ title: 'Erro ao salvar conexão', variant: 'destructive' })
    }
    return newConn
  }

  const updateWhatsAppConnectionStatus = (
    id: string,
    status: WhatsAppConnectionConfig['status'],
  ) => {
    setWhatsAppConnections((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status, lastCheckedAt: 'Agora há pouco' } : item,
      ),
    )
    void db
      .updateWorkspaceSettings(WORKSPACE_ID, {
        whatsappConnections: whatsAppConnections.map((item) =>
          item.id === id ? { ...item, status, lastCheckedAt: 'Agora há pouco' } : item,
        ),
      })
      .catch((err) => console.error('Falha ao salvar status da conexão', err))
  }

  const removeWhatsAppConnection = async (id: string) => {
    const next = whatsAppConnections.filter((item) => item.id !== id)
    setWhatsAppConnections(next)
    try {
      await db.updateWorkspaceSettings(WORKSPACE_ID, { whatsappConnections: next })
    } catch (err) {
      console.error('Falha ao remover conexão', err)
      toast({ title: 'Erro ao remover conexão', variant: 'destructive' })
    }
  }

  const updateCompanyAISettings = async (settings: Partial<CompanyAISettings>) => {
    setCompanyAISettings((prev) => ({ ...prev, ...settings }))
    try {
      await db.updateWorkspaceSettings(WORKSPACE_ID, {
        aiSettings: { ...companyAISettings, ...settings },
      })
    } catch (err) {
      console.error('Falha ao salvar configurações de IA', err)
      toast({ title: 'Erro ao salvar configurações de IA', variant: 'destructive' })
    }
  }

  const testAIConnectionSimulation = async () => {
    const latency = Math.floor(Math.random() * 220) + 140
    return {
      success: true,
      latencyMs: latency,
      message: `Resposta simulada recebida com sucesso da engine de IA em ${latency}ms. Tokens e chaves não trafegados.`,
    }
  }

  const getLeadById = (id: string) => leads.find((l) => l.id === id)
  const getLeadByConversationId = (conversationId: string) =>
    leads.find((l) => l.linkedConversationId === conversationId)

  const updateLeadStage = async (leadId: string, newStage: LeadStageId) => {
    const targetLead = leads.find((l) => l.id === leadId)
    const stageConf = leadStages.find((s) => s.id === newStage)
    if (!targetLead) return
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, stage: newStage } : l)))
    try {
      await db.updateLead(leadId, { stage: newStage })
    } catch (err) {
      console.error('Falha ao mover lead', err)
      toast({ title: 'Erro ao mover lead', variant: 'destructive' })
      await reload()
    }
  }

  const assignLeadOwner = async (
    leadId: string,
    options: { userId?: string; userName?: string; team?: string },
  ) => {
    const targetLead = leads.find((l) => l.id === leadId)
    setLeads((prev) =>
      prev.map((l) =>
        l.id === leadId
          ? {
              ...l,
              assignedUserId: options.userId,
              assignedUserName: options.userName,
              assignedTeam: options.team || l.assignedTeam,
            }
          : l,
      ),
    )
    try {
      await db.updateLead(leadId, {
        assignedUserId: options.userId,
        assignedUserName: options.userName,
        assignedTeam: options.team || targetLead?.assignedTeam,
      })
    } catch (err) {
      console.error('Falha ao atribuir responsável', err)
      toast({ title: 'Erro ao atribuir responsável', variant: 'destructive' })
    }
  }

  const updateLead = async (leadId: string, updates: Partial<Lead>) => {
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, ...updates } : l)))
    try {
      await db.updateLead(leadId, updates)
    } catch (err) {
      console.error('Falha ao atualizar lead', err)
      toast({ title: 'Erro ao atualizar lead', variant: 'destructive' })
    }
  }

  const createLead = async (
    leadData: Omit<Lead, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<Lead> => {
    const created = await db.createLead({
      ...leadData,
      createdAt: 'Hoje',
    } as any)
    setLeads((prev) => [created, ...prev])
    toast({
      title: 'Novo Lead cadastrado',
      description: `"${created.contactName}" foi adicionado com sucesso ao CRM nativo.`,
    })
    return created
  }

  const updateCRMSettings = async (settings: Partial<CRMSettings>) => {
    setCrmSettings((prev) => ({ ...prev, ...settings }))
    try {
      await db.updateWorkspaceSettings(WORKSPACE_ID, {
        crmSettings: { ...crmSettings, ...settings },
      })
    } catch (err) {
      console.error('Falha ao salvar CRM', err)
      toast({ title: 'Erro ao salvar configurações de CRM', variant: 'destructive' })
    }
  }

  const simulateCRMSync = async (providerId?: CRMProviderId) => {
    const provName =
      providerId === 'rd_station'
        ? 'RD Station CRM'
        : providerId === 'hubspot'
          ? 'HubSpot'
          : providerId === 'pipedrive'
            ? 'Pipedrive'
            : providerId === 'kommo'
              ? 'Kommo'
              : providerId === 'zendesk'
                ? 'Zendesk'
                : providerId === 'freshdesk'
                  ? 'Freshdesk'
                  : 'CRM Externo'

    const timeStr = nowTimeStr()
    const nextSettings = { ...crmSettings, lastSyncAt: `Hoje às ${timeStr} (Simulado)` }
    setCrmSettings(nextSettings)
    try {
      await db.updateWorkspaceSettings(WORKSPACE_ID, { crmSettings: nextSettings })
    } catch (err) {
      console.error('Falha ao salvar CRM', err)
    }

    return {
      success: true,
      message: `Sincronização simulada com sucesso com ${provName}! ${leads.length} leads mapeados e atualizados sem chamadas externas.`,
    }
  }

  return (
    <AppContext.Provider
      value={{
        workspaces: effectiveWorkspaces,
        currentWorkspace,
        switchWorkspace,
        loading,
        reload,
        agents,
        getAgentById,
        updateAgent,
        deleteAgent,
        createAgent,
        syncKnowledgeBasesForAgent,
        dataVersion,
        reloadLeads: reload,
        knowledgeBases,
        addKnowledgeBaseDemo,
        createKnowledgeBase,
        updateKnowledgeBase,
        deleteKnowledgeBase,
        unlinkKnowledgeBaseFromAgent,
        conversations,
        selectedConversationId,
        setSelectedConversationId,
        addMessageToConversation,
        assignConversationAgent,
        assignConversationHuman,
        takeOverConversation,
        updateConversationStatus,
        addConversationTag,
        removeConversationTag,
        resolveConversation,
        returnToAgent,
        users: effectiveUsers,
        whatsAppConnections,
        addWhatsAppConnection,
        updateWhatsAppConnectionStatus,
        removeWhatsAppConnection,
        companyAISettings,
        updateCompanyAISettings,
        testAIConnectionSimulation,
        leads,
        leadStages,
        selectedLeadId,
        setSelectedLeadId,
        getLeadById,
        getLeadByConversationId,
        updateLeadStage,
        assignLeadOwner,
        updateLead,
        createLead,
        crmSettings,
        updateCRMSettings,
        simulateCRMSync,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export const useApp = () => {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp must be used within an AppProvider')
  }
  return context
}
