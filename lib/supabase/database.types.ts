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
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
