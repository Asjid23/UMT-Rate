'use client';

import { useState, useEffect, useCallback, use } from 'react';
import { supabase } from '@/lib/supabase';
import { StarDisplay } from '@/components/ProfessorCard';
import { ReviewCard } from '@/components/ReviewCard';
import { RateModal } from '@/components/RateModal';
import { AuthModal } from '@/components/AuthModal';
import { Navbar } from '@/components/Navbar';
import Link from 'next/link';
import type { Professor, Review } from '@/lib/supabase';
import type { Session } from '@supabase/supabase-js';

export default function ProfessorProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const professorId = resolvedParams.id;

  const [professor, setProfessor] = useState<Professor | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortOrder, setSortOrder] = useState<'recent' | 'highest'>('recent');
  const [rateModalOpen, setRateModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [userId, setUserId] = useState('');
  const [imageError, setImageError] = useState(false);

  const refreshData = useCallback(async () => {
    if (!professorId) return;
    const [{ data: prof }, { data: revs }] = await Promise.all([
      supabase.from('professors').select('*').eq('id', professorId).single(),
      supabase
        .from('reviews')
        .select('id, professor_id, course_code, subject, rating, tags, comment, created_at')
        .eq('professor_id', professorId),
    ]);
    const activeCourseSet = new Set<string>();
    (revs || []).forEach((r: Review) => {
      const course = (r.subject || r.course_code || '').trim();
      if (course) activeCourseSet.add(course);
    });
    const dynamicSubjects = Array.from(activeCourseSet).join(', ');

    const avgRating = revs && revs.length > 0
      ? Math.round((revs.reduce((s: number, r: Review) => s + r.rating, 0) / revs.length) * 10) / 10
      : 0;
    
    if (prof) {
      setProfessor({
        ...prof,
        subjects: dynamicSubjects || undefined,
        avg_rating: avgRating,
        review_count: revs?.length || 0,
      });
    }
    setReviews(revs || []);
  }, [professorId]);

  useEffect(() => {
    let active = true;

    async function fetchData() {
      if (!professorId) return;
      const [{ data: prof }, { data: revs }] = await Promise.all([
        supabase.from('professors').select('*').eq('id', professorId).single(),
        supabase
          .from('reviews')
          .select('id, professor_id, course_code, subject, rating, tags, comment, created_at')
          .eq('professor_id', professorId),
      ]);

      if (!active) return;

      const activeCourseSet = new Set<string>();
      (revs || []).forEach((r: Review) => {
        const course = (r.subject || r.course_code || '').trim();
        if (course) activeCourseSet.add(course);
      });
      const dynamicSubjects = Array.from(activeCourseSet).join(', ');

      const avgRating = revs && revs.length > 0
        ? Math.round((revs.reduce((s: number, r: Review) => s + r.rating, 0) / revs.length) * 10) / 10
        : 0;
      
      if (prof) {
        setProfessor({
          ...prof,
          subjects: dynamicSubjects || undefined,
          avg_rating: avgRating,
          review_count: revs?.length || 0,
        });
      }
      setReviews(revs || []);
      setLoading(false);
    }

    fetchData();

    return () => {
      active = false;
    };
  }, [professorId]);

  useEffect(() => {
    // Check existing session
    supabase.auth.getSession().then(({ data: { session } }: { data: { session: Session | null } }) => {
      if (session?.user) {
        setIsLoggedIn(true);
        setUserEmail(session.user.email ?? '');
        setUserId(session.user.id);
      }
    });

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event: string, session: Session | null) => {
      if (session?.user) {
        setIsLoggedIn(true);
        setUserEmail(session.user.email ?? '');
        setUserId(session.user.id);
      } else {
        setIsLoggedIn(false);
        setUserEmail('');
        setUserId('');
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const sortedReviews = [...reviews].sort((a, b) =>
    sortOrder === 'highest' ? b.rating - a.rating : new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  // Aggregate tags from all reviews
  const tagCounts = reviews.reduce((acc: Record<string, number>, r) => {
    (r.tags || []).forEach(tag => { acc[tag] = (acc[tag] || 0) + 1; });
    return acc;
  }, {});
  const topTags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]).slice(0, 8);

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--color-background)] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <svg className="animate-spin h-10 w-10 text-[var(--color-primary)]" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
          </svg>
          <span className="text-[var(--color-muted)]">Loading professor profile...</span>
        </div>
      </div>
    );
  }

  if (!professor) {
    return (
      <div className="min-h-screen bg-[var(--color-background)] flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-2">Professor not found</h1>
          <Link href="/" className="text-[var(--color-primary)] hover:underline">← Back to browse</Link>
        </div>
      </div>
    );
  }

  let cleanName = professor.name.trim();
  const prefixes = ['Dr.', 'Dr', 'Prof.', 'Prof', 'Adv.', 'Adv', 'Ar.', 'Ar', 'Engr.', 'Engr', 'Mr.', 'Mrs.', 'Ms.'];
  const matchedPrefix = prefixes.find(p => cleanName.toLowerCase().startsWith(p.toLowerCase() + ' '));
  if (matchedPrefix) {
    cleanName = cleanName.substring(matchedPrefix.length + 1).trim();
  }
  const uiAvatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(cleanName)}&background=10B981&color=fff&bold=true&length=2`;

  const avgRating = professor.avg_rating || 0;
  const ratingColor = avgRating >= 4 ? 'text-emerald-400' : avgRating >= 2.5 ? 'text-yellow-400' : 'text-red-400';

  const handleRateClick = () => {
    if (!isLoggedIn) setAuthModalOpen(true);
    else setRateModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[var(--color-background)]">
      <Navbar
        onSearch={() => {}} onCampusChange={() => {}} onSchoolChange={() => {}}
        isLoggedIn={isLoggedIn} userEmail={userEmail}
        onSignIn={() => setAuthModalOpen(true)}
        onSignOut={async () => {
          await supabase.auth.signOut();
          setIsLoggedIn(false);
          setUserEmail('');
          setUserId('');
        }}
      />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <Link href="/" className="inline-flex items-center text-[var(--color-primary)] hover:text-emerald-300 mb-6 transition-colors text-sm">
          <svg className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Back to all professors
        </Link>

        {/* Profile Hero */}
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl overflow-hidden mb-6">
          <div className="h-2 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-500"></div>
          <div className="p-6 sm:p-8 flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <div className="w-28 h-28 rounded-2xl overflow-hidden border-4 border-gray-700 bg-[#10B981] shrink-0">
              {(professor.photo_url && !imageError) ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img 
                  src={professor.photo_url} 
                  alt={professor.name} 
                  onError={() => setImageError(true)}
                  className="w-full h-full object-cover" 
                />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img 
                  src={uiAvatarUrl} 
                  alt={cleanName} 
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            
            <div className="flex-1 text-center sm:text-left">
              <h1 className="text-3xl sm:text-4xl font-black text-white mb-1">{professor.name}</h1>
              <p className="text-[var(--color-muted)] mb-3">{professor.department} · {professor.school.match(/\(([^)]+)\)/)?.[1] || ''}</p>
              
              {professor.subjects && (
                <p className="text-emerald-400 font-medium text-sm mb-4">
                  Teaches: {professor.subjects}
                </p>
              )}
              
              <div className="flex flex-wrap justify-center sm:justify-start gap-2 mb-5">
                <span className={`text-xs font-semibold px-3 py-1.5 rounded-full border ${
                  professor.campus === 'Main Campus (Lahore)'
                    ? 'bg-emerald-900/30 text-emerald-400 border-emerald-800/40'
                    : 'bg-blue-900/30 text-blue-400 border-blue-800/40'
                }`}>{professor.campus}</span>
              </div>

              <div className="flex items-center justify-center sm:justify-start gap-4 mb-5">
                <span className={`text-5xl font-black ${ratingColor}`}>{avgRating > 0 ? avgRating.toFixed(1) : 'N/A'}</span>
                <div>
                  <StarDisplay rating={avgRating} size="md" />
                  <p className="text-[var(--color-muted)] text-sm mt-1">{professor.review_count} student {professor.review_count === 1 ? 'review' : 'reviews'}</p>
                </div>
              </div>

              <button
                onClick={handleRateClick}
                className="bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-gray-900 font-bold py-3 px-8 rounded-xl transition-all glow-primary hover:glow-primary-lg"
              >
                Rate this Professor
              </button>
            </div>
          </div>
        </div>

        {/* Trait Tags Cloud */}
        {topTags.length > 0 && (
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-6 mb-6">
            <h2 className="text-lg font-bold text-white mb-4">Student Trait Consensus</h2>
            <div className="flex flex-wrap gap-2">
              {topTags.map(([tag, count]) => (
                <div key={tag} className="flex items-center gap-2 bg-gray-800 border border-gray-700 rounded-full px-4 py-2">
                  <span className="text-sm text-gray-200">{tag}</span>
                  <span className="text-xs font-black bg-emerald-900/50 text-[var(--color-primary)] border border-emerald-800/40 px-2 py-0.5 rounded-full">{count}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Reviews Feed */}
        <div>
          <div className="flex items-center justify-between mb-4 pb-4 border-b border-[var(--color-border)]">
            <h2 className="text-xl font-bold text-white">
              Student Reviews <span className="text-[var(--color-muted)] font-normal text-base">({reviews.length})</span>
            </h2>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'recent' | 'highest')}
              className="bg-[var(--color-surface)] border border-[var(--color-border)] text-sm text-white rounded-lg px-3 py-2 focus:outline-none focus:border-[var(--color-primary)]"
            >
              <option value="recent">Most Recent</option>
              <option value="highest">Highest Rated</option>
            </select>
          </div>

          {sortedReviews.length > 0 ? (
            <div className="space-y-4">
              {sortedReviews.map(r => <ReviewCard key={r.id} review={r} />)}
            </div>
          ) : (
            <div className="text-center py-16 bg-[var(--color-surface)] rounded-2xl border border-dashed border-[var(--color-border)]">
              <div className="w-14 h-14 bg-gray-800 rounded-xl flex items-center justify-center mx-auto mb-3">
                <svg className="h-7 w-7 text-[var(--color-muted)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
                </svg>
              </div>
              <p className="text-white font-medium mb-1">No reviews yet</p>
              <p className="text-[var(--color-muted)] text-sm">Be the first UMT student to review this professor!</p>
              <button onClick={handleRateClick} className="mt-4 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-gray-900 font-bold py-2.5 px-6 rounded-xl transition-colors text-sm">
                Write a Review
              </button>
            </div>
          )}
        </div>
      </main>

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} onSuccess={(email) => { setIsLoggedIn(true); setUserEmail(email); setAuthModalOpen(false); setRateModalOpen(true); }} />
      <RateModal
        isOpen={rateModalOpen}
        onClose={() => setRateModalOpen(false)}
        professor={professor}
        isLoggedIn={isLoggedIn}
        userEmail={userEmail}
        userId={userId}
        onRequireAuth={() => { setRateModalOpen(false); setAuthModalOpen(true); }}
        onSuccess={() => {
          refreshData();
        }}
      />
    </div>
  );
}
