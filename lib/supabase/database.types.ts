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
