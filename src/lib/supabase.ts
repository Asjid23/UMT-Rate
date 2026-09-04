import { createBrowserClient } from '@supabase/ssr';

/**
 * SUPABASE DASHBOARD CONFIGURATION (required for Google OAuth):
 *
 * 1. Authentication → Providers → Google
 *    - Enable the Google provider
 *    - Paste your Google Cloud OAuth 2.0 Client ID & Client Secret
 *    - Get credentials at: https://console.cloud.google.com/apis/credentials
 *    - Authorised redirect URI (in Google Console): https://<project>.supabase.co/auth/v1/callback
 *
 * 2. Authentication → URL Configuration → Redirect URLs
 *    - Add: http://localhost:3000/auth/callback        ← local dev
 *    - Add: https://<your-production-domain>/auth/callback ← production
 */

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/**
 * Single browser Supabase client — reads/writes session via cookies.
 * Using createBrowserClient from @supabase/ssr ensures the session set
 * by the /auth/callback route handler is automatically picked up.
 */
export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);

/**
 * Verifies if an email belongs to any official University of Management and Technology (UMT) domain.
 * Supports:
 * - @umt.edu.pk (Faculty / Staff / General)
 * - @my.umt.edu.pk (Students)
 * - @skt.umt.edu.pk (Sialkot Campus)
 * - Any official UMT subdomain (*.umt.edu.pk)
 */
export function isUmtEmail(email?: string | null): boolean {
  if (!email || typeof email !== 'string') return false;
  const clean = email.toLowerCase().trim();
  if (!clean.includes('@')) return false;
  const domain = clean.split('@')[1];
  if (!domain) return false;
  return domain === 'umt.edu.pk' || domain.endsWith('.umt.edu.pk');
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
  user_id?: string;
  course_code: string;
  subject?: string;
  rating: number;
  tags: string[];
  comment: string;
  created_at: string;
};
