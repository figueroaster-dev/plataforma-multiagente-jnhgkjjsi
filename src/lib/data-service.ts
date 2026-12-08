// Camada de acesso a dados — Supabase (persistência real).
// Substitui o estado em memória dos mocks pelos mesmos registros, agora em tabelas.
import { supabase } from '@/lib/supabase/client'
import type { Database, Json } from '@/lib/supabase/types'

// ID fixo do workspace compartilhado desta fase (workspace único, deliberado)
export const SHARED_WORKSPACE_ID = 'cerebro-digital'
import type {
  Agent,
  KnowledgeBase,
  Conversation,
  Lead,
  Workspace,
  WorkspaceId,
} from '@/types/domain'

// ---------------------------------------------------------------
// Normalização: o banco devolve snake_case e o AppContext espera camelCase
// ---------------------------------------------------------------

function mapAgent(row: any): Agent {
  return {
    id: row.id,
    name: row.name,
    purpose: row.purpose,
    description: row.description ?? '',
    channel: row.channel,
    channelType: row.channel_type,
    status: row.status,
    lastActivity: row.last_activity,
    instructions: row.instructions ?? '',
    initialMessage: row.initial_message ?? '',
    fallbackMessage: row.fallback_message ?? '',
    temperature: row.temperature !== null ? Number(row.temperature) : 0.3,
    model: row.model,
    humanHandoffEnabled: row.human_handoff_enabled,
    conversationsCount: row.conversations_count ?? 0,
    apiIntegration: row.api_integration ?? undefined,
    knowledgeBaseIds: (row.knowledge_ids ?? []) as string[],
  } as unknown as Agent
}

function mapKnowledge(row: any): KnowledgeBase {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    status: row.status,
    size: row.size ?? '',
    description: row.description ?? '',
    sourcesCount: row.sources_count ?? 1,
    errorMessage: row.error_message ?? undefined,
    fileName: row.file_name ?? undefined,
    fileSize: row.file_size ?? undefined,
    siteUrl: row.site_url ?? undefined,
    faqItems: row.faq_items ?? [],
    linkedAgentIds: (row.linked_agent_ids ?? []) as string[],
  } as unknown as KnowledgeBase
}

function mapConversation(row: any): Conversation {
  return {
    id: row.id,
    contactName: row.contact_name,
    contactPhoneOrEmail: row.contact_phone_or_email ?? '',
    channel: row.channel,
    channelType: row.channel_type,
    status: row.status,
    lastMessage: row.last_message ?? '',
    updatedAt: row.updated_at_text ?? '',
    assignedAgentId: row.assigned_agent_id ?? undefined,
    assignedAgentName: row.assigned_agent_name ?? undefined,
    assignedHumanId: row.assigned_human_id ?? undefined,
    assignedHumanName: row.assigned_human_name ?? undefined,
    tags: row.tags ?? [],
    summaryNotes: row.summary_notes ?? '',
    contactDetails: row.contact_details ?? undefined,
    messages: (row.messages ?? []).map((m: any) => ({
      id: m.id,
      sender: m.sender,
      senderName: m.sender_name,
      text: m.text,
      timestamp: m.timestamp_text,
    })),
  } as unknown as Conversation
}

function mapLead(row: any): Lead {
  return {
    id: row.id,
    contactName: row.contact_name,
    company: row.company ?? '',
    phone: row.phone ?? '',
    email: row.email ?? undefined,
    origin: row.origin ?? '',
    assignedAgentId: row.assigned_agent_id ?? undefined,
    assignedAgentName: row.assigned_agent_name ?? undefined,
    assignedUserId: row.assigned_user_id ?? undefined,
    assignedUserName: row.assigned_user_name ?? undefined,
    assignedTeam: row.assigned_team ?? undefined,
    stage: row.stage,
    estimatedValue: row.estimated_value !== null ? Number(row.estimated_value) : 0,
    lastConversationText: row.last_conversation_text ?? '',
    lastConversationDate: row.last_conversation_date ?? '',
    linkedConversationId: row.linked_conversation_id ?? undefined,
    nextActivity: row.next_activity ?? undefined,
    qualification: row.qualification ?? undefined,
    aiSummary: row.ai_summary ?? undefined,
    createdAt: row.created_at_text ?? '',
    sortAt: row.sort_at,
  } as unknown as Lead
}

// ---------------------------------------------------------------
// Agentes
// ---------------------------------------------------------------

