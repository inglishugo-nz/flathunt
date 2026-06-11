export type PropertyType = "flat" | "house" | "studio" | "maisonette";

export type WizardCouple = {
  id: string;
  name: string | null;
  invite_code: string;
  status: "open" | "paired" | "archived";
};

export type WizardCriteria = {
  min_bedrooms: number;
  max_bedrooms: number | null;
  min_rent_pcm: number | null;
  max_rent_pcm: number;
  property_types: string[];
  extras: Record<string, unknown>;
  onboarded_at: string | null;
};

export type WizardPin = {
  id: string;
  label: string;
  address: string | null;
  lat: number;
  lng: number;
  mode: "transit" | "walk" | "cycle" | "driving";
  max_minutes: number;
  color: string;
  owner_user_id: string | null;
};
