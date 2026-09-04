import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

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

  if (!code) {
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

  if (error || !data?.user?.email) {
    console.error('[auth/callback] Session exchange failed:', error?.message);
    return NextResponse.redirect(new URL('/?error=oauth_failed', origin));
  }

  const userEmail = data.user.email?.toLowerCase().trim() || '';
  const isAllowedDomain =
    userEmail.endsWith('@umt.edu.pk') ||
    userEmail.endsWith('@my.umt.edu.pk');

  if (!isAllowedDomain) {
    // Reject non-UMT emails
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL('/?error=unauthorized_domain', origin));
  }

  // Valid UMT account — safely redirect to intended relative destination
  return NextResponse.redirect(getSafeRedirectUrl(next, origin));
}