export async function listAgents(): Promise<Agent[]> {
  const [agentsRes, linksRes] = await Promise.all([
    supabase.from('agents').select('*').order('created_at', { ascending: true }),
    supabase.from('agent_knowledge_links').select('agent_id, knowledge_base_id'),
  ])
  if (agentsRes.error) throw agentsRes.error
  if (linksRes.error) throw linksRes.error
  const byAgent = new Map<string, string[]>()
  for (const l of linksRes.data ?? []) {
    const arr = byAgent.get(l.agent_id) ?? []
    arr.push(l.knowledge_base_id)
    byAgent.set(l.agent_id, arr)
  }
  return (agentsRes.data ?? []).map((row: any) =>
    mapAgent({ ...row, knowledge_ids: byAgent.get(row.id) ?? [] }),
  )
}

export async function createAgent(
  input: Partial<Agent> & { name: string; knowledgeBaseIds?: string[] },
): Promise<Agent> {
  const payload = {
    id: `ag-${crypto.randomUUID()}`,
    name: input.name,
    purpose: input.purpose ?? 'Atendimento',
    description: input.description ?? '',
    channel: input.channel ?? 'WhatsApp',
    channel_type: input.channelType ?? 'whatsapp',
    status: input.status ?? 'rascunho',
    instructions: input.instructions ?? '',
    initial_message: input.initialMessage ?? '',
    fallback_message: input.fallbackMessage ?? '',
    temperature: input.temperature ?? 0.3,
    model: input.model ?? 'gpt-4o-mini',
    human_handoff_enabled: input.humanHandoffEnabled ?? true,
  }
  const { data, error } = await supabase.from('agents').insert(payload).select().single()
  if (error) throw error
  const knowledgeIds = input.knowledgeBaseIds ?? []
  if (knowledgeIds.length > 0) {
    await setAgentKnowledge(data!.id, knowledgeIds)
  }
  return mapAgent({ ...data!, knowledge_ids: knowledgeIds })
}

export async function updateAgent(
  id: string,
  changes: Partial<Agent> & { knowledgeBaseIds?: string[] },
): Promise<void> {
  const payload: Record<string, string | number | boolean> = {}
  if (changes.name !== undefined) payload.name = changes.name
  if (changes.purpose !== undefined) payload.purpose = changes.purpose
  if (changes.description !== undefined) payload.description = changes.description
  if (changes.channel !== undefined) payload.channel = changes.channel
  if (changes.channelType !== undefined) payload.channel_type = changes.channelType
  if (changes.status !== undefined) payload.status = changes.status
  if (changes.instructions !== undefined) payload.instructions = changes.instructions
  if (changes.initialMessage !== undefined) payload.initial_message = changes.initialMessage
  if (changes.fallbackMessage !== undefined) payload.fallback_message = changes.fallbackMessage
  if (changes.temperature !== undefined) payload.temperature = changes.temperature
  if (changes.model !== undefined) payload.model = changes.model
  if (changes.humanHandoffEnabled !== undefined)
    payload.human_handoff_enabled = changes.humanHandoffEnabled
  if (changes.lastActivity !== undefined) payload.last_activity = changes.lastActivity
  if (changes.conversationsCount !== undefined)
    payload.conversations_count = changes.conversationsCount
  if (Object.keys(payload).length > 0) {
    const { error } = await supabase
      .from('agents')
      .update(payload as unknown as Database['public']['Tables']['agents']['Update'])
      .eq('id', id)
    if (error) throw error
  }
  if (changes.apiIntegration !== undefined) {
    const { error } = await supabase
      .from('agents')
      .update({ api_integration: changes.apiIntegration as unknown as Json })
      .eq('id', id)
    if (error) throw error
  }
  if (changes.knowledgeBaseIds !== undefined) {
    await setAgentKnowledge(id, changes.knowledgeBaseIds)
  }
}

export async function deleteAgent(id: string): Promise<void> {
  const { error } = await supabase.from('agents').delete().eq('id', id)
  if (error) throw error
}

export async function setAgentKnowledge(agentId: string, knowledgeIds: string[]): Promise<void> {
  const { error: delErr } = await supabase
    .from('agent_knowledge_links')
    .delete()
    .eq('agent_id', agentId)
  if (delErr) throw delErr
  if (knowledgeIds.length > 0) {
    const { error } = await supabase
      .from('agent_knowledge_links')
      .insert(knowledgeIds.map((kbId) => ({ agent_id: agentId, knowledge_base_id: kbId })))
    if (error) throw error
  }
}

// ---------------------------------------------------------------
// Fontes de conhecimento
// ---------------------------------------------------------------

