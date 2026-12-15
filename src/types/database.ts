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
      authors: {
        Row: {
          id: number
          name: string
        }
        ComputedFields: never
        Insert: {
          id?: never
          name: string
        }
        Update: {
          id?: never
          name?: string
        }
        Relationships: []
      }
      characters: {
        Row: {
          description: string | null
          id: number
          manhwa_id: number
          name: string
          role: string | null
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          id?: never
          manhwa_id: number
          name: string
          role?: string | null
        }
        Update: {
          description?: string | null
          id?: never
          manhwa_id?: number
          name?: string
          role?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "characters_manhwa_id_fkey"
            columns: ["manhwa_id"]
            isOneToOne: false
            referencedRelation: "manhwas"
            referencedColumns: ["id"]
          },
        ]
      }
      genres: {
        Row: {
          id: number
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          id?: never
          name: string
          slug: string
        }
        Update: {
          id?: never
          name?: string
          slug?: string
        }
        Relationships: []
      }
      library_entries: {
        Row: {
          created_at: string
          finished_at: string | null
          id: number
          manhwa_id: number
          notes: string | null
          progress: number
          rating: number | null
          started_at: string | null
          status: Database["public"]["Enums"]["reading_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          finished_at?: string | null
          id?: never
          manhwa_id: number
          notes?: string | null
          progress?: number
          rating?: number | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["reading_status"]
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          finished_at?: string | null
          id?: never
          manhwa_id?: number
          notes?: string | null
          progress?: number
          rating?: number | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["reading_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "library_entries_manhwa_id_fkey"
            columns: ["manhwa_id"]
            isOneToOne: false
            referencedRelation: "manhwas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_entries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      manhwa_authors: {
        Row: {
          author_id: number
          manhwa_id: number
          role: Database["public"]["Enums"]["author_role"]
        }
        ComputedFields: never
        Insert: {
          author_id: number
          manhwa_id: number
          role?: Database["public"]["Enums"]["author_role"]
        }
        Update: {
          author_id?: number
          manhwa_id?: number
          role?: Database["public"]["Enums"]["author_role"]
        }
        Relationships: [
          {
            foreignKeyName: "manhwa_authors_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "authors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manhwa_authors_manhwa_id_fkey"
            columns: ["manhwa_id"]
            isOneToOne: false
            referencedRelation: "manhwas"
            referencedColumns: ["id"]
          },
        ]
      }
      manhwa_genres: {
        Row: {
          genre_id: number
          manhwa_id: number
        }
        ComputedFields: never
        Insert: {
          genre_id: number
          manhwa_id: number
        }
        Update: {
          genre_id?: number
          manhwa_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "manhwa_genres_genre_id_fkey"
            columns: ["genre_id"]
            isOneToOne: false
            referencedRelation: "genres"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manhwa_genres_manhwa_id_fkey"
            columns: ["manhwa_id"]
            isOneToOne: false
            referencedRelation: "manhwas"
            referencedColumns: ["id"]
          },
        ]
      }
      manhwa_tags: {
        Row: {
          manhwa_id: number
          tag_id: number
        }
        ComputedFields: never
        Insert: {
          manhwa_id: number
          tag_id: number
        }
        Update: {
          manhwa_id?: number
          tag_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "manhwa_tags_manhwa_id_fkey"
            columns: ["manhwa_id"]
            isOneToOne: false
            referencedRelation: "manhwas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manhwa_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      manhwa_titles: {
        Row: {
          id: number
          is_primary: boolean
          language: string
          manhwa_id: number
          title: string
        }
        ComputedFields: never
        Insert: {
          id?: never
          is_primary?: boolean
          language: string
          manhwa_id: number
          title: string
        }
        Update: {
          id?: never
          is_primary?: boolean
          language?: string
          manhwa_id?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "manhwa_titles_manhwa_id_fkey"
            columns: ["manhwa_id"]
            isOneToOne: false
            referencedRelation: "manhwas"
            referencedColumns: ["id"]
          },
        ]
      }
      manhwas: {
        Row: {
          chapter_count: number | null
          cover_path: string | null
          created_at: string
          end_year: number | null
          id: number
          publication_year: number | null
          rating_avg: number
          rating_count: number
          readers_count: number
          slug: string
          status: Database["public"]["Enums"]["publication_status"]
          synopsis: string | null
          type: Database["public"]["Enums"]["work_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          chapter_count?: number | null
          cover_path?: string | null
          created_at?: string
          end_year?: number | null
          id?: never
          publication_year?: number | null
          rating_avg?: number
          rating_count?: number
          readers_count?: number
          slug: string
          status?: Database["public"]["Enums"]["publication_status"]
          synopsis?: string | null
          type?: Database["public"]["Enums"]["work_type"]
          updated_at?: string
        }
        Update: {
          chapter_count?: number | null
          cover_path?: string | null
          created_at?: string
          end_year?: number | null
          id?: never
          publication_year?: number | null
          rating_avg?: number
          rating_count?: number
          readers_count?: number
          slug?: string
          status?: Database["public"]["Enums"]["publication_status"]
          synopsis?: string | null
          type?: Database["public"]["Enums"]["work_type"]
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          biography: string | null
          created_at: string
          display_name: string | null
          id: string
          is_public: boolean
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          biography?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          is_public?: boolean
          updated_at?: string
          username: string
        }
        Update: {
          avatar_url?: string | null
          biography?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          is_public?: boolean
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      tags: {
        Row: {
          id: number
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          id?: never
          name: string
          slug: string
        }
        Update: {
          id?: never
          name?: string
          slug?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_profile_stats: {
        Args: { p_username: string }
        Returns: {
          avg_rating: number
          chapters_read: number
          completed: number
          dropped: number
          on_hold: number
          plan_to_read: number
          reading: number
          total: number
        }[]
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_username_available: { Args: { p_username: string }; Returns: boolean }
      save_manhwa: { Args: { p: Json }; Returns: number }
      search_manhwas: {
        Args: {
          p_genre?: string
          p_limit?: number
          p_offset?: number
          p_query?: string
          p_sort?: string
        }
        Returns: {
          cover_path: string
          id: number
          rating_avg: number
          rating_count: number
          readers_count: number
          slug: string
          status: Database["public"]["Enums"]["publication_status"]
          title: string
          type: Database["public"]["Enums"]["work_type"]
        }[]
      }
    }
    Enums: {
      author_role: "story" | "art" | "original_author" | "adaptation"
      publication_status: "ongoing" | "completed" | "hiatus" | "cancelled"
      reading_status:
        | "plan_to_read"
        | "reading"
        | "completed"
        | "on_hold"
        | "dropped"
      work_type: "manhwa" | "novel"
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
      author_role: ["story", "art", "original_author", "adaptation"],
      publication_status: ["ongoing", "completed", "hiatus", "cancelled"],
      reading_status: [
        "plan_to_read",
        "reading",
        "completed",
        "on_hold",
        "dropped",
      ],
      work_type: ["manhwa", "novel"],
    },
  },
} as const
