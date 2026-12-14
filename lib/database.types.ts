// Generated from the Supabase schema (project tnjxxxzwdtcyykrnnmdw). Do not edit by hand.
// Regenerate after every migration.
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
      events: {
        Row: {
          address: string | null
          checked_at: string | null
          confidence: number | null
          created_at: string
          ends_at: string | null
          event_type: string
          icon: Database["public"]["Enums"]["event_icon"]
          id: string
          is_sample: boolean
          last_ends_at: string | null
          lat: number
          lng: number
          occurrences: NonNullable<Json>
          photo_url: string | null
          place_id: string | null
          price: string | null
          review_note: string | null
          schedule_text: string | null
          shop_id: string | null
          source_level: Database["public"]["Enums"]["source_level"]
          source_url: string
          starts_at: string
          status: Database["public"]["Enums"]["review_status"]
          summary: string | null
          title: string
          updated_at: string
          venue_name: string | null
          venue_source: string | null
          venue_source_id: string | null
          why_go: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          checked_at?: string | null
          confidence?: number | null
          created_at?: string
          ends_at?: string | null
          event_type?: string
          icon?: Database["public"]["Enums"]["event_icon"]
          id?: string
          is_sample?: boolean
          last_ends_at?: string | null
          lat: number
          lng: number
          occurrences?: NonNullable<Json>
          photo_url?: string | null
          place_id?: string | null
          price?: string | null
          review_note?: string | null
          schedule_text?: string | null
          shop_id?: string | null
          source_level?: Database["public"]["Enums"]["source_level"]
          source_url: string
          starts_at: string
          status?: Database["public"]["Enums"]["review_status"]
          summary?: string | null
          title: string
          updated_at?: string
          venue_name?: string | null
          venue_source?: string | null
          venue_source_id?: string | null
          why_go?: string | null
        }
        Update: {
          address?: string | null
          checked_at?: string | null
          confidence?: number | null
          created_at?: string
          ends_at?: string | null
          event_type?: string
          icon?: Database["public"]["Enums"]["event_icon"]
          id?: string
          is_sample?: boolean
          last_ends_at?: string | null
          lat?: number
          lng?: number
          occurrences?: NonNullable<Json>
          photo_url?: string | null
          place_id?: string | null
          price?: string | null
          review_note?: string | null
          schedule_text?: string | null
          shop_id?: string | null
          source_level?: Database["public"]["Enums"]["source_level"]
          source_url?: string
          starts_at?: string
          status?: Database["public"]["Enums"]["review_status"]
          summary?: string | null
          title?: string
          updated_at?: string
          venue_name?: string | null
          venue_source?: string | null
          venue_source_id?: string | null
          why_go?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "events_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      find_card_sends: {
        Row: {
          card_id: string
          created_at: string
          read_at: string | null
          replied_at: string | null
          reply: string | null
          shop_id: string
          status: Database["public"]["Enums"]["send_status"]
        }
        ComputedFields: never
        Insert: {
          card_id: string
          created_at?: string
          read_at?: string | null
          replied_at?: string | null
          reply?: string | null
          shop_id: string
          status?: Database["public"]["Enums"]["send_status"]
        }
        Update: {
          card_id?: string
          created_at?: string
          read_at?: string | null
          replied_at?: string | null
          reply?: string | null
          shop_id?: string
          status?: Database["public"]["Enums"]["send_status"]
        }
        Relationships: [
          {
            foreignKeyName: "find_card_sends_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "find_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "find_card_sends_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      find_cards: {
        Row: {
          created_at: string
          id: string
          item_name: string
          message: string | null
          photo_path: string | null
          tags: string[]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_name: string
          message?: string | null
          photo_path?: string | null
          tags?: string[]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_name?: string
          message?: string | null
          photo_path?: string | null
          tags?: string[]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "find_cards_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ingest_queue: {
        Row: {
          address: string | null
          ai: Json | null
          ai_verdict: string | null
          borough: string | null
          category: Database["public"]["Enums"]["shop_category"] | null
          checked_at: string | null
          confidence: number | null
          created_at: string
          decision: Database["public"]["Enums"]["review_decision"] | null
          flags: string[]
          hours_text: string | null
          hours_weekly: Json | null
          id: string
          instagram: string | null
          kind: Database["public"]["Enums"]["ingest_kind"]
          lat: number | null
          lng: number | null
          name: string | null
          place_id: string | null
          raw: NonNullable<Json>
          reason: string | null
          result_id: string | null
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          source: string | null
          source_id: string | null
          source_url: string | null
          status: Database["public"]["Enums"]["review_status"]
          website: string | null
          why_go_draft: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          ai?: Json | null
          ai_verdict?: string | null
          borough?: string | null
          category?: Database["public"]["Enums"]["shop_category"] | null
          checked_at?: string | null
          confidence?: number | null
          created_at?: string
          decision?: Database["public"]["Enums"]["review_decision"] | null
          flags?: string[]
          hours_text?: string | null
          hours_weekly?: Json | null
          id?: string
          instagram?: string | null
          kind: Database["public"]["Enums"]["ingest_kind"]
          lat?: number | null
          lng?: number | null
          name?: string | null
          place_id?: string | null
          raw: NonNullable<Json>
          reason?: string | null
          result_id?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source?: string | null
          source_id?: string | null
          source_url?: string | null
          status?: Database["public"]["Enums"]["review_status"]
          website?: string | null
          why_go_draft?: string | null
        }
        Update: {
          address?: string | null
          ai?: Json | null
          ai_verdict?: string | null
          borough?: string | null
          category?: Database["public"]["Enums"]["shop_category"] | null
          checked_at?: string | null
          confidence?: number | null
          created_at?: string
          decision?: Database["public"]["Enums"]["review_decision"] | null
          flags?: string[]
          hours_text?: string | null
          hours_weekly?: Json | null
          id?: string
          instagram?: string | null
          kind?: Database["public"]["Enums"]["ingest_kind"]
          lat?: number | null
          lng?: number | null
          name?: string | null
          place_id?: string | null
          raw?: NonNullable<Json>
          reason?: string | null
          result_id?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source?: string | null
          source_id?: string | null
          source_url?: string | null
          status?: Database["public"]["Enums"]["review_status"]
          website?: string | null
          why_go_draft?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ingest_queue_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          role: Database["public"]["Enums"]["user_role"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id: string
          role?: Database["public"]["Enums"]["user_role"]
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
        }
        Relationships: []
      }
      saves: {
        Row: {
          created_at: string
          target_id: string
          target_type: Database["public"]["Enums"]["save_target"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          target_id: string
          target_type: Database["public"]["Enums"]["save_target"]
          user_id?: string
        }
        Update: {
          created_at?: string
          target_id?: string
          target_type?: Database["public"]["Enums"]["save_target"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saves_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_claims: {
        Row: {
          created_at: string
          evidence: string | null
          id: string
          reviewed_at: string | null
          reviewed_by: string | null
          shop_id: string
          status: Database["public"]["Enums"]["review_status"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          evidence?: string | null
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          shop_id: string
          status?: Database["public"]["Enums"]["review_status"]
          user_id?: string
        }
        Update: {
          created_at?: string
          evidence?: string | null
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          shop_id?: string
          status?: Database["public"]["Enums"]["review_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_claims_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shop_claims_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shop_claims_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      shops: {
        Row: {
          address: string | null
          borough: string | null
          category: Database["public"]["Enums"]["shop_category"]
          claimed_by: string | null
          created_at: string
          flag_count: number
          flag_reason: string | null
          flagged_at: string | null
          hours_checked_at: string | null
          hours_source_url: string | null
          hours_text: string | null
          hours_weekly: Json | null
          id: string
          instagram: string | null
          lat: number
          lng: number
          name: string
          place_id: string | null
          popularity_30d: number
          source: string
          source_id: string | null
          stamp_design_path: string | null
          stamp_motif_path: string | null
          status: Database["public"]["Enums"]["review_status"]
          tradition: number | null
          tradition_admin: number | null
          tradition_vote_sum: number
          tradition_votes: number
          updated_at: string
          verified: boolean
          website: string | null
          why_go: string[]
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          borough?: string | null
          category: Database["public"]["Enums"]["shop_category"]
          claimed_by?: string | null
          created_at?: string
          flag_count?: number
          flag_reason?: string | null
          flagged_at?: string | null
          hours_checked_at?: string | null
          hours_source_url?: string | null
          hours_text?: string | null
          hours_weekly?: Json | null
          id?: string
          instagram?: string | null
          lat: number
          lng: number
          name: string
          place_id?: string | null
          popularity_30d?: number
          source?: string
          source_id?: string | null
          stamp_design_path?: string | null
          stamp_motif_path?: string | null
          status?: Database["public"]["Enums"]["review_status"]
          tradition?: never
          tradition_admin?: number | null
          tradition_vote_sum?: number
          tradition_votes?: number
          updated_at?: string
          verified?: boolean
          website?: string | null
          why_go?: string[]
        }
        Update: {
          address?: string | null
          borough?: string | null
          category?: Database["public"]["Enums"]["shop_category"]
          claimed_by?: string | null
          created_at?: string
          flag_count?: number
          flag_reason?: string | null
          flagged_at?: string | null
          hours_checked_at?: string | null
          hours_source_url?: string | null
          hours_text?: string | null
          hours_weekly?: Json | null
          id?: string
          instagram?: string | null
          lat?: number
          lng?: number
          name?: string
          place_id?: string | null
          popularity_30d?: number
          source?: string
          source_id?: string | null
          stamp_design_path?: string | null
          stamp_motif_path?: string | null
          status?: Database["public"]["Enums"]["review_status"]
          tradition?: never
          tradition_admin?: number | null
          tradition_vote_sum?: number
          tradition_votes?: number
          updated_at?: string
          verified?: boolean
          website?: string | null
          why_go?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "shops_claimed_by_fkey"
            columns: ["claimed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sightings: {
        Row: {
          confidence: number
          created_at: string
          created_by: string | null
          found: boolean
          id: string
          is_sample: boolean
          item_name: string
          seen_at: string
          shop_id: string
          source_level: Database["public"]["Enums"]["source_level"]
          source_url: string | null
          stamp_id: string | null
          status: Database["public"]["Enums"]["review_status"]
          tags: string[]
        }
        ComputedFields: never
        Insert: {
          confidence?: number
          created_at?: string
          created_by?: string | null
          found?: boolean
          id?: string
          is_sample?: boolean
          item_name: string
          seen_at?: string
          shop_id: string
          source_level: Database["public"]["Enums"]["source_level"]
          source_url?: string | null
          stamp_id?: string | null
          status?: Database["public"]["Enums"]["review_status"]
          tags?: string[]
        }
        Update: {
          confidence?: number
          created_at?: string
          created_by?: string | null
          found?: boolean
          id?: string
          is_sample?: boolean
          item_name?: string
          seen_at?: string
          shop_id?: string
          source_level?: Database["public"]["Enums"]["source_level"]
          source_url?: string | null
          stamp_id?: string | null
          status?: Database["public"]["Enums"]["review_status"]
          tags?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "sightings_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sightings_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sightings_stamp_id_fkey"
            columns: ["stamp_id"]
            isOneToOne: false
            referencedRelation: "stamps"
            referencedColumns: ["id"]
          },
        ]
      }
      stamp_motifs: {
        Row: {
          category: Database["public"]["Enums"]["shop_category"]
          label_en: string
          label_ja: string
          motif_key: string
          motif_path: string | null
        }
        ComputedFields: never
        Insert: {
          category: Database["public"]["Enums"]["shop_category"]
          label_en: string
          label_ja: string
          motif_key: string
          motif_path?: string | null
        }
        Update: {
          category?: Database["public"]["Enums"]["shop_category"]
          label_en?: string
          label_ja?: string
          motif_key?: string
          motif_path?: string | null
        }
        Relationships: []
      }
      stamps: {
        Row: {
          answered_at: string | null
          collected_at: string
          design_snapshot: NonNullable<Json>
          distance_band: string
          find_item: string | null
          find_tags: string[]
          found: Database["public"]["Enums"]["found_answer"] | null
          id: string
          like_level: number | null
          open_status: Database["public"]["Enums"]["open_status"] | null
          shop_id: string
          tradition_vote: number | null
          user_id: string
          visit_date: string
        }
        ComputedFields: never
        Insert: {
          answered_at?: string | null
          collected_at?: string
          design_snapshot: NonNullable<Json>
          distance_band: string
          find_item?: string | null
          find_tags?: string[]
          found?: Database["public"]["Enums"]["found_answer"] | null
          id?: string
          like_level?: number | null
          open_status?: Database["public"]["Enums"]["open_status"] | null
          shop_id: string
          tradition_vote?: number | null
          user_id: string
          visit_date?: string
        }
        Update: {
          answered_at?: string | null
          collected_at?: string
          design_snapshot?: NonNullable<Json>
          distance_band?: string
          find_item?: string | null
          find_tags?: string[]
          found?: Database["public"]["Enums"]["found_answer"] | null
          id?: string
          like_level?: number | null
          open_status?: Database["public"]["Enums"]["open_status"] | null
          shop_id?: string
          tradition_vote?: number | null
          user_id?: string
          visit_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "stamps_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stamps_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      answer_stamp: {
        Args: {
          p_found?: Database["public"]["Enums"]["found_answer"]
          p_like_level?: number
          p_open_status?: Database["public"]["Enums"]["open_status"]
          p_stamp_id: string
          p_tradition_vote?: number
        }
        Returns: Json
      }
      approve_shop_candidates: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      collect_stamp: {
        Args: {
          p_accuracy_m: number
          p_find_item?: string
          p_find_tags?: string[]
          p_lat: number
          p_lng: number
          p_shop: string
          p_user: string
        }
        Returns: Json
      }
      hit_rate_limit: {
        Args: { p_bucket: string; p_key: string; p_limit: number; p_window_seconds: number }
        Returns: boolean
      }
      search_parse_cache_get: {
        Args: { p_q_norm: string }
        Returns: Json
      }
      search_parse_cache_put: {
        Args: { p_model: string; p_q_norm: string; p_result: Json }
        Returns: undefined
      }
      search_shops: {
        Args: {
          p_category?: Database["public"]["Enums"]["shop_category"]
          p_item?: string
          p_lat?: number
          p_limit?: number
          p_lng?: number
          p_radius_m?: number
          p_tags?: string[]
        }
        Returns: {
          best_sighting: Json
          category: Database["public"]["Enums"]["shop_category"]
          claimed: boolean
          distance_m: number
          lat: number
          lng: number
          match_kind: string | null
          match_score: number
          name: string
          place_id: string
          popularity_30d: number
          shop_id: string
          tradition: number
          verified: boolean
          why_go: string[]
        }[]
      }
    }
    Enums: {
      event_icon: "fireworks" | "torii" | "market" | "other"
      found_answer: "yes" | "no" | "browsing"
      ingest_kind: "shop" | "sighting" | "event" | "hours"
      open_status: "open" | "closed" | "moved"
      review_decision: "approve" | "reject"
      review_status: "pending" | "approved" | "rejected"
      save_target: "shop" | "event"
      send_status: "sent" | "read" | "replied"
      shop_category:
        | "grocery"
        | "stationery"
        | "books_manga"
        | "anime_games"
        | "home_goods"
        | "japanese_brand"
        | "bakery_sweets"
        | "cafe_tea"
        | "culture_spot"
        | "other"
      source_level: "claimed_shop" | "official" | "user_report" | "social"
      user_role: "user" | "shop_owner" | "admin"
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
    Enums: {
      event_icon: ["fireworks", "torii", "market", "other"],
      found_answer: ["yes", "no", "browsing"],
      ingest_kind: ["shop", "sighting", "event", "hours"],
      open_status: ["open", "closed", "moved"],
      review_decision: ["approve", "reject"],
      review_status: ["pending", "approved", "rejected"],
      save_target: ["shop", "event"],
      send_status: ["sent", "read", "replied"],
      shop_category: [
        "grocery",
        "stationery",
        "books_manga",
        "anime_games",
        "home_goods",
        "japanese_brand",
        "bakery_sweets",
        "cafe_tea",
        "culture_spot",
        "other",
      ],
      source_level: ["claimed_shop", "official", "user_report", "social"],
      user_role: ["user", "shop_owner", "admin"],
    },
  },
} as const
