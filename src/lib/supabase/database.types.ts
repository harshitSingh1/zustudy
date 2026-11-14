export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string;
          avatar_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name: string;
          avatar_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          display_name?: string;
          avatar_id?: string | null;
          updated_at?: string;
        };
      };
      academic_profiles: {
        Row: {
          user_id: string;
          onboarding_completed: boolean;
          completed_at: string | null;
          education_stage: string;
          exam_goals: Json;
          subjects: Json;
          availability: Json;
          fixed_commitments: Json;
          preferences: Json;
          personal_motivation: string | null;
          payload: Json;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          onboarding_completed?: boolean;
          completed_at?: string | null;
          education_stage: string;
          exam_goals?: Json;
          subjects?: Json;
          availability?: Json;
          fixed_commitments?: Json;
          preferences?: Json;
          personal_motivation?: string | null;
          payload: Json;
          updated_at?: string;
        };
        Update: {
          onboarding_completed?: boolean;
          completed_at?: string | null;
          education_stage?: string;
          exam_goals?: Json;
          subjects?: Json;
          availability?: Json;
          fixed_commitments?: Json;
          preferences?: Json;
          personal_motivation?: string | null;
          payload?: Json;
          updated_at?: string;
        };
      };
      user_preferences: {
        Row: {
          user_id: string;
          interface_language: string;
          practice_language: string;
          theme: string;
          reduced_motion: string;
          sidebar_collapsed: boolean;
          data_saver: boolean;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          interface_language?: string;
          practice_language?: string;
          theme?: string;
          reduced_motion?: string;
          sidebar_collapsed?: boolean;
          data_saver?: boolean;
          updated_at?: string;
        };
        Update: {
          interface_language?: string;
          practice_language?: string;
          theme?: string;
          reduced_motion?: string;
          sidebar_collapsed?: boolean;
          data_saver?: boolean;
          updated_at?: string;
        };
      };
      user_subjects: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          code: string | null;
          color_key: string;
          exam_tag: string | null;
          priority: string;
          difficulty: string;
          daily_target_minutes: number;
          weekly_target_minutes: number;
          is_archived: boolean;
          sort_order: number;
          payload: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          user_id: string;
          name: string;
          code?: string | null;
          color_key: string;
          exam_tag?: string | null;
          priority: string;
          difficulty: string;
          daily_target_minutes?: number;
          weekly_target_minutes?: number;
          is_archived?: boolean;
          sort_order?: number;
          payload: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          code?: string | null;
          color_key?: string;
          exam_tag?: string | null;
          priority?: string;
          difficulty?: string;
          daily_target_minutes?: number;
          weekly_target_minutes?: number;
          is_archived?: boolean;
          sort_order?: number;
          payload?: Json;
          updated_at?: string;
        };
      };
      user_subject_topics: {
        Row: {
          id: string;
          user_id: string;
          subject_id: string;
          name: string;
          status: string;
          estimated_minutes: number;
          sort_order: number;
          payload: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          user_id: string;
          subject_id: string;
          name: string;
          status: string;
          estimated_minutes?: number;
          sort_order?: number;
          payload: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          status?: string;
          estimated_minutes?: number;
          sort_order?: number;
          payload?: Json;
          updated_at?: string;
        };
      };
      timetable_blocks: {
        Row: {
          id: string;
          user_id: string;
          subject_id: string;
          topic_id: string | null;
          title: string;
          date_key: string;
          start_time: string;
          end_time: string;
          duration_minutes: number;
          status: string;
          is_locked: boolean;
          recurrence_rule: Json | null;
          exclusions: Json;
          overrides: Json;
          payload: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          user_id: string;
          subject_id: string;
          topic_id?: string | null;
          title: string;
          date_key: string;
          start_time: string;
          end_time: string;
          duration_minutes: number;
          status: string;
          is_locked?: boolean;
          recurrence_rule?: Json | null;
          exclusions?: Json;
          overrides?: Json;
          payload: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          subject_id?: string;
          topic_id?: string | null;
          title?: string;
          date_key?: string;
          start_time?: string;
          end_time?: string;
          duration_minutes?: number;
          status?: string;
          is_locked?: boolean;
          recurrence_rule?: Json | null;
          exclusions?: Json;
          overrides?: Json;
          payload?: Json;
          updated_at?: string;
        };
      };
      study_sessions: {
        Row: {
          id: string;
          user_id: string;
          subject_id: string;
          topic_id: string | null;
          timetable_block_id: string | null;
          source: string;
          mode: string | null;
          date_key: string;
          started_at: string;
          ended_at: string;
          duration_minutes: number;
          active_ms: number | null;
          paused_ms: number | null;
          timezone: string | null;
          notes: string | null;
          payload: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          user_id: string;
          subject_id: string;
          topic_id?: string | null;
          timetable_block_id?: string | null;
          source: string;
          mode?: string | null;
          date_key: string;
          started_at: string;
          ended_at: string;
          duration_minutes: number;
          active_ms?: number | null;
          paused_ms?: number | null;
          timezone?: string | null;
          notes?: string | null;
          payload: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          subject_id?: string;
          topic_id?: string | null;
          duration_minutes?: number;
          notes?: string | null;
          payload?: Json;
          updated_at?: string;
        };
      };
      study_goals: {
        Row: {
          id: string;
          user_id: string;
          type: string;
          title: string;
          frequency: string;
          target_value: number;
          status: string;
          subject_id: string | null;
          start_date: string;
          end_date: string | null;
          payload: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          user_id: string;
          type: string;
          title: string;
          frequency: string;
          target_value: number;
          status: string;
          subject_id?: string | null;
          start_date: string;
          end_date?: string | null;
          payload: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          target_value?: number;
          status?: string;
          end_date?: string | null;
          payload?: Json;
          updated_at?: string;
        };
      };
      mission_instances: {
        Row: {
          id: string;
          user_id: string;
          horizon: string;
          period_key: string;
          status: string;
          payload: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          user_id: string;
          horizon: string;
          period_key: string;
          status: string;
          payload: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: string;
          payload?: Json;
          updated_at?: string;
        };
      };
      quiz_attempts: {
        Row: {
          id: string;
          user_id: string;
          mode: string;
          status: string;
          subject_id: string | null;
          topic_id: string | null;
          exam_id: string | null;
          started_at: string;
          completed_at: string | null;
          elapsed_seconds: number;
          total_questions: number;
          score_obtained: number;
          max_score: number;
          accuracy_percent: number;
          question_snapshots: Json;
          answers: Json;
          result_summary: Json | null;
          payload: Json;
          created_at: string;
        };
        Insert: {
          id: string;
          user_id: string;
          mode: string;
          status: string;
          subject_id?: string | null;
          topic_id?: string | null;
          exam_id?: string | null;
          started_at: string;
          completed_at?: string | null;
          elapsed_seconds?: number;
          total_questions: number;
          score_obtained?: number;
          max_score?: number;
          accuracy_percent?: number;
          question_snapshots: Json;
          answers: Json;
          result_summary?: Json | null;
          payload: Json;
          created_at?: string;
        };
        Update: {
          status?: string;
          completed_at?: string | null;
          elapsed_seconds?: number;
          score_obtained?: number;
          accuracy_percent?: number;
          answers?: Json;
          result_summary?: Json | null;
          payload?: Json;
        };
      };
      mistake_notebook_entries: {
        Row: {
          id: string;
          user_id: string;
          question_id: string;
          subject_id: string;
          topic_id: string;
          status: string;
          mistake_count: number;
          personal_notes: string | null;
          question_snapshot: Json;
          payload: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          user_id: string;
          question_id: string;
          subject_id: string;
          topic_id: string;
          status: string;
          mistake_count?: number;
          personal_notes?: string | null;
          question_snapshot: Json;
          payload: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: string;
          mistake_count?: number;
          personal_notes?: string | null;
          payload?: Json;
          updated_at?: string;
        };
      };
      saved_questions: {
        Row: {
          id: string;
          user_id: string;
          question_id: string;
          subject_id: string;
          topic_id: string;
          personal_notes: string | null;
          in_spaced_repetition: boolean;
          question_snapshot: Json;
          payload: Json;
          saved_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          user_id: string;
          question_id: string;
          subject_id: string;
          topic_id: string;
          personal_notes?: string | null;
          in_spaced_repetition?: boolean;
          question_snapshot: Json;
          payload: Json;
          saved_at?: string;
          updated_at?: string;
        };
        Update: {
          personal_notes?: string | null;
          in_spaced_repetition?: boolean;
          payload?: Json;
          updated_at?: string;
        };
      };
      revision_schedules: {
        Row: {
          id: string;
          user_id: string;
          question_id: string;
          source_type: string;
          stage: number;
          interval_days: number;
          due_date_key: string;
          mastery_state: string;
          review_history: Json;
          payload: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          user_id: string;
          question_id: string;
          source_type: string;
          stage?: number;
          interval_days?: number;
          due_date_key: string;
          mastery_state: string;
          review_history?: Json;
          payload: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          stage?: number;
          interval_days?: number;
          due_date_key?: string;
          mastery_state?: string;
          review_history?: Json;
          payload?: Json;
          updated_at?: string;
        };
      };
      xp_transactions: {
        Row: {
          event_id: string;
          user_id: string;
          category: string;
          xp_delta: number;
          reason: string;
          date_key: string;
          occurred_at: string;
          payload: Json;
        };
        Insert: {
          event_id: string;
          user_id: string;
          category: string;
          xp_delta: number;
          reason: string;
          date_key: string;
          occurred_at: string;
          payload: Json;
        };
        Update: never;
      };
      gamification_profiles: {
        Row: {
          user_id: string;
          unlocked_achievements: Json;
          unlocked_rewards: Json;
          personalization: Json;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          unlocked_achievements?: Json;
          unlocked_rewards?: Json;
          personalization: Json;
          updated_at?: string;
        };
        Update: {
          unlocked_achievements?: Json;
          unlocked_rewards?: Json;
          personalization?: Json;
          updated_at?: string;
        };
      };
      notification_records: {
        Row: {
          user_id: string;
          notifications: Json;
          reminders: Json;
          daily_digests: Json;
          weekly_digests: Json;
          preferences: Json;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          notifications?: Json;
          reminders?: Json;
          daily_digests?: Json;
          weekly_digests?: Json;
          preferences: Json;
          updated_at?: string;
        };
        Update: {
          notifications?: Json;
          reminders?: Json;
          daily_digests?: Json;
          weekly_digests?: Json;
          preferences?: Json;
          updated_at?: string;
        };
      };
      taxonomy_exams: {
        Row: {
          id: string;
          code: string;
          name_en: string;
          name_hi: string;
          is_active: boolean;
          is_archived: boolean;
          sort_order: number;
          payload: Json;
          updated_at: string;
        };
        Insert: {
          id: string;
          code: string;
          name_en: string;
          name_hi: string;
          is_active?: boolean;
          is_archived?: boolean;
          sort_order?: number;
          payload: Json;
          updated_at?: string;
        };
        Update: {
          code?: string;
          name_en?: string;
          name_hi?: string;
          is_active?: boolean;
          is_archived?: boolean;
          sort_order?: number;
          payload?: Json;
          updated_at?: string;
        };
      };
      taxonomy_subjects: {
        Row: {
          id: string;
          code: string;
          name_en: string;
          name_hi: string;
          is_active: boolean;
          is_archived: boolean;
          sort_order: number;
          payload: Json;
          updated_at: string;
        };
        Insert: {
          id: string;
          code: string;
          name_en: string;
          name_hi: string;
          is_active?: boolean;
          is_archived?: boolean;
          sort_order?: number;
          payload: Json;
          updated_at?: string;
        };
        Update: {
          code?: string;
          name_en?: string;
          name_hi?: string;
          is_active?: boolean;
          is_archived?: boolean;
          sort_order?: number;
          payload?: Json;
          updated_at?: string;
        };
      };
      taxonomy_topics: {
        Row: {
          id: string;
          subject_id: string;
          code: string;
          name_en: string;
          name_hi: string;
          is_active: boolean;
          is_archived: boolean;
          sort_order: number;
          payload: Json;
          updated_at: string;
        };
        Insert: {
          id: string;
          subject_id: string;
          code: string;
          name_en: string;
          name_hi: string;
          is_active?: boolean;
          is_archived?: boolean;
          sort_order?: number;
          payload: Json;
          updated_at?: string;
        };
        Update: {
          subject_id?: string;
          code?: string;
          name_en?: string;
          name_hi?: string;
          is_active?: boolean;
          is_archived?: boolean;
          sort_order?: number;
          payload?: Json;
          updated_at?: string;
        };
      };
      questions: {
        Row: {
          id: string;
          type: string;
          status: string;
          difficulty: string;
          subject_id: string;
          topic_id: string;
          subtopic: string | null;
          exam_ids: string[];
          language_mode: string;
          marks: number;
          negative_marks: number;
          tags: string[];
          is_sample: boolean;
          version: number;
          payload: Json;
          published_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          type: string;
          status: string;
          difficulty: string;
          subject_id: string;
          topic_id: string;
          subtopic?: string | null;
          exam_ids?: string[];
          language_mode: string;
          marks: number;
          negative_marks?: number;
          tags?: string[];
          is_sample?: boolean;
          version?: number;
          payload: Json;
          published_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          type?: string;
          status?: string;
          difficulty?: string;
          subject_id?: string;
          topic_id?: string;
          subtopic?: string | null;
          exam_ids?: string[];
          language_mode?: string;
          marks?: number;
          negative_marks?: number;
          tags?: string[];
          is_sample?: boolean;
          version?: number;
          payload?: Json;
          published_at?: string | null;
          updated_at?: string;
        };
      };
      admin_roles: {
        Row: {
          user_id: string;
          email: string;
          role: 'admin' | 'super_admin' | 'content_reviewer';
          granted_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          email: string;
          role?: 'admin' | 'super_admin' | 'content_reviewer';
          granted_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          email?: string;
          role?: 'admin' | 'super_admin' | 'content_reviewer';
          granted_by?: string | null;
          updated_at?: string;
        };
      };
      admin_audit_logs: {
        Row: {
          id: string;
          admin_id: string;
          admin_email: string;
          action_type:
            | 'question_create'
            | 'question_edit'
            | 'question_publish'
            | 'question_archive'
            | 'bulk_import'
            | 'taxonomy_edit'
            | 'student_profile_update'
            | 'admin_support_note';
          target_type: 'question' | 'taxonomy' | 'student' | 'import_batch' | 'system';
          target_id: string;
          details: Json;
          reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          admin_id: string;
          admin_email: string;
          action_type:
            | 'question_create'
            | 'question_edit'
            | 'question_publish'
            | 'question_archive'
            | 'bulk_import'
            | 'taxonomy_edit'
            | 'student_profile_update'
            | 'admin_support_note';
          target_type: 'question' | 'taxonomy' | 'student' | 'import_batch' | 'system';
          target_id: string;
          details?: Json;
          reason?: string | null;
          created_at?: string;
        };
        Update: never;
      };
      daily_subject_stories: {
        Row: {
          id: string;
          user_id: string;
          date_key: string;
          subject_id: string;
          canonical_subject_key: string;
          question_id: string;
          topic_id: string;
          topic_code: string;
          selected_option_id: string | null;
          correct_option_id: string | null;
          is_correct: boolean | null;
          xp_awarded: number;
          assigned_at: string;
          answered_at: string | null;
          quiz_attempt_id: string | null;
          payload: Json;
          updated_at: string;
        };
        Insert: {
          id: string;
          user_id: string;
          date_key: string;
          subject_id: string;
          canonical_subject_key: string;
          question_id: string;
          topic_id: string;
          topic_code: string;
          selected_option_id?: string | null;
          correct_option_id?: string | null;
          is_correct?: boolean | null;
          xp_awarded?: number;
          assigned_at?: string;
          answered_at?: string | null;
          quiz_attempt_id?: string | null;
          payload?: Json;
          updated_at?: string;
        };
        Update: {
          subject_id?: string;
          selected_option_id?: string | null;
          correct_option_id?: string | null;
          is_correct?: boolean | null;
          xp_awarded?: number;
          answered_at?: string | null;
          quiz_attempt_id?: string | null;
          payload?: Json;
          updated_at?: string;
        };
      };
    };
    Functions: {
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      is_trusted_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      get_my_admin_role: {
        Args: Record<PropertyKey, never>;
        Returns: string | null;
      };
    };
  };
}

