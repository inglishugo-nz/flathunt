/**
 * Hand-written until `supabase gen types typescript` runs against the project.
 * Mirrors the `20260510000000_initial.sql` schema 1:1. If you regenerate, this
 * file is overwritten, and that's fine: it's the source-of-truth direction.
 */

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; email: string; display_name: string | null; avatar_url: string | null; created_at: string };
        Insert: { id: string; email: string; display_name?: string | null; avatar_url?: string | null; created_at?: string };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
      };
      couples: {
        Row: {
          id: string;
          name: string | null;
          invite_code: string;
          status: "open" | "paired" | "archived";
          created_by: string;
          created_at: string;
          paired_at: string | null;
        };
        Insert: {
          id?: string;
          name?: string | null;
          invite_code: string;
          status?: "open" | "paired" | "archived";
          created_by: string;
          created_at?: string;
          paired_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["couples"]["Insert"]>;
      };
      couple_members: {
        Row: { couple_id: string; user_id: string; role: "initiator" | "partner"; joined_at: string };
        Insert: { couple_id: string; user_id: string; role: "initiator" | "partner"; joined_at?: string };
        Update: Partial<Database["public"]["Tables"]["couple_members"]["Insert"]>;
      };
      pins: {
        Row: {
          id: string;
          couple_id: string;
          owner_user_id: string | null;
          label: string;
          address: string | null;
          lat: number;
          lng: number;
          mode: "transit" | "walk" | "cycle" | "driving";
          max_minutes: number;
          color: string;
          created_at: string;
          deleted_at: string | null;
        };
        Insert: Omit<Database["public"]["Tables"]["pins"]["Row"], "id" | "created_at" | "deleted_at"> & {
          id?: string;
          created_at?: string;
          deleted_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["pins"]["Insert"]>;
      };
      criteria: {
        Row: {
          couple_id: string;
          min_bedrooms: number;
          max_bedrooms: number | null;
          min_rent_pcm: number | null;
          max_rent_pcm: number;
          property_types: string[];
          extras: Record<string, unknown>;
          updated_at: string;
          onboarded_at: string | null;
        };
        Insert: Omit<Database["public"]["Tables"]["criteria"]["Row"], "updated_at" | "onboarded_at"> & {
          updated_at?: string;
          onboarded_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["criteria"]["Insert"]>;
      };
      listings: {
        Row: {
          id: string;
          dedup_key: string;
          title: string | null;
          description: string | null;
          price_pcm: number;
          bedrooms: number | null;
          bathrooms: number | null;
          property_type: string | null;
          address: string | null;
          postcode: string | null;
          lat: number | null;
          lng: number | null;
          photos: string[];
          floorplan_url: string | null;
          agent_name: string | null;
          status: "live" | "let" | "removed";
          raw: Record<string, unknown>;
          first_seen_at: string;
          last_seen_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["listings"]["Row"], "id" | "first_seen_at" | "last_seen_at"> & {
          id?: string;
          first_seen_at?: string;
          last_seen_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["listings"]["Insert"]>;
      };
      listing_sources: {
        Row: { listing_id: string; source: "rightmove" | "zoopla" | "openrent" | "manual"; source_id: string; source_url: string };
        Insert: Database["public"]["Tables"]["listing_sources"]["Row"];
        Update: Partial<Database["public"]["Tables"]["listing_sources"]["Row"]>;
      };
      listing_pin_times: {
        Row: { listing_id: string; pin_id: string; minutes: number; mode: string; computed_at: string };
        Insert: Omit<Database["public"]["Tables"]["listing_pin_times"]["Row"], "computed_at"> & { computed_at?: string };
        Update: Partial<Database["public"]["Tables"]["listing_pin_times"]["Insert"]>;
      };
      swipes: {
        Row: {
          couple_id: string;
          user_id: string;
          listing_id: string;
          direction: "left" | "right" | "super";
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["swipes"]["Row"], "created_at"> & { created_at?: string };
        Update: Partial<Database["public"]["Tables"]["swipes"]["Insert"]>;
      };
      matches: {
        Row: {
          id: string;
          couple_id: string;
          listing_id: string;
          matched_at: string;
          status: "new" | "viewed" | "shortlisted" | "booked" | "dead";
        };
        Insert: Omit<Database["public"]["Tables"]["matches"]["Row"], "id" | "matched_at"> & {
          id?: string;
          matched_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["matches"]["Insert"]>;
      };
      match_notes: {
        Row: { id: string; match_id: string; user_id: string; body: string; created_at: string };
        Insert: Omit<Database["public"]["Tables"]["match_notes"]["Row"], "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["match_notes"]["Insert"]>;
      };
      listing_comments: {
        Row: { id: string; couple_id: string; listing_id: string; user_id: string; body: string; created_at: string };
        Insert: Omit<Database["public"]["Tables"]["listing_comments"]["Row"], "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["listing_comments"]["Insert"]>;
      };
      scrape_runs: {
        Row: {
          id: string;
          source: string;
          apify_run_id: string | null;
          status: "queued" | "running" | "succeeded" | "failed";
          area_label: string | null;
          started_at: string;
          finished_at: string | null;
          items_seen: number;
          items_inserted: number;
          error: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["scrape_runs"]["Row"]> & { source: string };
        Update: Partial<Database["public"]["Tables"]["scrape_runs"]["Row"]>;
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
