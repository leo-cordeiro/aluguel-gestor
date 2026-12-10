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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      owner_transfers: {
        Row: {
          account_id: string
          approved_at: string | null
          approved_by: string | null
          bank_valid: boolean
          beneficiary_valid: boolean
          contract_active: boolean
          contract_id: string
          created_at: string
          destination_masked: string
          due_date: string
          expenses_cents: number
          fee_cents: number
          gross_cents: number
          id: string
          net_cents: number | null
          owner_name: string
          owner_slug: string
          period: string
          property_name: string
          received: boolean
          reconciled: boolean
          status: string
          transaction_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          approved_at?: string | null
          approved_by?: string | null
          bank_valid?: boolean
          beneficiary_valid?: boolean
          contract_active?: boolean
          contract_id: string
          created_at?: string
          destination_masked: string
          due_date: string
          expenses_cents?: number
          fee_cents?: number
          gross_cents: number
          id: string
          net_cents?: never
          owner_name: string
          owner_slug: string
          period: string
          property_name: string
          received?: boolean
          reconciled?: boolean
          status?: string
          transaction_id?: string | null
        }
        Update: {
          account_id?: string
          approved_at?: string | null
          approved_by?: string | null
          bank_valid?: boolean
          beneficiary_valid?: boolean
          contract_active?: boolean
          contract_id?: string
          created_at?: string
          destination_masked?: string
          due_date?: string
          expenses_cents?: number
          fee_cents?: number
          gross_cents?: number
          id?: string
          net_cents?: never
          owner_name?: string
          owner_slug?: string
          period?: string
          property_name?: string
          received?: boolean
          reconciled?: boolean
          status?: string
          transaction_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "owner_transfers_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "transfer_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      transfer_accounts: {
        Row: {
          available_cents: number
          bank_connected: boolean
          id: string
          masked_account: string
          name: string
        }
        ComputedFields: never
        Insert: {
          available_cents?: number
          bank_connected?: boolean
          id?: string
          masked_account: string
          name: string
        }
        Update: {
          available_cents?: number
          bank_connected?: boolean
          id?: string
          masked_account?: string
          name?: string
        }
        Relationships: []
      }
      transfer_audit: {
        Row: {
          actor_id: string | null
          created_at: string
          event: string
          id: string
          transaction_id: string | null
          transfer_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          event: string
          id?: string
          transaction_id?: string | null
          transfer_id: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          event?: string
          id?: string
          transaction_id?: string | null
          transfer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transfer_audit_transfer_id_fkey"
            columns: ["transfer_id"]
            isOneToOne: false
            referencedRelation: "owner_transfers"
            referencedColumns: ["id"]
          },
        ]
      }
      transfer_requests: {
        Row: {
          account_id: string
          actor_id: string
          created_at: string
          id: string
          ids: string[]
          result: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          account_id: string
          actor_id: string
          created_at?: string
          id: string
          ids: string[]
          result: NonNullable<Json>
        }
        Update: {
          account_id?: string
          actor_id?: string
          created_at?: string
          id?: string
          ids?: string[]
          result?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "transfer_requests_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "transfer_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          account_id: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          account_id?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "transfer_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      approve_owner_transfers: {
        Args: { p_account: string; p_ids: string[]; p_key: string }
        Returns: Json
      }
      transfer_access: {
        Args: { p_account: string; p_execute?: boolean }
        Returns: boolean
      }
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
