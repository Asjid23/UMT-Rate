'use client';

import { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { ProfessorCard } from '@/components/ProfessorCard';
import { AuthModal } from '@/components/AuthModal';
import { RateModal } from '@/components/RateModal';
import { supabase } from '@/lib/supabase';
import type { Professor } from '@/lib/supabase';
import type { Session } from '@supabase/supabase-js';
import { normalizeSubject } from '@/lib/subjectMatcher';

const ITEMS_PER_PAGE = 12;

function SkeletonCard() {
  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-5 h-64">
      <div className="flex gap-4 mb-4">
        <div className="skeleton w-16 h-16 rounded-xl"></div>
        <div className="flex-1 space-y-2">
          <div className="skeleton h-4 w-3/4 rounded"></div>
          <div className="skeleton h-3 w-1/2 rounded"></div>
          <div className="flex gap-1.5 mt-2">
            <div className="skeleton h-4 w-12 rounded-full"></div>
            <div className="skeleton h-4 w-16 rounded-full"></div>
          </div>
        </div>
      </div>
      <div className="skeleton h-px w-full mb-4"></div>
      <div className="flex items-center justify-between mb-5">
        <div className="skeleton h-5 w-36 rounded"></div>
        <div className="skeleton h-3 w-16 rounded"></div>
      </div>
      <div className="flex gap-2">
        <div className="skeleton h-9 flex-1 rounded-xl"></div>
        <div className="skeleton h-9 flex-1 rounded-xl"></div>
      </div>
    </div>
  );
}

// Subjects hidden from the filter dropdown (still stored on professors/reviews)
const HIDDEN_SUBJECTS = new Set(['Civics', 'Professional Practices']);

