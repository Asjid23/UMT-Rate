import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// Client-side Supabase client (browser)
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Server-side Supabase client (for Server Components / API routes)
export function createServerSupabaseClient() {
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
    },
  });
}

// Database Types
export type Professor = {
  id: string;
  name: string;
  school: string;
  department: string;
  campus: string;
  photo_url?: string;
  subjects?: string;
  created_at: string;
  avg_rating?: number;
  review_count?: number;
};

export type Review = {
  id: string;
  professor_id: string;
  user_id: string;
  course_code: string;
  subject?: string;
  rating: number;
  tags: string[];
  comment: string;
  created_at: string;
};
