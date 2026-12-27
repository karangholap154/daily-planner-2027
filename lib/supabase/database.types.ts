import type {
  DateFormatOption,
  ThemePreference,
  WeekStart,
} from "@/lib/constants";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type TaskStatus =
  | "not_started"
  | "in_progress"
  | "completed"
  | "cancelled";
export type RecurrenceFrequency = "daily" | "weekly" | "monthly";
export type HabitFrequency = "daily" | "weekdays";
export type HabitLogStatus = "completed" | "skipped";
export type GoalStatus =
  | "not_started"
  | "in_progress"
  | "completed"
  | "paused"
  | "abandoned";
export type GoalProgressMode = "manual" | "milestones";
export type GoalLinkEntityType = "task" | "habit" | "learning_technology";
export type SavingsGoalStatus = "active" | "completed" | "paused";
export type SavingsTargetType = "savings_goal" | "emergency_fund";
export type JobApplicationStatus =
  | "interested"
  | "preparing"
  | "applied"
  | "assessment"
  | "interview"
  | "offer"
  | "rejected"
  | "withdrawn";
export type InterviewStatus = "scheduled" | "completed" | "cancelled";
export type InterviewOutcome = "pending" | "passed" | "rejected" | "on_hold";
export type TechProficiency =
  | "beginner"
  | "intermediate"
  | "advanced"
  | "expert";
