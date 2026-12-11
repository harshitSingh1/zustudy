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
      support_requests: {
        Row: { id: string; user_id: string | null; name: string; email: string; category: string; subject: string; message: string; status: string; created_at: string; updated_at: string };
        Insert: { id?: string; user_id?: string | null; name: string; email: string; category: string; subject: string; message: string; status?: string; created_at?: string; updated_at?: string };
        Update: { status?: string };
        Relationships: [];
      };
      virtual_opponents: {
        Row: {
          id: string;
          student_id: string;
          display_identity: string;
          rating: number;
          tier: string;
          skill_profile: Json;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id: string;
          student_id: string;
          display_identity: string;
          rating: number;
          tier: string;
          skill_profile?: Json;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          student_id?: string;
          display_identity?: string;
          rating?: number;
          tier?: string;
          skill_profile?: Json;
          is_active?: boolean;
        };
        Relationships: [];
      };
      study_room_invitations: {
        Row: {
          id: string;
          room_id: string;
          inviter_id: string;
          invitee_id: string;
          room_name: string;
          inviter_display_name: string;
          invitee_display_name: string;
          status: string;
          created_at: string;
          responded_at: string | null;
        };
        Insert: {
          id?: string;
          room_id: string;
          inviter_id: string;
          invitee_id: string;
          room_name: string;
          inviter_display_name: string;
          invitee_display_name: string;
          status?: string;
          created_at?: string;
          responded_at?: string | null;
        };
        Update: {
          status?: string;
          responded_at?: string | null;
        };
      };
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
          daily_available_min_minutes?: number | null;
          daily_available_max_minutes?: number | null;
          canonical_daily_goal_minutes?: number | null;
          weekly_goal_minutes?: number | null;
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
          daily_available_min_minutes?: number | null;
          daily_available_max_minutes?: number | null;
          canonical_daily_goal_minutes?: number | null;
          weekly_goal_minutes?: number | null;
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
          daily_available_min_minutes?: number | null;
          daily_available_max_minutes?: number | null;
          canonical_daily_goal_minutes?: number | null;
          weekly_goal_minutes?: number | null;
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
          target_source?: string;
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
          target_source?: string;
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
          target_source?: string;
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
          plan_batch_id?: string | null;
          manual_completion_credit_minutes?: number;
          completed_at?: string | null;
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
          plan_batch_id?: string | null;
          manual_completion_credit_minutes?: number;
          completed_at?: string | null;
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
          plan_batch_id?: string | null;
          manual_completion_credit_minutes?: number;
          completed_at?: string | null;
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
      daily_subject_targets: {
        Row: {
          id: string;
          user_id: string;
          date_key: string;
          subject_id: string;
          target_minutes: number;
          target_source: string;
          plan_batch_id: string | null;
          payload: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          user_id: string;
          date_key: string;
          subject_id: string;
          target_minutes: number;
          target_source?: string;
          plan_batch_id?: string | null;
          payload?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          date_key?: string;
          subject_id?: string;
          target_minutes?: number;
          target_source?: string;
          plan_batch_id?: string | null;
          payload?: Json;
          updated_at?: string;
        };
      };
      study_activity_records: {
        Row: {
          id: string;
          user_id: string;
          subject_id: string | null;
          topic_id: string | null;
          timetable_block_id: string | null;
          source_type: string;
          date_key: string;
          started_at: string;
          ended_at: string;
          duration_ms: number;
          active_seconds: number;
          idempotency_key: string;
          tab_id: string | null;
          payload: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          user_id: string;
          subject_id?: string | null;
          topic_id?: string | null;
          timetable_block_id?: string | null;
          source_type: string;
          date_key: string;
          started_at: string;
          ended_at: string;
          duration_ms: number;
          active_seconds?: number;
          idempotency_key: string;
          tab_id?: string | null;
          payload?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          subject_id?: string | null;
          topic_id?: string | null;
          timetable_block_id?: string | null;
          source_type?: string;
          date_key?: string;
          started_at?: string;
          ended_at?: string;
          duration_ms?: number;
          active_seconds?: number;
          tab_id?: string | null;
          payload?: Json;
          updated_at?: string;
        };
      };
      league_question_banks: {
        Row: {
          id: 'knockout_1v1' | 'weekly_league' | 'biweekly_league';
          display_name: string;
          description: string;
          default_question_count: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: 'knockout_1v1' | 'weekly_league' | 'biweekly_league';
          display_name: string;
          description: string;
          default_question_count: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          display_name?: string;
          description?: string;
          default_question_count?: number;
          is_active?: boolean;
          updated_at?: string;
        };
      };
      league_upload_batches: {
        Row: {
          id: string;
          bank_id: string;
          format: 'json' | 'csv' | 'xlsx';
          file_name: string;
          file_checksum: string;
          total_records: number;
          imported_count: number;
          rejected_count: number;
          validation_status: 'verified' | 'partial_warnings' | 'rejected';
          uploaded_by: string | null;
          uploaded_by_email: string;
          created_at: string;
        };
        Insert: {
          id: string;
          bank_id: string;
          format: 'json' | 'csv' | 'xlsx';
          file_name: string;
          file_checksum: string;
          total_records?: number;
          imported_count?: number;
          rejected_count?: number;
          validation_status?: 'verified' | 'partial_warnings' | 'rejected';
          uploaded_by?: string | null;
          uploaded_by_email: string;
          created_at?: string;
        };
        Update: never;
      };
      league_scheduled_batches: {
        Row: {
          id: string;
          bank_id: 'weekly_league' | 'biweekly_league';
          season_type: 'weekly' | 'biweekly';
          season_number: number;
          title: string;
          question_ids: Json;
          scheduled_at: string;
          season_start_at: string;
          season_end_at: string;
          status: 'scheduled' | 'activated' | 'cancelled';
          activated_season_id: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          bank_id: 'weekly_league' | 'biweekly_league';
          season_type: 'weekly' | 'biweekly';
          season_number: number;
          title: string;
          question_ids: Json;
          scheduled_at: string;
          season_start_at: string;
          season_end_at: string;
          status?: 'scheduled' | 'activated' | 'cancelled';
          activated_season_id?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: 'scheduled' | 'activated' | 'cancelled';
          activated_season_id?: string | null;
          updated_at?: string;
        };
      };
      league_questions: {
        Row: {
          id: string;
          bank_id: string;
          external_question_id: string;
          category: string;
          difficulty: 'easy' | 'medium' | 'hard';
          correct_option: 'A' | 'B' | 'C' | 'D';
          status: 'draft' | 'published' | 'scheduled' | 'archived';
          scheduled_batch_id: string | null;
          scheduled_at: string | null;
          published_at: string | null;
          upload_batch_id: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          bank_id: string;
          external_question_id: string;
          category: string;
          difficulty: 'easy' | 'medium' | 'hard';
          correct_option: 'A' | 'B' | 'C' | 'D';
          status?: 'draft' | 'published' | 'scheduled' | 'archived';
          scheduled_batch_id?: string | null;
          scheduled_at?: string | null;
          published_at?: string | null;
          upload_batch_id?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: 'draft' | 'published' | 'scheduled' | 'archived';
          scheduled_batch_id?: string | null;
          scheduled_at?: string | null;
          published_at?: string | null;
          updated_at?: string;
        };
      };
      league_question_translations: {
        Row: {
          id: string;
          question_id: string;
          lang: 'en' | 'hi';
          statement: string;
          explanation: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          question_id: string;
          lang: 'en' | 'hi';
          statement: string;
          explanation: string;
          created_at?: string;
        };
        Update: {
          statement?: string;
          explanation?: string;
        };
      };
      league_question_options: {
        Row: {
          id: string;
          question_id: string;
          option_letter: 'A' | 'B' | 'C' | 'D';
          text_en: string;
          text_hi: string;
        };
        Insert: {
          id?: string;
          question_id: string;
          option_letter: 'A' | 'B' | 'C' | 'D';
          text_en: string;
          text_hi: string;
        };
        Update: {
          text_en?: string;
          text_hi?: string;
        };
      };
      league_season_questions: {
        Row: {
          id: string;
          season_id: string;
          question_id: string;
          question_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          season_id: string;
          question_id: string;
          question_order: number;
          created_at?: string;
        };
        Update: never;
      };
      league_match_participants: {
        Row: {
          id: string;
          match_id: string;
          slot_number: number;
          user_id: string | null;
          virtual_opponent_id: string | null;
          student_id: string;
          is_virtual: boolean;
          rating_before: number;
          tier_before: string;
          rating_after: number | null;
          tier_after: string | null;
          joined_at: string;
        };
        Insert: {
          id?: string;
          match_id: string;
          slot_number: number;
          user_id?: string | null;
          virtual_opponent_id?: string | null;
          student_id: string;
          is_virtual?: boolean;
          rating_before: number;
          tier_before: string;
          rating_after?: number | null;
          tier_after?: string | null;
          joined_at?: string;
        };
        Update: {
          rating_after?: number | null;
          tier_after?: string | null;
        };
      };
      league_opponent_response_events: {
        Row: {
          id: string;
          match_id: string;
          participant_id: string;
          question_index: number;
          event_type: 'answered_correct' | 'answered_wrong' | 'skipped' | 'timed_out';
          response_time_ms: number;
          points_awarded: number;
          occurred_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          match_id: string;
          participant_id: string;
          question_index: number;
          event_type: 'answered_correct' | 'answered_wrong' | 'skipped' | 'timed_out';
          response_time_ms: number;
          points_awarded?: number;
          occurred_at: string;
          created_at?: string;
        };
        Update: never;
      };
      league_match_results: {
        Row: {
          match_id: string;
          winner_slot: 'player_one' | 'player_two' | 'draw' | null;
          ended_reason: 'timer_expired' | 'all_answered' | 'early_knockout' | 'forfeit';
          player_one_score: number;
          player_two_score: number;
          player_one_rating_before: number;
          player_one_rating_after: number;
          player_two_rating_before: number;
          player_two_rating_after: number;
          summary_payload: Json;
          finalized_at: string;
        };
        Insert: {
          match_id: string;
          winner_slot?: 'player_one' | 'player_two' | 'draw' | null;
          ended_reason: 'timer_expired' | 'all_answered' | 'early_knockout' | 'forfeit';
          player_one_score: number;
          player_two_score: number;
          player_one_rating_before: number;
          player_one_rating_after: number;
          player_two_rating_before: number;
          player_two_rating_after: number;
          summary_payload?: Json;
          finalized_at?: string;
        };
        Update: never;
      };
      league_season_leaderboard: {
        Row: {
          id: string;
          season_id: string;
          user_id: string;
          student_id: string;
          league_tier: string;
          score: number;
          correct_count: number;
          completion_time_ms: number;
          submitted_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          season_id: string;
          user_id: string;
          student_id: string;
          league_tier: string;
          score: number;
          correct_count: number;
          completion_time_ms: number;
          submitted_at: string;
          updated_at?: string;
        };
        Update: {
          score?: number;
          correct_count?: number;
          completion_time_ms?: number;
          submitted_at?: string;
          updated_at?: string;
        };
      };
      iq_arena_personal_bests: {
        Row: {
          id: string;
          user_id: string;
          game_key: 'speed_math' | 'word_hunt' | 'pattern_forge' | 'grid_recall' | 'sequence_rush';
          mode_key: 'time_attack' | 'endless_survival' | 'standard';
          configuration_key: string;
          best_score: number;
          best_streak: number;
          best_accuracy: number | null;
          best_time_ms: number | null;
          best_level: number | null;
          attempts_count: number;
          last_score: number | null;
          last_accuracy: number | null;
          last_time_ms: number | null;
          last_played_at: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          game_key: 'speed_math' | 'word_hunt' | 'pattern_forge' | 'grid_recall' | 'sequence_rush';
          mode_key: 'time_attack' | 'endless_survival' | 'standard';
          configuration_key?: string;
          best_score?: number;
          best_streak?: number;
          best_accuracy?: number | null;
          best_time_ms?: number | null;
          best_level?: number | null;
          attempts_count?: number;
          last_score?: number | null;
          last_accuracy?: number | null;
          last_time_ms?: number | null;
          last_played_at?: string | null;
          updated_at?: string;
        };
        Update: {
          best_score?: number;
          best_streak?: number;
          best_accuracy?: number | null;
          best_time_ms?: number | null;
          best_level?: number | null;
          attempts_count?: number;
          last_score?: number | null;
          last_accuracy?: number | null;
          last_time_ms?: number | null;
          last_played_at?: string | null;
          updated_at?: string;
        };
      };
    };
    Functions: {
      get_daily_story_answer_counts: {
        Args: { p_date_key: string; p_subject_key: string; p_question_id: string };
        Returns: { option_id: string; response_count: number }[];
      };
      submit_support_request: { Args: { p_name: string; p_email: string; p_category: string; p_subject: string; p_message: string }; Returns: string };
      cancel_study_room_invitation: {
        Args: { p_invitation_id: string };
        Returns: Json;
      };
      send_study_room_invitation: {
        Args: { p_room_id: string; p_invitee_id: string };
        Returns: Json;
      };
      respond_study_room_invitation: {
        Args: { p_invitation_id: string; p_decision: string };
        Returns: Json;
      };
      get_shared_league_standings: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string; season_id: string; user_id: string; student_id: string;
          league_tier: string; attempt_status: 'submitted'; score: number;
          correct_count: number; incorrect_count: number; unanswered_count: number;
          completion_time_ms: number; started_at: string; submitted_at: string | null;
          season_type: 'weekly' | 'biweekly'; season_number: number;
        }[];
      };
      get_my_permanent_student_id: {
        Args: Record<PropertyKey, never>;
        Returns: string | null;
      };
      resolve_student_id_for_friend_request: {
        Args: { p_student_id: string };
        Returns: string | null;
      };
      touch_zustudy_global_presence: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      get_my_friend_identity_cards: {
        Args: Record<PropertyKey, never>;
        Returns: { user_id: string; display_name: string; student_id: string; is_online: boolean }[];
      };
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
      get_admin_user_emails: {
        Args: Record<PropertyKey, never>;
        Returns: { user_id: string; email: string }[];
      };
      admin_revoke_role: {
        Args: { p_target_user_id: string; p_reason?: string };
        Returns: Json;
      };
      enqueue_knockout_matchmaking: {
        Args: { p_idempotency_key?: string; p_question_ids?: Json };
        Returns: Json;
      };
      poll_knockout_matchmaking: {
        Args: { p_queue_id: string; p_question_ids?: Json; p_fallback_bot_id?: string | null };
        Returns: Json;
      };
      cancel_knockout_matchmaking: {
        Args: { p_queue_id?: string | null };
        Returns: Json;
      };
      assign_knockout_match: {
        Args: { p_queue_id: string };
        Returns: string;
      };
      finalize_knockout_match: {
        Args: { p_match_id: string; p_ended_reason?: string };
        Returns: Json;
      };
      expire_stale_knockout_matches: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      finish_knockout_match_server: {
        Args: { p_match_id: string; p_forfeit?: boolean };
        Returns: Json;
      };
      get_knockout_live_state: {
        Args: { p_match_id: string };
        Returns: Json;
      };
      submit_knockout_answer: {
        Args: { p_match_id: string; p_question_index: number; p_selected_option_id?: string | null };
        Returns: { is_correct: boolean; base_points: number; speed_bonus: number; points_awarded: number }[];
      };
      get_knockout_match_questions_safe: {
        Args: { p_match_id: string };
        Returns: {
          question_index: number; question_id: string; category: string; difficulty: string;
          statement_en: string; statement_hi: string;
          options_json: Json; correct_option: string | null;
        }[];
      };
      record_knockout_match_result: {
        Args: {
          p_match_id: string;
          p_participant_one_id: string;
          p_participant_one_student_id: string;
          p_participant_two_id?: string | null;
          p_virtual_opponent_id?: string | null;
          p_participant_two_student_id?: string;
          p_is_virtual_opponent?: boolean;
          p_question_ids?: Json;
          p_started_at?: string;
          p_ends_at?: string;
          p_ended_at?: string;
          p_ended_reason?: string;
          p_winner_id?: string | null;
          p_outcome?: string;
          p_previous_rating?: number;
          p_new_rating?: number;
          p_change_amount?: number;
          p_previous_tier?: string;
          p_new_tier?: string;
          p_opponent_rating?: number;
          p_final_scores?: Json;
          p_rating_changes?: Json;
        };
        Returns: Json;
      };
      join_study_room_atomic: {
        Args: { p_room_id: string; p_personal_study_goal?: string | null };
        Returns: Json;
      };
      get_study_room_participants_public: {
        Args: { p_room_id: string };
        Returns: {
          room_id: string;
          user_id: string;
          display_name: string;
          avatar_id: string | null;
          avatar_config: Json | null;
          level: number;
          total_xp: number;
          today_study_minutes: number;
          role: string;
          status: string;
          personal_study_goal: string | null;
          joined_at: string;
          last_active_at: string | null;
        }[];
      };
      get_community_public_profiles: {
        Args: { p_user_ids: string[] };
        Returns: {
          user_id: string;
          display_name: string;
          avatar_id: string | null;
          avatar_config: Json | null;
          level: number;
          total_xp: number;
          today_study_minutes: number;
          target_exam_label: string | null;
          grade_label: string | null;
          bio: string | null;
        }[];
      };
      accept_friend_request_atomic: {
        Args: { p_request_id: string };
        Returns: Json;
      };
      activate_due_scheduled_league_content: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
    };
  };
}


