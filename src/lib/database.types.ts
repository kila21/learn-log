// Database types for supabase/migrations/20261210000000_init.sql.
// Written in the same format as `supabase gen types typescript`.
// Regenerate from the real project with: npm run db:types

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      chapters: {
        Row: {
          created_at: string
          id: string
          log_entry_id: string
          position: number
          title: string
          updated_at: string
          url: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          log_entry_id: string
          position?: number
          title: string
          updated_at?: string
          url?: string | null
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          log_entry_id?: string
          position?: number
          title?: string
          updated_at?: string
          url?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'chapters_log_entry_id_fkey'
            columns: ['log_entry_id']
            isOneToOne: false
            referencedRelation: 'log_entries'
            referencedColumns: ['id']
          },
        ]
      }
      challenges: {
        Row: {
          created_at: string
          difficulty: string
          done_on: string
          id: string
          name: string
          platform: Database['public']['Enums']['platform']
          status: Database['public']['Enums']['challenge_status']
          updated_at: string
          url: string
          user_id: string
        }
        Insert: {
          created_at?: string
          difficulty?: string
          done_on: string
          id?: string
          name: string
          platform: Database['public']['Enums']['platform']
          status?: Database['public']['Enums']['challenge_status']
          updated_at?: string
          url?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          difficulty?: string
          done_on?: string
          id?: string
          name?: string
          platform?: Database['public']['Enums']['platform']
          status?: Database['public']['Enums']['challenge_status']
          updated_at?: string
          url?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_picks: {
        Row: {
          created_at: string
          id: string
          pick_date: string
          updated_at: string
          user_id: string
          words: string[]
        }
        Insert: {
          created_at?: string
          id?: string
          pick_date: string
          updated_at?: string
          user_id?: string
          words?: string[]
        }
        Update: {
          created_at?: string
          id?: string
          pick_date?: string
          updated_at?: string
          user_id?: string
          words?: string[]
        }
        Relationships: []
      }
      known_words: {
        Row: {
          created_at: string
          id: string
          updated_at: string
          user_id: string
          word: string
        }
        Insert: {
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
          word: string
        }
        Update: {
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
          word?: string
        }
        Relationships: []
      }
      log_entries: {
        Row: {
          created_at: string
          id: string
          minutes: number
          note: string
          study_date: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          minutes?: number
          note?: string
          study_date: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          minutes?: number
          note?: string
          study_date?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_settings: {
        Row: {
          auto_speak: boolean
          created_at: string
          daily_word_count: number
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          auto_speak?: boolean
          created_at?: string
          daily_word_count?: number
          id?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          auto_speak?: boolean
          created_at?: string
          daily_word_count?: number
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      word_reviews: {
        Row: {
          box: number
          correct: number
          created_at: string
          direction: Database['public']['Enums']['review_direction']
          due_on: string
          id: string
          last_reviewed_on: string | null
          updated_at: string
          user_id: string
          word_id: string
          wrong: number
        }
        Insert: {
          box?: number
          correct?: number
          created_at?: string
          direction: Database['public']['Enums']['review_direction']
          due_on?: string
          id?: string
          last_reviewed_on?: string | null
          updated_at?: string
          user_id?: string
          word_id: string
          wrong?: number
        }
        Update: {
          box?: number
          correct?: number
          created_at?: string
          direction?: Database['public']['Enums']['review_direction']
          due_on?: string
          id?: string
          last_reviewed_on?: string | null
          updated_at?: string
          user_id?: string
          word_id?: string
          wrong?: number
        }
        Relationships: [
          {
            foreignKeyName: 'word_reviews_word_id_fkey'
            columns: ['word_id']
            isOneToOne: false
            referencedRelation: 'words'
            referencedColumns: ['id']
          },
        ]
      }
      words: {
        Row: {
          added_on: string
          created_at: string
          english: string
          examples: string[]
          georgian: string
          id: string
          note: string
          status: Database['public']['Enums']['word_status']
          tags: string[]
          updated_at: string
          user_id: string
        }
        Insert: {
          added_on?: string
          created_at?: string
          english: string
          examples?: string[]
          georgian: string
          id?: string
          note?: string
          status?: Database['public']['Enums']['word_status']
          tags?: string[]
          updated_at?: string
          user_id?: string
        }
        Update: {
          added_on?: string
          created_at?: string
          english?: string
          examples?: string[]
          georgian?: string
          id?: string
          note?: string
          status?: Database['public']['Enums']['word_status']
          tags?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      import_data: {
        Args: { p_data: Json; p_replace?: boolean }
        Returns: Json
      }
      save_log_entry: {
        Args: {
          p_chapters?: Json
          p_id: string
          p_minutes: number
          p_note: string
          p_study_date: string
        }
        Returns: string
      }
      save_word: {
        Args: { p_reviews: Json; p_word: Json }
        Returns: string
      }
    }
    Enums: {
      challenge_status: 'solved' | 'stuck' | 'redo'
      platform: 'exercism' | 'codewars' | 'jsinfo'
      review_direction: 'recognize' | 'recall'
      word_status: 'new' | 'learning' | 'learned'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database['public']

export type Tables<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row']
export type TablesInsert<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Insert']
export type TablesUpdate<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Update']
export type Enums<T extends keyof PublicSchema['Enums']> = PublicSchema['Enums'][T]
