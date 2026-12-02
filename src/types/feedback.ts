// File: types/feedback.ts
export interface Feedback {
  id: number;
  name: string;
  position: string;
  company: string;
  quote: string;
  logo_url: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ApiResponse<T> {
  success?: boolean;
  message?: string;
  data?: T;
  errors?: Record<string, string[]>;
}

export type ApiListResponse<T> = ApiResponse<T[]>;