export async function listKnowledge(): Promise<KnowledgeBase[]> {
  const [kbRes, linksRes] = await Promise.all([
    supabase.from('knowledge_bases').select('*').order('created_at', { ascending: true }),
    supabase.from('agent_knowledge_links').select('agent_id, knowledge_base_id'),
  ])
  if (kbRes.error) throw kbRes.error
  if (linksRes.error) throw linksRes.error
  const byKb = new Map<string, string[]>()
  for (const l of linksRes.data ?? []) {
    const arr = byKb.get(l.knowledge_base_id) ?? []
    arr.push(l.agent_id)
    byKb.set(l.knowledge_base_id, arr)
  }
  return (kbRes.data ?? []).map((row: any) =>
    mapKnowledge({ ...row, linked_agent_ids: byKb.get(row.id) ?? [] }),
  )
}

export async function createKnowledge(
  input: Partial<KnowledgeBase> & { name: string },
): Promise<KnowledgeBase> {
  const payload = {
    id: `kb-${crypto.randomUUID()}`,
    name: input.name,
    type: input.type ?? 'PDF',
    status: input.status ?? 'pronto',
    size: input.size ?? '',
    description: input.description ?? '',
    sources_count: input.sourcesCount ?? 1,
    error_message: input.errorMessage ?? null,
    file_name: input.fileName ?? null,
    file_size: input.fileSize ?? null,
    site_url: input.siteUrl ?? null,
    faq_items: (input.faqItems ?? []) as unknown as Json,
  }
  const { data, error } = await supabase.from('knowledge_bases').insert(payload).select().single()
  if (error) throw error
  if (input.linkedAgentIds && input.linkedAgentIds.length > 0) {
    await setKnowledgeAgents(data!.id, input.linkedAgentIds)
  }
  return mapKnowledge({ ...data!, linked_agent_ids: input.linkedAgentIds ?? [] })
}

export async function updateKnowledge(id: string, changes: Partial<KnowledgeBase>): Promise<void> {
  const payload: Record<string, string | number> = {}
  if (changes.name !== undefined) payload.name = changes.name
  if (changes.type !== undefined) payload.type = changes.type
  if (changes.status !== undefined) payload.status = changes.status
  if (changes.size !== undefined) payload.size = changes.size
  if (changes.description !== undefined) payload.description = changes.description
  if (changes.sourcesCount !== undefined) payload.sources_count = changes.sourcesCount
  if (Object.keys(payload).length > 0) {
    const { error } = await supabase
      .from('knowledge_bases')
      .update(payload as unknown as Database['public']['Tables']['knowledge_bases']['Update'])
      .eq('id', id)
    if (error) throw error
  }
  if (
    changes.errorMessage !== undefined ||
    changes.fileName !== undefined ||
    changes.fileSize !== undefined ||
    changes.siteUrl !== undefined ||
    changes.faqItems !== undefined
  ) {
    const nullablePayload: Record<string, string | Json | null> = {}
    if (changes.errorMessage !== undefined) nullablePayload.error_message = changes.errorMessage
    if (changes.fileName !== undefined) nullablePayload.file_name = changes.fileName
    if (changes.fileSize !== undefined) nullablePayload.file_size = changes.fileSize
    if (changes.siteUrl !== undefined) nullablePayload.site_url = changes.siteUrl
    if (changes.faqItems !== undefined)
      nullablePayload.faq_items = changes.faqItems as unknown as Json
    const { error } = await supabase
      .from('knowledge_bases')
      .update(
        nullablePayload as unknown as Database['public']['Tables']['knowledge_bases']['Update'],
      )
      .eq('id', id)
    if (error) throw error
  }
  if (changes.linkedAgentIds !== undefined) {
    await setKnowledgeAgents(id, changes.linkedAgentIds)
  }
}

export async function deleteKnowledge(id: string): Promise<void> {
  const { error } = await supabase.from('knowledge_bases').delete().eq('id', id)
  if (error) throw error
}

export async function setKnowledgeAgents(knowledgeId: string, agentIds: string[]): Promise<void> {
  const { error: delErr } = await supabase
    .from('agent_knowledge_links')
    .delete()
    .eq('knowledge_base_id', knowledgeId)
  if (delErr) throw delErr
  if (agentIds.length > 0) {
    const { error } = await supabase
      .from('agent_knowledge_links')
      .insert(agentIds.map((agentId) => ({ agent_id: agentId, knowledge_base_id: knowledgeId })))
    if (error) throw error
  }
}

// ---------------------------------------------------------------
// Conversas e mensagens
// ---------------------------------------------------------------

