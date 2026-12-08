// AVOID UPDATING THIS FILE DIRECTLY. It is automatically generated.
// (Atualizado manualmente para refletir as tabelas do Cérebro Agents — regenerar com
// `supabase gen types` quando o esquema mudar.)
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '14.18'
  }
  public: {
    Tables: {
      workspaces: {
        Row: {
          id: string
          name: string
          plan: string
          initials: string
          color: string
          created_at: string
        }
        Insert: {
          id: string
          name: string
          plan: string
          initials: string
          color: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          plan?: string
          initials?: string
          color?: string
          created_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          id: string
          email: string
          name: string
          role: string
          initials: string
          created_at: string
        }
        Insert: {
          id: string
          email: string
          name?: string
          role?: string
          initials?: string
          created_at?: string
        }
        Update: {
          id?: string
          email?: string
          name?: string
          role?: string
          initials?: string
          created_at?: string
        }
        Relationships: []
      }
      agents: {
        Row: {
          id: string
          name: string
          purpose: string
          description: string
          channel: string
          channel_type: string
          status: string
          last_activity: string
          instructions: string | null
          initial_message: string | null
          fallback_message: string | null
          temperature: number
          model: string
          human_handoff_enabled: boolean
          conversations_count: number
          api_integration: Json | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          name: string
          purpose: string
          description?: string
          channel?: string
          channel_type?: string
          status?: string
          last_activity?: string
          instructions?: string | null
          initial_message?: string | null
          fallback_message?: string | null
          temperature?: number
          model?: string
          human_handoff_enabled?: boolean
          conversations_count?: number
          api_integration?: Json | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          purpose?: string
          description?: string
          channel?: string
          channel_type?: string
          status?: string
          last_activity?: string
          instructions?: string | null
          initial_message?: string | null
          fallback_message?: string | null
          temperature?: number
          model?: string
          human_handoff_enabled?: boolean
          conversations_count?: number
          api_integration?: Json | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      knowledge_bases: {
        Row: {
          id: string
          name: string
          type: string
          status: string
          size: string | null
          description: string | null
          sources_count: number
          error_message: string | null
          file_name: string | null
          file_size: string | null
          site_url: string | null
          faq_items: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          name: string
          type: string
          status?: string
          size?: string | null
          description?: string | null
          sources_count?: number
          error_message?: string | null
          file_name?: string | null
          file_size?: string | null
          site_url?: string | null
          faq_items?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          type?: string
          status?: string
          size?: string | null
          description?: string | null
          sources_count?: number
          error_message?: string | null
          file_name?: string | null
          file_size?: string | null
          site_url?: string | null
          faq_items?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      agent_knowledge_links: {
        Row: {
          agent_id: string
          knowledge_base_id: string
        }
        Insert: {
          agent_id: string
          knowledge_base_id: string
        }
        Update: {
          agent_id?: string
          knowledge_base_id?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          id: string
          contact_name: string
          contact_phone_or_email: string
          channel: string
          channel_type: string
          status: string
          last_message: string
          updated_at_text: string
          assigned_agent_id: string | null
          assigned_agent_name: string | null
          assigned_human_id: string | null
          assigned_human_name: string | null
          tags: Json
          summary_notes: string | null
          contact_details: Json | null
          sort_at: string
          created_at: string
        }
        Insert: {
          id: string
          contact_name: string
          contact_phone_or_email?: string
          channel?: string
          channel_type?: string
          status?: string
          last_message?: string
          updated_at_text?: string
          assigned_agent_id?: string | null
          assigned_agent_name?: string | null
          assigned_human_id?: string | null
          assigned_human_name?: string | null
          tags?: Json
          summary_notes?: string | null
          contact_details?: Json | null
          sort_at?: string
          created_at?: string
        }
        Update: {
          id?: string
          contact_name?: string
          contact_phone_or_email?: string
          channel?: string
          channel_type?: string
          status?: string
          last_message?: string
          updated_at_text?: string
          assigned_agent_id?: string | null
          assigned_agent_name?: string | null
          assigned_human_id?: string | null
          assigned_human_name?: string | null
          tags?: Json
          summary_notes?: string | null
          contact_details?: Json | null
          sort_at?: string
          created_at?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          id: string
          conversation_id: string
          sender: string
          sender_name: string
          text: string
          timestamp_text: string
          seq: number
          created_at: string
        }
        Insert: {
          id: string
          conversation_id: string
          sender: string
          sender_name?: string
          text: string
          timestamp_text?: string
          seq?: number
          created_at?: string
        }
        Update: {
          id?: string
          conversation_id?: string
          sender?: string
          sender_name?: string
          text?: string
          timestamp_text?: string
          seq?: number
          created_at?: string
        }
        Relationships: []
      }
      leads: {
        Row: {
          id: string
          contact_name: string
          company: string
          phone: string
          email: string | null
          origin: string
          assigned_agent_id: string | null
          assigned_agent_name: string | null
          assigned_user_id: string | null
          assigned_user_name: string | null
          assigned_team: string | null
          stage: string
          estimated_value: number
          last_conversation_text: string
          last_conversation_date: string
          linked_conversation_id: string | null
          next_activity: Json | null
          qualification: Json | null
          ai_summary: string | null
          sort_at: string
          created_at_text: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          contact_name: string
          company?: string
          phone?: string
          email?: string | null
          origin?: string
          assigned_agent_id?: string | null
          assigned_agent_name?: string | null
          assigned_user_id?: string | null
          assigned_user_name?: string | null
          assigned_team?: string | null
          stage?: string
          estimated_value?: number
          last_conversation_text?: string
          last_conversation_date?: string
          linked_conversation_id?: string | null
          next_activity?: Json | null
          qualification?: Json | null
          ai_summary?: string | null
          sort_at?: string
          created_at_text?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          contact_name?: string
          company?: string
          phone?: string
          email?: string | null
          origin?: string
          assigned_agent_id?: string | null
          assigned_agent_name?: string | null
          assigned_user_id?: string | null
          assigned_user_name?: string | null
          assigned_team?: string | null
          stage?: string
          estimated_value?: number
          last_conversation_text?: string
          last_conversation_date?: string
          linked_conversation_id?: string | null
          next_activity?: Json | null
          qualification?: Json | null
          ai_summary?: string | null
          sort_at?: string
          created_at_text?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      workspace_settings: {
        Row: {
          workspace_id: string
          ai_settings: Json
          crm_settings: Json
          whatsapp_connections: Json
          users_list: Json
          updated_at: string
        }
        Insert: {
          workspace_id: string
          ai_settings?: Json
          crm_settings?: Json
          whatsapp_connections?: Json
          users_list?: Json
          updated_at?: string
        }
        Update: {
          workspace_id?: string
          ai_settings?: Json
          crm_settings?: Json
          whatsapp_connections?: Json
          users_list?: Json
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema['Enums']
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Enums']
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchema['CompositeTypes']][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