export type TechStatus = "active" | "paused" | "completed";
export type HealthRecordType = "weight" | "steps" | "activity";
export type JournalMood = "great" | "good" | "okay" | "low" | "rough";
export type NotificationType =
  | "overdue_task"
  | "upcoming_deadline"
  | "upcoming_event"
  | "habit_reminder"
  | "interview_followup";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string;
          timezone: string;
          week_start: WeekStart;
          currency: string;
          date_format: DateFormatOption;
          theme_preference: ThemePreference;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string;
          timezone?: string;
          week_start?: WeekStart;
          currency?: string;
          date_format?: DateFormatOption;
          theme_preference?: ThemePreference;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string;
          timezone?: string;
          week_start?: WeekStart;
          currency?: string;
          date_format?: DateFormatOption;
          theme_preference?: ThemePreference;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      tasks: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description: string;
          category: string;
          priority: TaskPriority;
          status: TaskStatus;
          start_date: string | null;
          due_date: string | null;
          start_time: string | null;
          end_time: string | null;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          title: string;
          description?: string;
          category?: string;
          priority?: TaskPriority;
          status?: TaskStatus;
          start_date?: string | null;
          due_date?: string | null;
          start_time?: string | null;
          end_time?: string | null;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          description?: string;
          category?: string;
          priority?: TaskPriority;
          status?: TaskStatus;
          start_date?: string | null;
          due_date?: string | null;
          start_time?: string | null;
          end_time?: string | null;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      subtasks: {
        Row: {
          id: string;
          user_id: string;
          task_id: string;
          title: string;
          is_completed: boolean;
          completed_at: string | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          task_id: string;
          title: string;
          is_completed?: boolean;
          completed_at?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          task_id?: string;
          title?: string;
          is_completed?: boolean;
          completed_at?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "subtasks_task_owner_fkey";
            columns: ["task_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      task_recurrence: {
        Row: {
          id: string;
          user_id: string;
          task_id: string;
          frequency: RecurrenceFrequency;
          interval_count: number;
          weekdays: number[] | null;
          start_date: string;
          end_date: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          task_id: string;
          frequency: RecurrenceFrequency;
          interval_count?: number;
          weekdays?: number[] | null;
          start_date: string;
          end_date?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          task_id?: string;
          frequency?: RecurrenceFrequency;
          interval_count?: number;
          weekdays?: number[] | null;
          start_date?: string;
          end_date?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "task_recurrence_task_owner_fkey";
            columns: ["task_id", "user_id"];
            isOneToOne: true;
            referencedRelation: "tasks";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      task_occurrences: {
        Row: {
          id: string;
          user_id: string;
          task_id: string;
          occurrence_date: string;
          override_title: string | null;
          override_notes: string | null;
          override_due_date: string | null;
          status: TaskStatus;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          task_id: string;
          occurrence_date: string;
          override_title?: string | null;
          override_notes?: string | null;
          override_due_date?: string | null;
          status?: TaskStatus;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          task_id?: string;
          occurrence_date?: string;
          override_title?: string | null;
          override_notes?: string | null;
          override_due_date?: string | null;
          status?: TaskStatus;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "task_occurrences_task_owner_fkey";
            columns: ["task_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      calendar_events: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description: string;
          start_date: string;
          end_date: string;
          is_all_day: boolean;
          start_time: string | null;
          end_time: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          title: string;
          description?: string;
          start_date: string;
          end_date: string;
          is_all_day?: boolean;
          start_time?: string | null;
          end_time?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          description?: string;
          start_date?: string;
          end_date?: string;
          is_all_day?: boolean;
          start_time?: string | null;
          end_time?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      time_blocks: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          block_date: string;
          start_time: string;
          end_time: string;
          task_id: string | null;
          notes: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          title: string;
          block_date: string;
          start_time: string;
          end_time: string;
          task_id?: string | null;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          block_date?: string;
          start_time?: string;
          end_time?: string;
          task_id?: string | null;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "time_blocks_task_owner_fkey";
            columns: ["task_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      goals: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description: string;
          category: string;
          start_date: string | null;
          target_date: string | null;
          status: GoalStatus;
          progress_mode: GoalProgressMode;
          manual_progress: number;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          title: string;
          description?: string;
          category?: string;
          start_date?: string | null;
          target_date?: string | null;
          status?: GoalStatus;
          progress_mode?: GoalProgressMode;
          manual_progress?: number;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          description?: string;
          category?: string;
          start_date?: string | null;
          target_date?: string | null;
          status?: GoalStatus;
          progress_mode?: GoalProgressMode;
          manual_progress?: number;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      habits: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          description: string;
          category: string;
          frequency: HabitFrequency;
          weekdays: number[] | null;
          start_date: string;
          end_date: string | null;
          is_archived: boolean;
          goal_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          name: string;
          description?: string;
          category?: string;
          frequency?: HabitFrequency;
          weekdays?: number[] | null;
          start_date?: string;
          end_date?: string | null;
          is_archived?: boolean;
          goal_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          description?: string;
          category?: string;
          frequency?: HabitFrequency;
          weekdays?: number[] | null;
          start_date?: string;
          end_date?: string | null;
          is_archived?: boolean;
          goal_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "habits_goal_owner_fkey";
            columns: ["goal_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "goals";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      habit_logs: {
        Row: {
          id: string;
          user_id: string;
          habit_id: string;
          log_date: string;
          status: HabitLogStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          habit_id: string;
          log_date: string;
          status: HabitLogStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          habit_id?: string;
          log_date?: string;
          status?: HabitLogStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "habit_logs_habit_owner_fkey";
            columns: ["habit_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "habits";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      goal_milestones: {
        Row: {
          id: string;
          user_id: string;
          goal_id: string;
          title: string;
          description: string;
          target_date: string | null;
          is_completed: boolean;
          completed_at: string | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          goal_id: string;
          title: string;
          description?: string;
          target_date?: string | null;
          is_completed?: boolean;
          completed_at?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          goal_id?: string;
          title?: string;
          description?: string;
          target_date?: string | null;
          is_completed?: boolean;
          completed_at?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "goal_milestones_goal_owner_fkey";
            columns: ["goal_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "goals";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      goal_links: {
        Row: {
          id: string;
          user_id: string;
          goal_id: string;
          entity_type: GoalLinkEntityType;
          entity_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          goal_id: string;
          entity_type: GoalLinkEntityType;
          entity_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          goal_id?: string;
          entity_type?: GoalLinkEntityType;
          entity_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "goal_links_goal_owner_fkey";
            columns: ["goal_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "goals";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      income_records: {
        Row: {
          id: string;
          user_id: string;
          amount: number;
          received_date: string;
          source: string;
          notes: string;
          is_recurring: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          amount: number;
          received_date: string;
          source: string;
          notes?: string;
          is_recurring?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          amount?: number;
          received_date?: string;
          source?: string;
          notes?: string;
          is_recurring?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      expense_categories: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          is_default: boolean;
          is_archived: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          name: string;
          is_default?: boolean;
          is_archived?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          is_default?: boolean;
          is_archived?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      expense_records: {
        Row: {
          id: string;
          user_id: string;
          amount: number;
          expense_date: string;
          category_id: string;
          description: string;
          notes: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          amount: number;
          expense_date: string;
          category_id: string;
          description: string;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          amount?: number;
          expense_date?: string;
          category_id?: string;
          description?: string;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "expense_records_category_owner_fkey";
            columns: ["category_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "expense_categories";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      budgets: {
        Row: {
          id: string;
          user_id: string;
          month_start: string;
          category_id: string | null;
          amount: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          month_start: string;
          category_id?: string | null;
          amount: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          month_start?: string;
          category_id?: string | null;
          amount?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "budgets_category_owner_fkey";
            columns: ["category_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "expense_categories";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      emergency_fund: {
        Row: {
          id: string;
          user_id: string;
          target_amount: number;
          opening_balance: number;
          notes: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          target_amount?: number;
          opening_balance?: number;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          target_amount?: number;
          opening_balance?: number;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      savings_goals: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          target_amount: number;
          opening_balance: number;
          target_date: string | null;
          notes: string;
          status: SavingsGoalStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          name: string;
          target_amount: number;
          opening_balance?: number;
          target_date?: string | null;
          notes?: string;
          status?: SavingsGoalStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          target_amount?: number;
          opening_balance?: number;
          target_date?: string | null;
          notes?: string;
          status?: SavingsGoalStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      savings_contributions: {
        Row: {
          id: string;
          user_id: string;
          target_type: SavingsTargetType;
          savings_goal_id: string | null;
          amount: number;
          contribution_date: string;
          notes: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          target_type: SavingsTargetType;
          savings_goal_id?: string | null;
          amount: number;
          contribution_date: string;
          notes?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          target_type?: SavingsTargetType;
          savings_goal_id?: string | null;
          amount?: number;
          contribution_date?: string;
          notes?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "savings_contributions_goal_owner_fkey";
            columns: ["savings_goal_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "savings_goals";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      financial_snapshots: {
        Row: {
          id: string;
          user_id: string;
          snapshot_date: string;
          cash_savings: number;
          investments: number;
          notes: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          snapshot_date: string;
          cash_savings?: number;
          investments?: number;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          snapshot_date?: string;
          cash_savings?: number;
          investments?: number;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      fi_assumptions: {
        Row: {
          id: string;
          user_id: string;
          current_age: number;
          target_fi_age: number;
          monthly_expenses: number;
          annual_inflation_pct: number;
          current_corpus: number;
          monthly_contribution: number;
          annual_return_pct: number;
          withdrawal_rate_pct: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          current_age?: number;
          target_fi_age?: number;
          monthly_expenses?: number;
          annual_inflation_pct?: number;
          current_corpus?: number;
          monthly_contribution?: number;
          annual_return_pct?: number;
          withdrawal_rate_pct?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          current_age?: number;
          target_fi_age?: number;
          monthly_expenses?: number;
          annual_inflation_pct?: number;
          current_corpus?: number;
          monthly_contribution?: number;
          annual_return_pct?: number;
          withdrawal_rate_pct?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      fi_projection_snapshots: {
        Row: {
          id: string;
          user_id: string;
          label: string;
          snapshot_date: string;
          current_age: number;
          target_fi_age: number;
          monthly_expenses: number;
          annual_inflation_pct: number;
          current_corpus: number;
          monthly_contribution: number;
          annual_return_pct: number;
          withdrawal_rate_pct: number;
          estimated_fi_corpus: number;
          estimated_fi_age: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          label: string;
          snapshot_date?: string;
          current_age: number;
          target_fi_age: number;
          monthly_expenses: number;
          annual_inflation_pct: number;
          current_corpus: number;
          monthly_contribution: number;
          annual_return_pct: number;
          withdrawal_rate_pct: number;
          estimated_fi_corpus: number;
          estimated_fi_age?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          label?: string;
          snapshot_date?: string;
          current_age?: number;
          target_fi_age?: number;
          monthly_expenses?: number;
          annual_inflation_pct?: number;
          current_corpus?: number;
          monthly_contribution?: number;
          annual_return_pct?: number;
          withdrawal_rate_pct?: number;
          estimated_fi_corpus?: number;
          estimated_fi_age?: number | null;
          created_at?: string;
        };
        Relationships: [];
      };
      employment_records: {
        Row: {
          id: string;
          user_id: string;
          company: string;
          job_title: string;
          employment_type: string;
          start_date: string;
          end_date: string | null;
          is_current: boolean;
          location_mode: string;
          notes: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          company: string;
          job_title: string;
          employment_type?: string;
          start_date: string;
          end_date?: string | null;
          is_current?: boolean;
          location_mode?: string;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          company?: string;
          job_title?: string;
          employment_type?: string;
          start_date?: string;
          end_date?: string | null;
          is_current?: boolean;
          location_mode?: string;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      appraisal_records: {
        Row: {
          id: string;
          user_id: string;
          employment_id: string;
          effective_date: string;
          previous_compensation: number | null;
          new_compensation: number;
          monthly_take_home: number | null;
          notes: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          employment_id: string;
          effective_date: string;
          previous_compensation?: number | null;
          new_compensation: number;
          monthly_take_home?: number | null;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          employment_id?: string;
          effective_date?: string;
          previous_compensation?: number | null;
          new_compensation?: number;
          monthly_take_home?: number | null;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "appraisal_records_employment_owner_fkey";
            columns: ["employment_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "employment_records";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      job_applications: {
        Row: {
          id: string;
          user_id: string;
          company: string;
          role_title: string;
          job_url: string;
          date_applied: string | null;
          status: JobApplicationStatus;
          expected_compensation: number | null;
          location_mode: string;
          next_follow_up_date: string | null;
          notes: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          company: string;
          role_title: string;
          job_url?: string;
          date_applied?: string | null;
          status?: JobApplicationStatus;
          expected_compensation?: number | null;
          location_mode?: string;
          next_follow_up_date?: string | null;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          company?: string;
          role_title?: string;
          job_url?: string;
          date_applied?: string | null;
          status?: JobApplicationStatus;
          expected_compensation?: number | null;
          location_mode?: string;
          next_follow_up_date?: string | null;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      interview_records: {
        Row: {
          id: string;
          user_id: string;
          application_id: string;
          round_name: string;
          scheduled_at: string | null;
          status: InterviewStatus;
          outcome: InterviewOutcome;
          topics_notes: string;
          feedback: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          application_id: string;
          round_name: string;
          scheduled_at?: string | null;
          status?: InterviewStatus;
          outcome?: InterviewOutcome;
          topics_notes?: string;
          feedback?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          application_id?: string;
          round_name?: string;
          scheduled_at?: string | null;
          status?: InterviewStatus;
          outcome?: InterviewOutcome;
          topics_notes?: string;
          feedback?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "interview_records_application_owner_fkey";
            columns: ["application_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "job_applications";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      technologies: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          category: string;
          proficiency: TechProficiency;
          status: TechStatus;
          notes: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          name: string;
          category?: string;
          proficiency?: TechProficiency;
          status?: TechStatus;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          category?: string;
          proficiency?: TechProficiency;
          status?: TechStatus;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      learning_topics: {
        Row: {
          id: string;
          user_id: string;
          technology_id: string;
          title: string;
          is_completed: boolean;
          completed_at: string | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          technology_id: string;
          title: string;
          is_completed?: boolean;
          completed_at?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          technology_id?: string;
          title?: string;
          is_completed?: boolean;
          completed_at?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "learning_topics_tech_owner_fkey";
            columns: ["technology_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "technologies";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      learning_topic_logs: {
        Row: {
          id: string;
          user_id: string;
          topic_id: string;
          technology_id: string;
          status: "completed" | "reopened";
          logged_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          topic_id: string;
          technology_id: string;
          status: "completed" | "reopened";
          logged_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          topic_id?: string;
          technology_id?: string;
          status?: "completed" | "reopened";
          logged_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "learning_topic_logs_topic_owner_fkey";
            columns: ["topic_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "learning_topics";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "learning_topic_logs_tech_owner_fkey";
            columns: ["technology_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "technologies";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      health_records: {
        Row: {
          id: string;
          user_id: string;
          record_type: HealthRecordType;
          record_date: string;
          value: number | null;
          unit: string;
          activity_label: string;
          notes: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          record_type: HealthRecordType;
          record_date: string;
          value?: number | null;
          unit?: string;
          activity_label?: string;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          record_type?: HealthRecordType;
          record_date?: string;
          value?: number | null;
          unit?: string;
          activity_label?: string;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      body_measurements: {
        Row: {
          id: string;
          user_id: string;
          measurement_type: string;
          measured_date: string;
          value: number;
          unit: string;
          notes: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          measurement_type: string;
          measured_date: string;
          value: number;
          unit?: string;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          measurement_type?: string;
          measured_date?: string;
          value?: number;
          unit?: string;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      journal_entries: {
        Row: {
          id: string;
          user_id: string;
          entry_date: string;
          mood: JournalMood | null;
          reflection_text: string;
          accomplishments: string;
          improvement: string;
          gratitude: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          entry_date: string;
          mood?: JournalMood | null;
          reflection_text?: string;
          accomplishments?: string;
          improvement?: string;
          gratitude?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          entry_date?: string;
          mood?: JournalMood | null;
          reflection_text?: string;
          accomplishments?: string;
          improvement?: string;
          gratitude?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      weekly_reviews: {
        Row: {
          id: string;
          user_id: string;
          week_start: string;
          week_end: string;
          overall_score: number | null;
          snapshot: Json;
          achievements: string;
          improvements: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          week_start: string;
          week_end: string;
          overall_score?: number | null;
          snapshot?: Json;
          achievements?: string;
          improvements?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          week_start?: string;
          week_end?: string;
          overall_score?: number | null;
          snapshot?: Json;
          achievements?: string;
          improvements?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          notification_type: NotificationType;
          title: string;
          body: string;
          link_href: string;
          dedupe_key: string;
          is_read: boolean;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          notification_type: NotificationType;
          title: string;
          body?: string;
          link_href?: string;
          dedupe_key: string;
          is_read?: boolean;
          read_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          notification_type?: NotificationType;
          title?: string;
          body?: string;
          link_href?: string;
          dedupe_key?: string;
          is_read?: boolean;
          read_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      notification_preferences: {
        Row: {
          id: string;
          user_id: string;
          overdue_tasks_enabled: boolean;
          upcoming_deadlines_enabled: boolean;
          upcoming_events_enabled: boolean;
          habit_reminders_enabled: boolean;
          interview_followups_enabled: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          overdue_tasks_enabled?: boolean;
          upcoming_deadlines_enabled?: boolean;
          upcoming_events_enabled?: boolean;
          habit_reminders_enabled?: boolean;
          interview_followups_enabled?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          overdue_tasks_enabled?: boolean;
          upcoming_deadlines_enabled?: boolean;
          upcoming_events_enabled?: boolean;
          habit_reminders_enabled?: boolean;
          interview_followups_enabled?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type TaskRow = Database["public"]["Tables"]["tasks"]["Row"];
export type SubtaskRow = Database["public"]["Tables"]["subtasks"]["Row"];
export type TaskRecurrenceRow =
  Database["public"]["Tables"]["task_recurrence"]["Row"];
export type TaskOccurrenceRow =
  Database["public"]["Tables"]["task_occurrences"]["Row"];
export type CalendarEventRow =
  Database["public"]["Tables"]["calendar_events"]["Row"];
export type TimeBlockRow = Database["public"]["Tables"]["time_blocks"]["Row"];

export interface TaskWithRelations extends TaskRow {
  subtasks: SubtaskRow[];
  recurrence: TaskRecurrenceRow | null;
  occurrences: TaskOccurrenceRow[];
}

export type GoalRow = Database["public"]["Tables"]["goals"]["Row"];
export type HabitRow = Database["public"]["Tables"]["habits"]["Row"];
export type HabitLogRow = Database["public"]["Tables"]["habit_logs"]["Row"];
export type GoalMilestoneRow =
  Database["public"]["Tables"]["goal_milestones"]["Row"];
export type GoalLinkRow = Database["public"]["Tables"]["goal_links"]["Row"];

export interface HabitWithLogs extends HabitRow {
  logs: HabitLogRow[];
}

export interface GoalWithRelations extends GoalRow {
  milestones: GoalMilestoneRow[];
  links: GoalLinkRow[];
}

export type IncomeRow = Database["public"]["Tables"]["income_records"]["Row"];
export type ExpenseCategoryRow =
  Database["public"]["Tables"]["expense_categories"]["Row"];
export type ExpenseRow = Database["public"]["Tables"]["expense_records"]["Row"];
export type BudgetRow = Database["public"]["Tables"]["budgets"]["Row"];
export type EmergencyFundRow =
  Database["public"]["Tables"]["emergency_fund"]["Row"];
export type SavingsGoalRow =
  Database["public"]["Tables"]["savings_goals"]["Row"];
export type SavingsContributionRow =
  Database["public"]["Tables"]["savings_contributions"]["Row"];
export type FinancialSnapshotRow =
  Database["public"]["Tables"]["financial_snapshots"]["Row"];
export type FiAssumptionsRow =
  Database["public"]["Tables"]["fi_assumptions"]["Row"];
export type FiProjectionSnapshotRow =
  Database["public"]["Tables"]["fi_projection_snapshots"]["Row"];
export type EmploymentRow =
  Database["public"]["Tables"]["employment_records"]["Row"];
export type AppraisalRow =
  Database["public"]["Tables"]["appraisal_records"]["Row"];
export type JobApplicationRow =
  Database["public"]["Tables"]["job_applications"]["Row"];
export type InterviewRow =
  Database["public"]["Tables"]["interview_records"]["Row"];

export interface JobApplicationWithInterviews extends JobApplicationRow {
  interviews: InterviewRow[];
}

export type TechnologyRow =
  Database["public"]["Tables"]["technologies"]["Row"];
export type LearningTopicRow =
  Database["public"]["Tables"]["learning_topics"]["Row"];
export type LearningTopicLogRow =
  Database["public"]["Tables"]["learning_topic_logs"]["Row"];

export interface TechnologyWithTopics extends TechnologyRow {
  topics: LearningTopicRow[];
}

export type HealthRecordRow =
  Database["public"]["Tables"]["health_records"]["Row"];
export type BodyMeasurementRow =
  Database["public"]["Tables"]["body_measurements"]["Row"];
export type JournalEntryRow =
  Database["public"]["Tables"]["journal_entries"]["Row"];
export type WeeklyReviewRow =
  Database["public"]["Tables"]["weekly_reviews"]["Row"];
export type NotificationRow =
  Database["public"]["Tables"]["notifications"]["Row"];
export type NotificationPreferencesRow =
  Database["public"]["Tables"]["notification_preferences"]["Row"];
