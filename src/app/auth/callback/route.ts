import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { isUmtEmail } from '@/lib/supabase';

/**
 * Auth Callback Route — exchanges the Google OAuth code for a
 * cookie-persisted browser session via @supabase/ssr.
 *
 * SUPABASE DASHBOARD SETUP (one-time):
 *  1. Authentication → Providers → Google
 *     - Enable Google, paste Client ID & Client Secret from Google Cloud Console
 *     - Authorised redirect URI in Google Console: https://<project>.supabase.co/auth/v1/callback
 *  2. Authentication → URL Configuration → Redirect URLs
 *     - http://localhost:3000/auth/callback
 *     - https://<your-production-domain>/auth/callback
 */
function getSafeRedirectUrl(nextParam: string | null, origin: string): URL {
  if (
    nextParam &&
    nextParam.startsWith('/') &&
    !nextParam.startsWith('//') &&
    !nextParam.startsWith('/\\')
  ) {
    try {
      return new URL(nextParam, origin);
    } catch {
      return new URL('/', origin);
    }
  }
  return new URL('/', origin);
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next');
  const errorParam = searchParams.get('error');
  const errorDesc = searchParams.get('error_description');

  if (errorParam) {
    console.error('[auth/callback] OAuth provider returned error:', errorParam, errorDesc);
    const descParam = encodeURIComponent(errorDesc || errorParam);
    return NextResponse.redirect(new URL(`/?error=oauth_failed&error_description=${descParam}`, origin));
  }

  if (!code) {
    console.error('[auth/callback] No code parameter received in callback');
    return NextResponse.redirect(new URL('/?error=oauth_failed', origin));
  }

  // Use @supabase/ssr so the session is written as a browser cookie
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component — middleware will handle refresh
          }
        },
      },
    }
  );

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    console.error('[auth/callback] Session exchange failed:', error.message);
    const descParam = encodeURIComponent(error.message);
    return NextResponse.redirect(new URL(`/?error=oauth_failed&error_description=${descParam}`, origin));
  }

  // Extract email safely from user, session, or user_metadata
  const userEmail = (
    data.user?.email ||
    data.session?.user?.email ||
    data.user?.user_metadata?.email ||
    ''
  ).toLowerCase().trim();

  if (!userEmail || !isUmtEmail(userEmail)) {
    console.warn('[auth/callback] Non-UMT email or missing email rejected:', userEmail);
    // Kill the session immediately for non-UMT accounts
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL('/?error=unauthorized_domain', origin));
  }

  // Valid UMT account — safely redirect to intended relative destination
  return NextResponse.redirect(getSafeRedirectUrl(next, origin));
}
