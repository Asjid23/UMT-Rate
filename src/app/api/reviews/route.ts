import { NextResponse } from 'next/server';
import { createClient, createAdminClient } from '@/lib/supabaseServer';
import { checkBlocklists } from '@/lib/moderateText';
import { normalizeSubject } from '@/lib/subjectMatcher';

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    // 1. Authenticate user session
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized. Please sign in with your official UMT Google account.' },
        { status: 401 }
      );
    }

    // 2. Enforce official UMT domain
    const userEmail = (user.email || '').toLowerCase().trim();
    const isAllowedDomain =
      userEmail.endsWith('@umt.edu.pk') ||
      userEmail.endsWith('@my.umt.edu.pk');

    if (!isAllowedDomain) {
      return NextResponse.json(
        { error: 'Access restricted: Only verified @umt.edu.pk and @my.umt.edu.pk accounts can submit reviews.' },
        { status: 403 }
      );
    }

    // 3. Parse and validate payload
    const body = await request.json();
    const { professorId, rating, courseCode, tags, comment } = body || {};

    if (!professorId || typeof professorId !== 'string') {
      return NextResponse.json(
        { error: 'Invalid or missing professor ID.' },
        { status: 400 }
      );
    }

    const numRating = Number(rating);
    if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
      return NextResponse.json(
        { error: 'Rating must be an integer between 1 and 5.' },
        { status: 400 }
      );
    }

    const trimmedCourse = typeof courseCode === 'string' ? courseCode.trim() : '';
    if (!trimmedCourse) {
      return NextResponse.json(
        { error: 'Course name or course code is required.' },
        { status: 400 }
      );
    }

    if (trimmedCourse.length > 120) {
      return NextResponse.json(
        { error: 'Course name cannot exceed 120 characters.' },
        { status: 400 }
      );
    }

    const trimmedComment = typeof comment === 'string' ? comment.trim() : '';
    if (trimmedComment.length > 2000) {
      return NextResponse.json(
        { error: 'Review comment cannot exceed 2,000 characters.' },
        { status: 400 }
      );
    }

    const validatedTags = Array.isArray(tags)
      ? tags.filter((t): t is string => typeof t === 'string' && t.length <= 50).slice(0, 4)
      : [];

    // 4. Instant Synchronous Local Blocklist Check (0ms execution time)
    const localCourseCheck = checkBlocklists(trimmedCourse);
    if (localCourseCheck.flag) {
      return NextResponse.json(
        { error: localCourseCheck.reason ? `Course Name: ${localCourseCheck.reason}` : 'Course name contains inappropriate language.' },
        { status: 400 }
      );
    }

    if (trimmedComment) {
      const localCommentCheck = checkBlocklists(trimmedComment);
      if (localCommentCheck.flag) {
        return NextResponse.json(
          { error: localCommentCheck.reason || 'Your review contains inappropriate or toxic language.' },
          { status: 400 }
        );
      }
    }

    // 4. Normalize course / subject
    const normalizedSubject = normalizeSubject(trimmedCourse);

    // 5. Parallel Execution: Run course-specific duplicate check AND OpenAI moderation concurrently
    const apiKey = process.env.OPENAI_API_KEY;

    // A. Check if the student has already reviewed this specific professor for THIS specific course
    const duplicateCheckPromise = supabase
      .from('reviews')
      .select('id')
      .eq('professor_id', professorId)
      .eq('user_id', user.id)
      .ilike('course_code', normalizedSubject)
      .maybeSingle();

    // B. Batched OpenAI moderation call with strict 3-second AbortController timeout
    const moderationPromise = (async (): Promise<{ flag: boolean; reason?: string }> => {
      if (!apiKey) return { flag: false };

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000); // 3-second timeout

      try {
        const inputs = [trimmedCourse, trimmedComment].filter(Boolean);
        const res = await fetch('https://api.openai.com/v1/moderations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({ input: inputs }),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (res.ok) {
          const data = await res.json();
          const isFlagged = (data.results || []).some((r: { flagged?: boolean }) => r?.flagged);
          if (isFlagged) {
            return {
              flag: true,
              reason: 'Your review was flagged by automated safety filters. Please keep feedback constructive.',
            };
          }
        }
      } catch (err: unknown) {
        clearTimeout(timeoutId);
        console.warn('[API /reviews] OpenAI moderation timed out or failed, falling back to local blocklist check:', err);
      }

      return { flag: false };
    })();

    // Await both operations concurrently
    const [duplicateCheckResult, modCheckResult] = await Promise.all([
      duplicateCheckPromise,
      moderationPromise,
    ]);

    if (modCheckResult.flag) {
      return NextResponse.json(
        { error: modCheckResult.reason },
        { status: 400 }
      );
    }

    if (duplicateCheckResult.data) {
      return NextResponse.json(
        { error: 'You have already submitted a review for this professor in this specific course.' },
        { status: 400 }
      );
    }

    // 7. Insert review with genuine user.id
    const { data: newReview, error: insertError } = await supabase
      .from('reviews')
      .insert({
        professor_id: professorId,
        user_id: user.id,
        course_code: normalizedSubject,
        subject: normalizedSubject,
        rating: numRating,
        tags: validatedTags,
        comment: trimmedComment,
      })
      .select('id, professor_id, course_code, subject, rating, tags, comment, created_at')
      .single();

    if (insertError) {
      if (insertError.code === '23505' || insertError.message.includes('unique') || insertError.message.includes('duplicate')) {
        return NextResponse.json(
          { error: 'You have already submitted a review for this professor in this specific course.' },
          { status: 400 }
        );
      }
      console.error('[API /reviews] Insert error:', insertError.message);
      return NextResponse.json(
        { error: `Database insert failed: ${insertError.message}` },
        { status: 500 }
      );
    }

    // 8. Non-blocking asynchronous subject update: runs in background so user receives instant response
    (async () => {
      try {
        const admin = createAdminClient();
        const db = admin || supabase;
        const { data: profData } = await db
          .from('professors')
          .select('subjects')
          .eq('id', professorId)
          .single();

        if (profData) {
          const currentList = profData.subjects
            ? profData.subjects.split(',').map((s: string) => s.trim())
            : [];
          if (!currentList.some((s: string) => s.toLowerCase() === normalizedSubject.toLowerCase())) {
            const updated = currentList.length > 0 ? `${profData.subjects}, ${normalizedSubject}` : normalizedSubject;
            await db.from('professors').update({ subjects: updated }).eq('id', professorId);
          }
        }
      } catch {
        // Trigger on Supabase handles this automatically
      }
    })().catch((e) => console.warn('[API /reviews] Background subject update notice:', e));

    return NextResponse.json(
      {
        success: true,
        review: newReview,
        normalizedSubject,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[API /reviews] Unexpected error:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred while processing your review.' },
      { status: 500 }
    );
  }
}