export async function listConversations(): Promise<Conversation[]> {
  const [convRes, msgRes] = await Promise.all([
    supabase.from('conversations').select('*').order('sort_at', { ascending: false }),
    supabase.from('messages').select('*').order('seq', { ascending: true }),
  ])
  if (convRes.error) throw convRes.error
  if (msgRes.error) throw msgRes.error
  const byConv = new Map<string, any[]>()
  for (const m of msgRes.data ?? []) {
    const arr = byConv.get(m.conversation_id) ?? []
    arr.push(m)
    byConv.set(m.conversation_id, arr)
  }
  return (convRes.data ?? []).map((row: any) =>
    mapConversation({ ...row, messages: byConv.get(row.id) ?? [] }),
  )
}

export async function sendMessage(
  conversationId: string,
  message: { sender: string; senderName: string; text: string; timestamp: string },
): Promise<void> {
  // Busca último seq para manter a ordenação
  const { data: existing, error: seqErr } = await supabase
    .from('messages')
    .select('seq')
    .eq('conversation_id', conversationId)
    .order('seq', { ascending: false })
    .limit(1)
  if (seqErr) throw seqErr
  const nextSeq = ((existing?.[0]?.seq as number) ?? 0) + 1

  const { error } = await supabase.from('messages').insert({
    id: `msg-${crypto.randomUUID()}`,
    conversation_id: conversationId,
    sender: message.sender,
    sender_name: message.senderName,
    text: message.text,
    timestamp_text: message.timestamp,
    seq: nextSeq,
  })
  if (error) throw error

  const { error: updErr } = await supabase
    .from('conversations')
    .update({
      last_message: message.text,
      updated_at_text: message.timestamp,
      sort_at: new Date().toISOString(),
      status: 'aberta',
    })
    .eq('id', conversationId)
  if (updErr) throw updErr
}

export async function updateConversation(
  id: string,
  changes: Partial<Conversation>,
): Promise<void> {
  const payload: Record<string, string | number> = {}
  if (changes.status !== undefined) payload.status = changes.status
  if (changes.assignedAgentId !== undefined) payload.assigned_agent_id = changes.assignedAgentId
  if (changes.assignedAgentName !== undefined)
    payload.assigned_agent_name = changes.assignedAgentName
  if (changes.assignedHumanId !== undefined) payload.assigned_human_id = changes.assignedHumanId
  if (changes.assignedHumanName !== undefined)
    payload.assigned_human_name = changes.assignedHumanName
  if (Object.keys(payload).length > 0) {
    const { error } = await supabase
      .from('conversations')
      .update(payload as unknown as Database['public']['Tables']['conversations']['Update'])
      .eq('id', id)
    if (error) throw error
  }
  if (changes.tags !== undefined || changes.summaryNotes !== undefined) {
    const jsonPayload: Record<string, Json | null> = {}
    if (changes.tags !== undefined) jsonPayload.tags = changes.tags as unknown as Json
    if (changes.summaryNotes !== undefined) jsonPayload.summary_notes = changes.summaryNotes
    const { error } = await supabase
      .from('conversations')
      .update(jsonPayload as unknown as Database['public']['Tables']['conversations']['Update'])
      .eq('id', id)
    if (error) throw error
  }
}

// ---------------------------------------------------------------
// Leads
// ---------------------------------------------------------------

export async function listLeads(): Promise<Lead[]> {
  const { data, error } = await supabase
    .from('leads')
    .select('*')
    .order('sort_at', { ascending: false })
  if (error) throw error
  return (data ?? []).map(mapLead)
}

export async function createLead(input: Partial<Lead> & { contactName: string }): Promise<Lead> {
  const payload = {
    id: `lead-${crypto.randomUUID()}`,
    contact_name: input.contactName,
    company: input.company ?? '',
    phone: input.phone ?? '',
    email: input.email ?? null,
    origin: input.origin ?? 'Outbound',
    assigned_agent_id: input.assignedAgentId ?? null,
    assigned_agent_name: input.assignedAgentName ?? null,
    assigned_user_id: input.assignedUserId ?? null,
    assigned_user_name: input.assignedUserName ?? null,
    assigned_team: input.assignedTeam ?? null,
    stage: input.stage ?? 'novo',
    estimated_value: input.estimatedValue ?? 0,
    last_conversation_text: input.lastConversationText ?? '',
    last_conversation_date: input.lastConversationDate ?? '',
    linked_conversation_id: input.linkedConversationId ?? null,
    next_activity: (input.nextActivity ?? null) as unknown as Json,
    qualification: (input.qualification ?? null) as unknown as Json,
    ai_summary: input.aiSummary ?? null,
    created_at_text: input.createdAt ?? '',
  }
  const { data, error } = await supabase.from('leads').insert(payload).select().single()
  if (error) throw error
  return mapLead(data!)
}

