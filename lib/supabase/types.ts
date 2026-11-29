// Generated from the Supabase schema (project edukate-uil). Regenerate after every migration.
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      audit_log: {
        Row: { action: string; actor_id: string; created_at: string; details: Json; entity: string; entity_id: string | null; id: string }
        Insert: { action: string; actor_id: string; created_at?: string; details?: Json; entity: string; entity_id?: string | null; id?: string }
        Update: { action?: string; actor_id?: string; created_at?: string; details?: Json; entity?: string; entity_id?: string | null; id?: string }
        Relationships: []
      }
      ai_summaries: {
        Row: { content: string; created_at: string; created_by: string | null; id: string; kind: "summary" | "simple"; material_id: string; model: string }
        Insert: never
        Update: never
        Relationships: []
      }
      chat_sessions: {
        Row: { created_at: string; id: string; material_id: string; mode: "explain" | "guide"; student_id: string; updated_at: string }
        Insert: { id?: string; material_id: string; mode?: "explain" | "guide"; student_id: string }
        Update: { mode?: "explain" | "guide"; updated_at?: string }
        Relationships: []
      }
      chat_messages: {
        Row: { citations: number[]; content: string; created_at: string; id: string; model: string | null; role: "user" | "assistant"; session_id: string; student_id: string }
        Insert: { citations?: number[]; content: string; id?: string; model?: string | null; role: "user" | "assistant"; session_id: string; student_id: string }
        Update: never
        Relationships: []
      }
      announcements: {
        Row: { archived_at: string | null; audience: string; body: string; created_at: string; created_by: string; department_id: string | null; id: string; level: number | null; recipients: number; scheduled_for: string | null; sent_at: string | null; status: string; title: string }
        Insert: never
        Update: never
        Relationships: []
      }
      notifications: {
        Row: { body: string; created_at: string; id: string; link: string | null; read_at: string | null; title: string; type: string; user_id: string }
        Insert: { body?: string; created_at?: string; id?: string; link?: string | null; read_at?: string | null; title: string; type: string; user_id: string }
        Update: { read_at?: string | null }
        Relationships: []
      }
      exams: {
        Row: { course_id: string; created_at: string; exam_at: string; id: string; student_id: string | null }
        Insert: { course_id: string; created_at?: string; exam_at: string; id?: string; student_id?: string | null }
        Update: { course_id?: string; created_at?: string; exam_at?: string; id?: string; student_id?: string | null }
        Relationships: []
      }
      courses: {
        Row: {
          archived_at: string | null
          code: string
          created_at: string
          department_id: string
          description: string | null
          id: string
          level: number
          semester: Database["public"]["Enums"]["semester_t"]
          title: string
        }
        Insert: {
          archived_at?: string | null
          code: string
          created_at?: string
          department_id: string
          description?: string | null
          id?: string
          level: number
          semester: Database["public"]["Enums"]["semester_t"]
          title: string
        }
        Update: {
          archived_at?: string | null
          code?: string
          created_at?: string
          department_id?: string
          description?: string | null
          id?: string
          level?: number
          semester?: Database["public"]["Enums"]["semester_t"]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "courses_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      deletion_requests: {
        Row: {
          requested_at: string
          status: string
          user_id: string
        }
        Insert: {
          requested_at?: string
          status?: string
          user_id: string
        }
        Update: {
          requested_at?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deletion_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      departments: {
        Row: {
          archived_at: string | null
          created_at: string
          id: string
          name: string
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      feedback: {
        Row: {
          category: string
          created_at: string
          id: string
          material_id: string | null
          message: string
          page: string | null
          resolution_note: string | null
          status: string
          user_id: string
        }
        Insert: {
          category: string
          created_at?: string
          id?: string
          material_id?: string | null
          message: string
          page?: string | null
          resolution_note?: string | null
          status?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          material_id?: string | null
          message?: string
          page?: string | null
          resolution_note?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "feedback_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedback_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      material_progress: {
        Row: {
          completed_at: string | null
          first_opened_at: string
          last_accessed_at: string
          last_page: number | null
          material_id: string
          status: Database["public"]["Enums"]["progress_status"]
          student_id: string
        }
        Insert: {
          completed_at?: string | null
          first_opened_at?: string
          last_accessed_at?: string
          last_page?: number | null
          material_id: string
          status?: Database["public"]["Enums"]["progress_status"]
          student_id: string
        }
        Update: {
          completed_at?: string | null
          first_opened_at?: string
          last_accessed_at?: string
          last_page?: number | null
          material_id?: string
          status?: Database["public"]["Enums"]["progress_status"]
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "material_progress_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "material_progress_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      material_reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          material_id: string
          reason: string
          reporter_id: string
          resolved: boolean
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
        }
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          material_id: string
          reason: string
          reporter_id: string
          resolved?: boolean
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          material_id?: string
          reason?: string
          reporter_id?: string
          resolved?: boolean
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "material_reports_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "material_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      material_votes: {
        Row: {
          created_at: string
          material_id: string
          student_id: string
        }
        Insert: {
          created_at?: string
          material_id: string
          student_id: string
        }
        Update: {
          created_at?: string
          material_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "material_votes_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "material_votes_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      material_chunks: {
        Row: { content: string; created_at: string; embedding: string; id: string; material_id: string; page: number; chunk_index: number; token_estimate: number }
        Insert: { content: string; created_at?: string; embedding: string; id?: string; material_id: string; page: number; chunk_index: number; token_estimate: number }
        Update: { content?: string; created_at?: string; embedding?: string; id?: string; material_id?: string; page?: number; chunk_index?: number; token_estimate?: number }
        Relationships: []
      }
      materials: {
        Row: {
          academic_session: string | null
          course_id: string
          created_at: string
          description: string | null
          download_allowed: boolean
          deleted_at: string | null
          deleted_by: string | null
          file_hash: string
          file_name: string
          file_path: string
          file_size: number
          id: string
          ingest_error: string | null
          ingest_status: string
          ingested_at: string | null
          is_verified: boolean
          material_type: Database["public"]["Enums"]["material_type"]
          mime_type: string
          page_count: number | null
          review_feedback: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          search: unknown
          status: Database["public"]["Enums"]["material_status"]
          title: string
          updated_at: string
          uploader_id: string | null
          useful_count: number
        }
        Insert: {
          academic_session?: string | null
          course_id: string
          created_at?: string
          description?: string | null
          download_allowed?: boolean
          deleted_at?: string | null
          deleted_by?: string | null
          file_hash: string
          file_name: string
          file_path: string
          file_size: number
          id?: string
          ingest_error?: string | null
          ingest_status?: string
          ingested_at?: string | null
          is_verified?: boolean
          material_type: Database["public"]["Enums"]["material_type"]
          mime_type: string
          page_count?: number | null
          review_feedback?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          search?: unknown
          status?: Database["public"]["Enums"]["material_status"]
          title: string
          updated_at?: string
          uploader_id?: string | null
          useful_count?: number
        }
        Update: {
          academic_session?: string | null
          course_id?: string
          created_at?: string
          description?: string | null
          download_allowed?: boolean
          deleted_at?: string | null
          deleted_by?: string | null
          file_hash?: string
          file_name?: string
          file_path?: string
          file_size?: number
          id?: string
          ingest_error?: string | null
          ingest_status?: string
          ingested_at?: string | null
          is_verified?: boolean
          material_type?: Database["public"]["Enums"]["material_type"]
          mime_type?: string
          page_count?: number | null
          review_feedback?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          search?: unknown
          status?: Database["public"]["Enums"]["material_status"]
          title?: string
          updated_at?: string
          uploader_id?: string | null
          useful_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "materials_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "materials_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "materials_uploader_id_fkey"
            columns: ["uploader_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          department_id: string | null
          full_name: string
          id: string
          level: number | null
          onboarded: boolean
          role: Database["public"]["Enums"]["user_role"]
          suspended_at: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          department_id?: string | null
          full_name: string
          id: string
          level?: number | null
          onboarded?: boolean
          role?: Database["public"]["Enums"]["user_role"]
          suspended_at?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          department_id?: string | null
          full_name?: string
          id?: string
          level?: number | null
          onboarded?: boolean
          role?: Database["public"]["Enums"]["user_role"]
          suspended_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      student_courses: {
        Row: {
          added_at: string
          course_id: string
          student_id: string
        }
        Insert: {
          added_at?: string
          course_id: string
          student_id: string
        }
        Update: {
          added_at?: string
          course_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_courses_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_courses_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      flashcards: {
        Row: {
          id: string
          material_id: string
          position: number
          front: string
          back: string
          page: number | null
          created_at: string
        }
        Insert: {
          id?: string
          material_id: string
          position: number
          front: string
          back: string
          page?: number | null
          created_at?: string
        }
        Update: {
          id?: string
          material_id?: string
          position?: number
          front?: string
          back?: string
          page?: number | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "flashcards_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_questions: {
        Row: {
          id: string
          material_id: string
          position: number
          question: string
          options: Json
          correct_index: number
          explanation: string
          topic: string
          page: number | null
          created_at: string
        }
        Insert: {
          id?: string
          material_id: string
          position: number
          question: string
          options: Json
          correct_index: number
          explanation: string
          topic: string
          page?: number | null
          created_at?: string
        }
        Update: {
          id?: string
          material_id?: string
          position?: number
          question?: string
          options?: Json
          correct_index?: number
          explanation?: string
          topic?: string
          page?: number | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_questions_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
        ]
      }
      focus_sessions: {
        Row: { id: string; student_id: string; material_id: string | null; started_at: string; minutes: number; completed: boolean; created_at: string }
        Insert: { id?: string; student_id: string; material_id?: string | null; started_at: string; minutes: number; completed?: boolean; created_at?: string }
        Update: { id?: string; student_id?: string; material_id?: string | null; started_at?: string; minutes?: number; completed?: boolean; created_at?: string }
        Relationships: []
      }
      activity_events: {
        Row: { id: string; student_id: string; type: string; ref_id: string | null; meta: Json; created_at: string }
        Insert: { id?: string; student_id: string; type: string; ref_id?: string | null; meta?: Json; created_at?: string }
        Update: { id?: string; student_id?: string; type?: string; ref_id?: string | null; meta?: Json; created_at?: string }
        Relationships: []
      }
      flashcard_reviews: {
        Row: {
          card_id: string
          student_id: string
          ease: number
          interval_days: number
          reps: number
          due_at: string
          last_rating: string
          updated_at: string
        }
        Insert: {
          card_id: string
          student_id: string
          ease?: number
          interval_days?: number
          reps?: number
          due_at?: string
          last_rating: string
          updated_at?: string
        }
        Update: {
          card_id?: string
          student_id?: string
          ease?: number
          interval_days?: number
          reps?: number
          due_at?: string
          last_rating?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "flashcard_reviews_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "flashcards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "flashcard_reviews_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_attempts: {
        Row: {
          id: string
          student_id: string
          material_id: string
          mode: string
          total: number
          correct: number
          score_pct: number
          created_at: string
        }
        Insert: {
          id?: string
          student_id: string
          material_id: string
          mode: string
          total: number
          correct: number
          score_pct: number
          created_at?: string
        }
        Update: {
          id?: string
          student_id?: string
          material_id?: string
          mode?: string
          total?: number
          correct?: number
          score_pct?: number
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_attempts_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_attempts_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_attempt_answers: {
        Row: {
          attempt_id: string
          question_id: string
          position: number
          chosen_index: number | null
          is_correct: boolean
        }
        Insert: {
          attempt_id: string
          question_id: string
          position: number
          chosen_index?: number | null
          is_correct: boolean
        }
        Update: {
          attempt_id?: string
          question_id?: string
          position?: number
          chosen_index?: number | null
          is_correct?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "quiz_attempt_answers_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "quiz_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_attempt_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "quiz_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      user_settings: {
        Row: {
          buhari_mode: string
          focus_minutes: number
          notify_daily: boolean
          notify_exam: boolean
          notify_flashcards: boolean
          notify_new_materials: boolean
          notify_upload_updates: boolean
          updated_at: string
          user_id: string
          weekly_goal: number | null
        }
        Insert: {
          buhari_mode?: string
          focus_minutes?: number
          notify_daily?: boolean
          notify_exam?: boolean
          notify_flashcards?: boolean
          notify_new_materials?: boolean
          notify_upload_updates?: boolean
          updated_at?: string
          user_id: string
          weekly_goal?: number | null
        }
        Update: {
          buhari_mode?: string
          focus_minutes?: number
          notify_daily?: boolean
          notify_exam?: boolean
          notify_flashcards?: boolean
          notify_new_materials?: boolean
          notify_upload_updates?: boolean
          updated_at?: string
          user_id?: string
          weekly_goal?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "user_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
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
      maybe_goal_reminder: { Args: Record<string, never>; Returns: boolean }
      save_flashcards: {
        Args: { p_cards: Json; p_material: string; p_replace?: boolean }
        Returns: number
      }
      save_quiz_questions: {
        Args: { p_material: string; p_questions: Json; p_replace?: boolean }
        Returns: number
      }
      replace_material_chunks: {
        Args: { p_append?: boolean; p_chunks: Json; p_material: string }
        Returns: number
      }
      set_ingest_status: {
        Args: { p_error?: string; p_material: string; p_status: string }
        Returns: undefined
      }
      save_ai_summary: {
        Args: { p_content: string; p_kind: string; p_material: string; p_model: string }
        Returns: string
      }
      match_chunks: {
        Args: { p_k?: number; p_material: string; p_query: string }
        Returns: { content: string; page: number; similarity: number }[]
      }
      find_similar_materials: {
        Args: {
          p_course: string
          p_title: string
          p_type: Database["public"]["Enums"]["material_type"]
        }
        Returns: {
          id: string
          similarity: number
          status: Database["public"]["Enums"]["material_status"]
          title: string
        }[]
      }
      review_queue: {
        Args: never
        Returns: { id: string; title: string; course_code: string; uploader_name: string | null; created_at: string; updated_at: string; resubmitted: boolean; dup_count: number; dup_best: number }[]
      }
      review_material: {
        Args: { p_material: string; p_decision: string; p_note?: string | null; p_verified?: boolean; p_title?: string | null; p_course?: string | null; p_type?: Database["public"]["Enums"]["material_type"] | null; p_session?: string | null }
        Returns: string
      }
      is_staff: { Args: never; Returns: boolean }
      is_admin: { Args: never; Returns: boolean }
      admin_overview: { Args: never; Returns: Json }
      admin_buhari_health: { Args: never; Returns: Json }
      admin_unindexed_materials: { Args: never; Returns: { id: string; title: string; course_code: string; ingest_status: string; ingest_error: string | null }[] }
      create_announcement: { Args: { p_title: string; p_body: string; p_audience: string; p_department: string | null; p_level: number | null; p_scheduled: string | null }; Returns: Json }
      archive_announcement: { Args: { p_id: string }; Returns: undefined }
      deliver_due_announcements: { Args: never; Returns: number }
      admin_reports: { Args: { p_status?: string; p_kind?: string }; Returns: { kind: string; id: string; material_id: string | null; material_title: string | null; reporter_id: string | null; reporter_name: string | null; reason: string; details: string | null; resolved: boolean; resolution_note: string | null; created_at: string }[] }
      resolve_report: { Args: { p_kind: string; p_id: string; p_note: string }; Returns: undefined }
      admin_students: { Args: { p_q?: string; p_dept?: string | null; p_level?: number | null; p_limit?: number; p_offset?: number }; Returns: { id: string; full_name: string; email: string; email_confirmed: boolean; department: string | null; level: number | null; role: Database["public"]["Enums"]["user_role"]; joined_at: string; suspended_at: string | null; uploads: number; reports: number; total: number }[] }
      set_suspended: { Args: { p_user: string; p_suspend: boolean }; Returns: undefined }
      set_user_role: { Args: { p_user: string; p_role: Database["public"]["Enums"]["user_role"] }; Returns: undefined }
      admin_user_contact: { Args: { p_user: string }; Returns: { email: string; confirmed: boolean }[] }
      material_by_hash: { Args: { p_hash: string }; Returns: { id: string | null; title: string | null; status: Database["public"]["Enums"]["material_status"]; visible: boolean }[] }
      submit_quiz: { Args: { p_material: string; p_mode: string; p_answers: Json }; Returns: string }
      quiz_answer_key: { Args: { p_attempt: string }; Returns: { question_id: string; correct_index: number; explanation: string }[] }
      material_contributor: { Args: { p_material: string }; Returns: string | null }
      library_sessions: { Args: never; Returns: { academic_session: string }[] }
      search_materials: {
        Args: {
          p_q?: string | null
          p_department?: string | null
          p_level?: number | null
          p_semester?: Database["public"]["Enums"]["semester_t"] | null
          p_course?: string | null
          p_type?: Database["public"]["Enums"]["material_type"] | null
          p_session?: string | null
          p_sort?: string
          p_limit?: number
          p_offset?: number
        }
        Returns: {
          id: string
          title: string
          material_type: Database["public"]["Enums"]["material_type"]
          academic_session: string | null
          created_at: string
          is_verified: boolean
          useful_count: number
          course_id: string
          course_code: string
          course_title: string
          level: number
          semester: Database["public"]["Enums"]["semester_t"]
          total_count: number
        }[]
      }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
    }
    Enums: {
      material_status: "pending" | "approved" | "rejected" | "needs_correction"
      material_type:
        | "lecture_note"
        | "slides"
        | "past_question"
        | "handout"
        | "practical"
        | "other"
      progress_status: "opened" | "in_progress" | "completed"
      semester_t: "first" | "second"
      user_role: "student" | "moderator" | "admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database["public"]

export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"]
export type TablesInsert<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Insert"]
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Update"]
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T]

export const Constants = {
  public: {
    Enums: {
      material_status: ["pending", "approved", "rejected", "needs_correction"],
      material_type: ["lecture_note", "slides", "past_question", "handout", "practical", "other"],
      progress_status: ["opened", "in_progress", "completed"],
      semester_t: ["first", "second"],
      user_role: ["student", "moderator", "admin"],
    },
  },
} as const