function HomePageInner() {
  const [professors, setProfessors] = useState<Professor[]>([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [campusFilter, setCampusFilter] = useState('');
  const [schoolFilter, setSchoolFilter] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [userId, setUserId] = useState('');

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [rateModalOpen, setRateModalOpen] = useState(false);
  const [selectedProfessor, setSelectedProfessor] = useState<Professor | null>(null);

  // Read ?error=domain_restricted or ?error=oauth_failed from URL
  const searchParams = useSearchParams();
  const [errorDismissed, setErrorDismissed] = useState(false);
  const errorParam = searchParams.get('error');
  const domainError = !errorDismissed && (errorParam === 'domain_restricted' || errorParam === 'unauthorized_domain');
  const oauthError = !errorDismissed && errorParam === 'oauth_failed';
  const oauthErrorMsg = !errorDismissed && oauthError ? (searchParams.get('error_description') || searchParams.get('desc') || '') : '';

  // Subscribe to real Supabase auth session
  useEffect(() => {
    // Check existing session on mount
    supabase.auth.getSession().then(({ data: { session } }: { data: { session: Session | null } }) => {
      if (session?.user) {
        setIsLoggedIn(true);
        setUserEmail(session.user.email ?? '');
        setUserId(session.user.id);
      }
    });

    // Listen for sign-in / sign-out events
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event: string, session: Session | null) => {
      if (session?.user) {
        setIsLoggedIn(true);
        setUserEmail(session.user.email ?? '');
        setUserId(session.user.id);
        // If user just signed in and was waiting to rate, open the rate modal
        if (selectedProfessor) setRateModalOpen(true);
      } else {
        setIsLoggedIn(false);
        setUserEmail('');
        setUserId('');
      }
    });

    return () => subscription.unsubscribe();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch professors from Supabase
  useEffect(() => {
    async function loadProfessors() {
      setLoading(true);
      setDbError('');
      
      const { data, error } = await supabase
        .from('professors')
        .select('*')
        .order('name');

      if (error) {
        setDbError(error.message);
        setLoading(false);
        return;
      }

      // Fetch published reviews to dynamically derive average ratings AND active course tags
      const { data: reviewData } = await supabase
        .from('reviews')
        .select('professor_id, rating, course_code, subject');

      const ratingMap: Record<string, { sum: number; count: number }> = {};
      const courseMap: Record<string, Set<string>> = {};

      (reviewData || []).forEach((r: { professor_id: string; rating: number; course_code?: string; subject?: string }) => {
        if (!ratingMap[r.professor_id]) ratingMap[r.professor_id] = { sum: 0, count: 0 };
        ratingMap[r.professor_id].sum += r.rating;
        ratingMap[r.professor_id].count += 1;

        const courseName = (r.subject || r.course_code || '').trim();
        if (courseName) {
          if (!courseMap[r.professor_id]) courseMap[r.professor_id] = new Set();
          courseMap[r.professor_id].add(courseName);
        }
      });

      const enriched: Professor[] = (data || []).map((p: Professor) => {
        const dynamicCourses = courseMap[p.id] ? Array.from(courseMap[p.id]).join(', ') : '';
        return {
          ...p,
          subjects: dynamicCourses || undefined,
          avg_rating: ratingMap[p.id] ? Math.round((ratingMap[p.id].sum / ratingMap[p.id].count) * 10) / 10 : 0,
          review_count: ratingMap[p.id]?.count || 0,
        };
      });

      setProfessors(enriched);
      setLoading(false);
    }

    loadProfessors();
  }, []);

  // Extract unique subjects (excluding hidden ones)
  const uniqueSubjects = useMemo(() => {
    const subs = new Set<string>();
    professors.forEach(p => {
      if (p.subjects) {
        p.subjects.split(',').forEach(s => {
          const trimmed = s.trim();
          if (trimmed && !HIDDEN_SUBJECTS.has(trimmed)) subs.add(trimmed);
        });
      }
    });
    return Array.from(subs).sort();
  }, [professors]);

  // Client-side filtering
  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    // Pre-normalize the search query and the selected subject filter
    const normalizedQ = q ? normalizeSubject(q).toLowerCase() : '';
    const normalizedFilter = subjectFilter ? normalizeSubject(subjectFilter).toLowerCase() : '';

    return professors.filter(p => {
      const pSubjects = p.subjects ? p.subjects.toLowerCase() : '';
      
      const matchesSearch = !q || 
        p.name.toLowerCase().includes(q) || 
        p.department.toLowerCase().includes(q) || 
        p.school.toLowerCase().includes(q) ||
        pSubjects.includes(q) ||
        pSubjects.includes(normalizedQ);
        
      const matchesCampus = !campusFilter || p.campus === campusFilter;
      const matchesSchool = !schoolFilter || p.school === schoolFilter;
      
      const matchesSubject = !subjectFilter || pSubjects.includes(subjectFilter.toLowerCase()) || pSubjects.includes(normalizedFilter);

      return matchesSearch && matchesCampus && matchesSchool && matchesSubject;
    });
  }, [professors, searchQuery, campusFilter, schoolFilter, subjectFilter]);

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const paginated = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const handleSearch = (q: string) => { setSearchQuery(q); setCurrentPage(1); };
  const handleCampus = (c: string) => { setCampusFilter(c); setCurrentPage(1); };
  const handleSchool = (s: string) => { setSchoolFilter(s); setCurrentPage(1); };
  const handleSubject = (sub: string) => { setSubjectFilter(sub); setCurrentPage(1); };

  const handleRateClick = (prof: Professor) => {
    setSelectedProfessor(prof);
    if (!isLoggedIn) {
      setAuthModalOpen(true);
    } else {
      setRateModalOpen(true);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setIsLoggedIn(false);
    setUserEmail('');
    setUserId('');
  };

  return (
    <div className="min-h-screen bg-[var(--color-background)]">
      <Navbar
        onSearch={handleSearch}
        searchValue={searchQuery}
        onCampusChange={handleCampus}
        onSchoolChange={handleSchool}
        onSubjectChange={handleSubject}
        uniqueSubjects={uniqueSubjects}
        isLoggedIn={isLoggedIn}
        userEmail={userEmail}
        onSignIn={() => setAuthModalOpen(true)}
        onSignOut={handleSignOut}
      />

      <main>
        {/* Hero Banner */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#0d1520] to-[var(--color-background)] py-16 px-4">
          {/* Background grid */}
          <div className="absolute inset-0 opacity-5" style={{backgroundImage: 'linear-gradient(#10b981 1px, transparent 1px), linear-gradient(to right, #10b981 1px, transparent 1px)', backgroundSize: '50px 50px'}}></div>
          {/* Glow */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[200px] bg-emerald-500/10 rounded-full blur-3xl"></div>
          
          <div className="relative max-w-7xl mx-auto text-center">
            <h1 className="text-4xl md:text-6xl font-black text-white mb-4 tracking-tight leading-tight">
              Rate Your UMT<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-400">Professors Anonymously</span>
            </h1>
            <p className="text-[var(--color-muted)] text-lg mb-8 max-w-2xl mx-auto">
              An honest platform for UMT students to read and share professor reviews. Help fellow students choose wisely.
            </p>
            <div className="flex items-center justify-center gap-6 text-sm text-[var(--color-muted)]">
              <div className="flex items-center gap-2">
                <svg className="h-4 w-4 text-[var(--color-primary)]" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z"/>
                </svg>
                <span><strong className="text-white">{professors.length}+</strong> Professors</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="h-4 w-4 text-[var(--color-primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21l-7-7-7 7V5a2 2 0 012-2h10a2 2 0 012 2v16z"/>
                </svg>
                <span><strong className="text-white">100%</strong> Anonymous Reviews</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="h-4 w-4 text-[var(--color-primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
                </svg>
                <span>UMT Students <strong className="text-white">Only</strong></span>
              </div>
            </div>
          </div>
        </section>

        {/* Professor Grid Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
          
          {/* Main Content Search Bar */}
          <div className="max-w-xl mx-auto px-4 mb-6">
            <div className="relative flex items-center w-full">
              <div className="absolute inset-y-0 left-3.5 sm:left-4 flex items-center pointer-events-none text-[var(--color-muted)]">
                <svg className="h-4 w-4 sm:h-5 sm:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                type="text"
                id="main-search-input"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Search professors by name, department, or course..."
                className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] text-sm sm:text-base text-white rounded-2xl pl-10 sm:pl-12 pr-10 py-3 sm:py-3.5 shadow-lg shadow-black/20 focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20 transition-all placeholder-[var(--color-muted)]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => handleSearch('')}
                  className="absolute inset-y-0 right-3 sm:right-3.5 flex items-center text-[var(--color-muted)] hover:text-white transition-colors"
                  aria-label="Clear search"
                >
                  <svg className="h-4 w-4 sm:h-5 sm:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>

            {/* Clear filters shortcut if any filter active */}
            {(searchQuery || campusFilter || schoolFilter || subjectFilter) && (
              <div className="flex items-center justify-center mt-3">
                <button
                  type="button"
                  onClick={() => { setSearchQuery(''); setCampusFilter(''); setSchoolFilter(''); setSubjectFilter(''); }}
                  className="inline-flex items-center gap-1.5 text-xs text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] bg-[var(--color-surface)] border border-[var(--color-border)] px-3 py-1 rounded-full transition-colors hover:border-[var(--color-primary)]/40"
                >
                  <span>Clear active filters</span>
                  <span className="font-bold">×</span>
                </button>
              </div>
            )}
          </div>

          {/* Database Error Help */}
          {dbError && !loading && (
            <div className="mb-8 bg-[var(--color-surface)] border border-amber-700/40 rounded-2xl p-6">
              <h3 className="text-amber-400 font-semibold mb-2 flex items-center gap-2">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
                Database Setup Required
              </h3>
              <p className="text-[var(--color-muted)] text-sm mb-4">The database tables haven&apos;t been created yet. Please:</p>
              <ol className="text-sm text-gray-300 space-y-2 list-decimal list-inside">
                <li>Open your <a href="https://supabase.com/dashboard" target="_blank" rel="noopener noreferrer" className="text-[var(--color-primary)] hover:underline">Supabase Dashboard</a> → SQL Editor</li>
                <li>Run the SQL schema below to create the tables</li>
                <li>Run <code className="bg-gray-800 px-2 py-0.5 rounded text-emerald-400">node scripts/setup-and-scrape.js</code> to seed professor data</li>
              </ol>
              <div className="mt-4 bg-gray-900/50 rounded-xl p-4 text-xs font-mono text-gray-300 overflow-x-auto">
                {`CREATE TABLE professors (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL, school TEXT NOT NULL,
  department TEXT NOT NULL, campus TEXT NOT NULL,
  photo_url TEXT, created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE reviews (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  professor_id UUID REFERENCES professors(id) ON DELETE CASCADE,
  user_id UUID NOT NULL, course_code TEXT NOT NULL,
  rating INTEGER CHECK (rating BETWEEN 1 AND 5) NOT NULL,
  tags TEXT[] DEFAULT '{}', comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE professors ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_read_professors" ON professors FOR SELECT USING (true);
CREATE POLICY "public_read_reviews" ON reviews FOR SELECT USING (true);
CREATE POLICY "authenticated_insert_reviews" ON reviews FOR INSERT WITH CHECK (true);`}
              </div>
            </div>
          )}

          {/* Grid */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : paginated.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {paginated.map(prof => (
                <ProfessorCard
                  key={prof.id}
                  professor={prof}
                  onRate={handleRateClick}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-24 bg-[var(--color-surface)] rounded-2xl border border-dashed border-[var(--color-border)]">
              <div className="w-16 h-16 bg-gray-800 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <svg className="h-8 w-8 text-[var(--color-muted)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
              </div>
              <h3 className="text-white font-semibold mb-1">No professors found</h3>
              <p className="text-[var(--color-muted)] text-sm">Try adjusting your search or filter criteria.</p>
            </div>
          )}

          {/* Pagination */}
          {!loading && totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-4 py-2 text-sm bg-[var(--color-surface)] border border-[var(--color-border)] text-white rounded-xl hover:bg-[var(--color-surface-hover)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                ← Previous
              </button>
              
              {Array.from({ length: Math.min(5, totalPages) }).map((_, i) => {
                const page = Math.max(1, Math.min(currentPage - 2, totalPages - 4)) + i;
                if (page > totalPages) return null;
                return (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-10 h-10 rounded-xl text-sm font-medium transition-colors ${
                      currentPage === page
                        ? 'bg-[var(--color-primary)] text-gray-900 font-bold glow-primary'
                        : 'bg-[var(--color-surface)] border border-[var(--color-border)] text-white hover:bg-[var(--color-surface-hover)]'
                    }`}
                  >
                    {page}
                  </button>
                );
              })}
              
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-4 py-2 text-sm bg-[var(--color-surface)] border border-[var(--color-border)] text-white rounded-xl hover:bg-[var(--color-surface-hover)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Next →
              </button>
            </div>
          )}
        </section>
      </main>

      {/* Modals */}
      <AuthModal
        isOpen={authModalOpen || domainError || oauthError}
        onClose={() => {
          setAuthModalOpen(false);
          setErrorDismissed(true);
          if (typeof window !== 'undefined' && window.location.search) {
            window.history.replaceState({}, '', window.location.pathname);
          }
        }}
        domainError={domainError}
        oauthError={oauthError}
        oauthErrorMsg={oauthErrorMsg}
      />
      <RateModal
        isOpen={rateModalOpen}
        onClose={() => setRateModalOpen(false)}
        professor={selectedProfessor}
        isLoggedIn={isLoggedIn}
        userEmail={userEmail}
        userId={userId}
        onRequireAuth={() => { setRateModalOpen(false); setAuthModalOpen(true); }}
        onSuccess={(newSubject) => {
          if (selectedProfessor && newSubject) {
            setProfessors(prev => prev.map(p => {
              if (p.id === selectedProfessor.id) {
                const existing = p.subjects ? p.subjects.split(',').map(s => s.trim()) : [];
                if (!existing.some(s => s.toLowerCase() === newSubject.toLowerCase())) {
                  const updated = existing.length > 0 ? `${p.subjects}, ${newSubject}` : newSubject;
                  return { ...p, subjects: updated, review_count: (p.review_count || 0) + 1 };
                }
              }
              return p;
            }));
          }
        }}
      />
    </div>
  );
}

// Suspense wrapper required for useSearchParams() in Next.js App Router
export default function HomePage() {
  return (
    <Suspense fallback={null}>
      <HomePageInner />
    </Suspense>
  );
}