export async function updateLead(id: string, changes: Partial<Lead>): Promise<void> {
  const payload: Record<string, string | number> = {}
  if (changes.stage !== undefined) payload.stage = changes.stage
  if (changes.contactName !== undefined) payload.contact_name = changes.contactName
  if (changes.company !== undefined) payload.company = changes.company
  if (changes.phone !== undefined) payload.phone = changes.phone
  if (changes.email !== undefined) payload.email = changes.email
  if (changes.origin !== undefined) payload.origin = changes.origin
  if (changes.assignedAgentId !== undefined) payload.assigned_agent_id = changes.assignedAgentId
  if (changes.assignedAgentName !== undefined)
    payload.assigned_agent_name = changes.assignedAgentName
  if (changes.assignedUserId !== undefined) payload.assigned_user_id = changes.assignedUserId
  if (changes.assignedUserName !== undefined) payload.assigned_user_name = changes.assignedUserName
  if (changes.assignedTeam !== undefined) payload.assigned_team = changes.assignedTeam
  if (changes.estimatedValue !== undefined) payload.estimated_value = changes.estimatedValue
  if (changes.lastConversationText !== undefined)
    payload.last_conversation_text = changes.lastConversationText
  if (changes.lastConversationDate !== undefined)
    payload.last_conversation_date = changes.lastConversationDate
  if (Object.keys(payload).length > 0) {
    const { error } = await supabase
      .from('leads')
      .update(payload as unknown as Database['public']['Tables']['leads']['Update'])
      .eq('id', id)
    if (error) throw error
  }
  if (
    changes.linkedConversationId !== undefined ||
    changes.nextActivity !== undefined ||
    changes.qualification !== undefined ||
    changes.aiSummary !== undefined
  ) {
    const nullablePayload: Record<string, string | Json | null> = {}
    if (changes.linkedConversationId !== undefined)
      nullablePayload.linked_conversation_id = changes.linkedConversationId
    if (changes.nextActivity !== undefined)
      nullablePayload.next_activity = changes.nextActivity as unknown as Json
    if (changes.qualification !== undefined)
      nullablePayload.qualification = changes.qualification as unknown as Json
    if (changes.aiSummary !== undefined) nullablePayload.ai_summary = changes.aiSummary
    const { error } = await supabase
      .from('leads')
      .update(nullablePayload as unknown as Database['public']['Tables']['leads']['Update'])
      .eq('id', id)
    if (error) throw error
  }
}

export async function deleteLead(id: string): Promise<void> {
  const { error } = await supabase.from('leads').delete().eq('id', id)
  if (error) throw error
}

// ---------------------------------------------------------------
// Workspaces e configurações
// ---------------------------------------------------------------

export async function fetchWorkspaces(): Promise<Workspace[]> {
  const { data, error } = await supabase
    .from('workspaces')
    .select('*')
    .order('created_at', { ascending: true })
  if (error) throw error
  return (data ?? []).map((row: any) => ({
    id: row.id as WorkspaceId,
    name: row.name,
    plan: row.plan,
    initials: row.initials,
    color: row.color,
  })) as Workspace[]
}

export async function fetchWorkspaceSettings(workspaceId: string) {
  const { data, error } = await supabase
    .from('workspace_settings')
    .select('ai_settings, crm_settings, whatsapp_connections, users_list')
    .eq('workspace_id', workspaceId)
    .maybeSingle()
  if (error) throw error
  return {
    aiSettings: data?.ai_settings ?? null,
    crmSettings: data?.crm_settings ?? null,
    whatsappConnections: data?.whatsapp_connections ?? [],
    usersList: data?.users_list ?? [],
  }
}

export async function updateWorkspaceSettings(
  workspaceId: string,
  changes: {
    aiSettings?: unknown
    crmSettings?: unknown
    whatsappConnections?: unknown
    usersList?: unknown
  },
): Promise<void> {
  const payload: Record<string, Json | string> = { updated_at: new Date().toISOString() }
  if (changes.aiSettings !== undefined) payload.ai_settings = changes.aiSettings as unknown as Json
  if (changes.crmSettings !== undefined)
    payload.crm_settings = changes.crmSettings as unknown as Json
  if (changes.whatsappConnections !== undefined)
    payload.whatsapp_connections = changes.whatsappConnections as unknown as Json
  if (changes.usersList !== undefined) payload.users_list = changes.usersList as unknown as Json
  const { error } = await supabase
    .from('workspace_settings')
    .update(payload as unknown as Database['public']['Tables']['workspace_settings']['Update'])
    .eq('workspace_id', workspaceId)
  if (error) throw error
}
