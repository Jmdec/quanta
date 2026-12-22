// File: types/promo-banner.ts
export type PromoBanner = {
  id: number;
  title: string;
  image: string;
  link_url: string | null;
  interval_minutes: number;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  updated_at: string;
};
