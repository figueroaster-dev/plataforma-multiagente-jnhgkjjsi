// AVOID UPDATING THIS FILE DIRECTLY. It is automatically generated.
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      agent_knowledge_links: {
        Row: {
          agent_id: string
          knowledge_base_id: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          knowledge_base_id: string
        }
        Update: {
          agent_id?: string
          knowledge_base_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_knowledge_links_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_knowledge_links_knowledge_base_id_fkey"
            columns: ["knowledge_base_id"]
            isOneToOne: false
            referencedRelation: "knowledge_bases"
            referencedColumns: ["id"]
          },
        ]
      }
      agents: {
        Row: {
          api_integration: Json | null
          channel: string
          channel_type: string
          conversations_count: number
          created_at: string
          description: string
          fallback_message: string | null
          human_handoff_enabled: boolean
          id: string
          initial_message: string | null
          instructions: string | null
          last_activity: string
          model: string
          name: string
          purpose: string
          status: string
          temperature: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          api_integration?: Json | null
          channel?: string
          channel_type?: string
          conversations_count?: number
          created_at?: string
          description?: string
          fallback_message?: string | null
          human_handoff_enabled?: boolean
          id: string
          initial_message?: string | null
          instructions?: string | null
          last_activity?: string
          model?: string
          name: string
          purpose: string
          status?: string
          temperature?: number
          updated_at?: string
        }
        Update: {
          api_integration?: Json | null
          channel?: string
          channel_type?: string
          conversations_count?: number
          created_at?: string
          description?: string
          fallback_message?: string | null
          human_handoff_enabled?: boolean
          id?: string
          initial_message?: string | null
          instructions?: string | null
          last_activity?: string
          model?: string
          name?: string
          purpose?: string
          status?: string
          temperature?: number
          updated_at?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          assigned_agent_id: string | null
          assigned_agent_name: string | null
          assigned_human_id: string | null
          assigned_human_name: string | null
          channel: string
          channel_type: string
          contact_details: Json | null
          contact_name: string
          contact_phone_or_email: string
          created_at: string
          id: string
          last_message: string
          sort_at: string
          status: string
          summary_notes: string | null
          tags: NonNullable<Json>
          updated_at_text: string
        }
        ComputedFields: never
        Insert: {
          assigned_agent_id?: string | null
          assigned_agent_name?: string | null
          assigned_human_id?: string | null
          assigned_human_name?: string | null
          channel?: string
          channel_type?: string
          contact_details?: Json | null
          contact_name: string
          contact_phone_or_email?: string
          created_at?: string
          id: string
          last_message?: string
          sort_at?: string
          status?: string
          summary_notes?: string | null
          tags?: NonNullable<Json>
          updated_at_text?: string
        }
        Update: {
          assigned_agent_id?: string | null
          assigned_agent_name?: string | null
          assigned_human_id?: string | null
          assigned_human_name?: string | null
          channel?: string
          channel_type?: string
          contact_details?: Json | null
          contact_name?: string
          contact_phone_or_email?: string
          created_at?: string
          id?: string
          last_message?: string
          sort_at?: string
          status?: string
          summary_notes?: string | null
          tags?: NonNullable<Json>
          updated_at_text?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_assigned_agent_id_fkey"
            columns: ["assigned_agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_bases: {
        Row: {
          created_at: string
          description: string | null
          error_message: string | null
          faq_items: NonNullable<Json>
          file_name: string | null
          file_size: string | null
          id: string
          name: string
          site_url: string | null
          size: string | null
          sources_count: number
          status: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          error_message?: string | null
          faq_items?: NonNullable<Json>
          file_name?: string | null
          file_size?: string | null
          id: string
          name: string
          site_url?: string | null
          size?: string | null
          sources_count?: number
          status?: string
          type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          error_message?: string | null
          faq_items?: NonNullable<Json>
          file_name?: string | null
          file_size?: string | null
          id?: string
          name?: string
          site_url?: string | null
          size?: string | null
          sources_count?: number
          status?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      leads: {
        Row: {
          ai_summary: string | null
          assigned_agent_id: string | null
          assigned_agent_name: string | null
          assigned_team: string | null
          assigned_user_id: string | null
          assigned_user_name: string | null
          company: string
          contact_name: string
          created_at: string
          created_at_text: string
          email: string | null
          estimated_value: number
          id: string
          last_conversation_date: string
          last_conversation_text: string
          linked_conversation_id: string | null
          next_activity: Json | null
          origin: string
          phone: string
          qualification: Json | null
          sort_at: string
          stage: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_summary?: string | null
          assigned_agent_id?: string | null
          assigned_agent_name?: string | null
          assigned_team?: string | null
          assigned_user_id?: string | null
          assigned_user_name?: string | null
          company?: string
          contact_name: string
          created_at?: string
          created_at_text?: string
          email?: string | null
          estimated_value?: number
          id: string
          last_conversation_date?: string
          last_conversation_text?: string
          linked_conversation_id?: string | null
          next_activity?: Json | null
          origin?: string
          phone?: string
          qualification?: Json | null
          sort_at?: string
          stage?: string
          updated_at?: string
        }
        Update: {
          ai_summary?: string | null
          assigned_agent_id?: string | null
          assigned_agent_name?: string | null
          assigned_team?: string | null
          assigned_user_id?: string | null
          assigned_user_name?: string | null
          company?: string
          contact_name?: string
          created_at?: string
          created_at_text?: string
          email?: string | null
          estimated_value?: number
          id?: string
          last_conversation_date?: string
          last_conversation_text?: string
          linked_conversation_id?: string | null
          next_activity?: Json | null
          origin?: string
          phone?: string
          qualification?: Json | null
          sort_at?: string
          stage?: string
          updated_at?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          conversation_id: string
          created_at: string
          id: string
          sender: string
          sender_name: string
          seq: number
          text: string
          timestamp_text: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          created_at?: string
          id: string
          sender: string
          sender_name?: string
          seq?: number
          text: string
          timestamp_text?: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          id?: string
          sender?: string
          sender_name?: string
          seq?: number
          text?: string
          timestamp_text?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          id: string
          initials: string
          name: string
          role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id: string
          initials?: string
          name?: string
          role?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          initials?: string
          name?: string
          role?: string
        }
        Relationships: []
      }
      workspace_settings: {
        Row: {
          ai_settings: NonNullable<Json>
          crm_settings: NonNullable<Json>
          updated_at: string
          users_list: NonNullable<Json>
          whatsapp_connections: NonNullable<Json>
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          ai_settings?: NonNullable<Json>
          crm_settings?: NonNullable<Json>
          updated_at?: string
          users_list?: NonNullable<Json>
          whatsapp_connections?: NonNullable<Json>
          workspace_id: string
        }
        Update: {
          ai_settings?: NonNullable<Json>
          crm_settings?: NonNullable<Json>
          updated_at?: string
          users_list?: NonNullable<Json>
          whatsapp_connections?: NonNullable<Json>
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_settings_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          color: string
          created_at: string
          id: string
          initials: string
          name: string
          plan: string
        }
        ComputedFields: never
        Insert: {
          color: string
          created_at?: string
          id: string
          initials: string
          name: string
          plan: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          initials?: string
          name?: string
          plan?: string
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

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const

