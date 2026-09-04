'use client';
import { useState, useEffect, useRef } from 'react';
import type { Professor } from '@/lib/supabase';
import { normalizeSubject } from '@/lib/subjectMatcher';
import { checkBlocklists } from '@/lib/moderateText';
import { searchCourses, type Course } from '@/data/umtCourses';

const AVAILABLE_TAGS = [
  'Super Friendly', 'Fair Grader', 'Clear Explanations', 'Engaging Lectures',
  'Accessible Outside Class', 'Heavy Assignments', 'Strict Attendance',
  'Test Heavy', 'Kind', 'Tough Grader', 'Organized', 'Fast Paced',
];

type RateModalProps = {
  isOpen: boolean;
  onClose: () => void;
  professor: Professor | null;
  isLoggedIn: boolean;
  userEmail?: string;
  userId?: string;
  onRequireAuth: () => void;
  onSuccess?: (addedSubject: string) => void;
};

export function RateModal({ isOpen, onClose, professor, isLoggedIn, userEmail, onRequireAuth, onSuccess }: RateModalProps) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [course, setCourse] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  // Searchable course combobox state
  const [isCourseOpen, setIsCourseOpen] = useState(false);
  const [courseSearch, setCourseSearch] = useState('');
  const comboboxRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Auto-dismiss floating error notification after 6 seconds
  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => {
      setError('');
    }, 6000);
    return () => clearTimeout(timer);
  }, [error]);

  // Handle click outside and Escape key for course combobox dropdown
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (comboboxRef.current && !comboboxRef.current.contains(e.target as Node)) {
        setIsCourseOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setIsCourseOpen(false);
      }
    }
    if (isCourseOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isCourseOpen]);

  if (!isOpen || !professor) return null;

  const reset = () => {
    setRating(0); setHoverRating(0); setSelectedTags([]);
    setCourse(''); setComment(''); setSubmitting(false);
    setSubmitted(false); setError('');
    setIsCourseOpen(false); setCourseSearch('');
  };

  const handleClose = () => { reset(); onClose(); };

  const toggleTag = (tag: string) => {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : prev.length < 4 ? [...prev, tag] : prev
    );
  };

  const suggestedSubject = course.trim() ? normalizeSubject(course) : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isLoggedIn) {
      onRequireAuth();
      return;
    }

    const normalizedEmail = (userEmail || '').toLowerCase().trim();
    const isAllowedDomain =
      normalizedEmail.endsWith('@umt.edu.pk') ||
      normalizedEmail.endsWith('@my.umt.edu.pk');

    if (!isAllowedDomain) {
      setError('Only official UMT email addresses (@umt.edu.pk or @my.umt.edu.pk) can submit reviews.');
      return;
    }

    if (rating === 0) { setError('Please select a star rating.'); return; }
    if (!course.trim()) { setError('Please enter the course name.'); return; }

    setSubmitting(true);
    setError('');

    // Instant synchronous local check (0ms network delay)
    if (course.trim()) {
      const courseCheck = checkBlocklists(course.trim());
      if (courseCheck.flag) {
        setError(courseCheck.reason ? `Course Name: ${courseCheck.reason}` : 'Course name contains inappropriate language.');
        setSubmitting(false);
        return;
      }
    }

    if (comment.trim()) {
      const commentCheck = checkBlocklists(comment.trim());
      if (commentCheck.flag) {
        setError(commentCheck.reason || 'Your review contains inappropriate or toxic language. Please revise it to keep the community respectful.');
        setSubmitting(false);
        return;
      }
    }

    const normalizedSubject = normalizeSubject(course);

    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          professorId: professor.id,
          rating,
          courseCode: course.trim(),
          courseId: course.trim(),
          tags: selectedTags,
          comment: comment.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Failed to submit review. Please try again.');
        setSubmitting(false);
        return;
      }

      setSubmitted(true);
      setSubmitting(false);
      onSuccess?.(data.normalizedSubject || normalizedSubject);
    } catch (err: unknown) {
      console.error('[RateModal] Submission error:', err);
      setError('A network error occurred while submitting your review. Please try again.');
      setSubmitting(false);
    }
  };

  const displayRating = hoverRating || rating;
  const ratingLabels = ['', 'Terrible 😞', 'Poor 😕', 'Okay 😐', 'Good 👍', 'Excellent 🌟'];

  // Filter official UMT courses dynamically — searches both name and all aliases
  const filteredCourses: Course[] = searchCourses(courseSearch);

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && handleClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="rate-modal-title"
    >
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm"></div>

      {/* Floating Error Toast Notification - Symmetrical & Centered */}
      {error && (
        <div
          role="alert"
          className="fixed top-6 left-1/2 -translate-x-1/2 z-[300] max-w-lg w-[calc(100%-2.5rem)] bg-[#1a0c0f]/95 border border-red-500/50 text-white p-4 rounded-2xl shadow-[0_12px_40px_-8px_rgba(239,68,68,0.45)] backdrop-blur-xl flex items-start gap-3.5 animate-floating-toast pointer-events-auto"
        >
          {/* Warning Icon Badge */}
          <div className="w-9 h-9 rounded-xl bg-red-500/15 text-red-400 shrink-0 border border-red-500/30 flex items-center justify-center mt-0.5">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>

          {/* Symmetrical Content Area */}
          <div className="flex-1 min-w-0 pr-1">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm text-red-100">Review Blocked</span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/30">
                Moderation Filter
              </span>
            </div>
            <p className="text-xs text-red-200/90 mt-1 leading-relaxed break-words font-normal">
              {error}
            </p>
          </div>

          {/* Close / Dismiss Button */}
          <button
            type="button"
            onClick={() => setError('')}
            className="w-7 h-7 rounded-lg text-red-300 hover:text-white hover:bg-white/10 transition-colors flex items-center justify-center shrink-0 -mr-1"
            aria-label="Dismiss error notification"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      <div className="relative bg-[#151f2d] border border-[var(--color-border)] rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl">
        
        {/* Header */}
        <div className="sticky top-0 bg-[#151f2d]/95 backdrop-blur-sm border-b border-[var(--color-border)] px-6 py-4 flex items-start justify-between z-10">
          <div>
            <h2 id="rate-modal-title" className="text-xl font-bold text-white">Rate Professor</h2>
            <p className="text-sm text-[var(--color-primary)] mt-0.5">{professor.name}</p>
            <p className="text-xs text-[var(--color-muted)]">{professor.department} · {professor.campus}</p>
          </div>
          <button onClick={handleClose} className="text-[var(--color-muted)] hover:text-white transition-colors p-1 rounded-lg hover:bg-white/5 ml-4 mt-1">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6">
          {/* Success State */}
          {submitted ? (
            <div className="py-8 text-center">
              <div className="w-20 h-20 bg-emerald-900/30 rounded-full flex items-center justify-center mx-auto mb-6 border-4 border-emerald-600/30">
                <svg className="h-10 w-10 text-[var(--color-primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-white mb-2">Review Submitted!</h3>
              <p className="text-[var(--color-muted)] text-sm mb-2 max-w-md mx-auto">
                Thank you for contributing! Your review and course subject have been saved.
              </p>
              {suggestedSubject && (
                <div className="inline-block bg-emerald-950/40 border border-emerald-800/40 text-emerald-400 text-xs px-3 py-1.5 rounded-full mb-6">
                  Course added: <strong className="text-white">{suggestedSubject}</strong>
                </div>
              )}
              <div>
                <button
                  onClick={handleClose}
                  className="bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-gray-900 font-bold px-8 py-3 rounded-xl transition-all glow-primary"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Star Rating */}
              <div>
                <label className="block text-sm font-semibold text-white mb-2">
                  Overall Rating <span className="text-red-400">*</span>
                </label>
                <div className="flex items-center gap-3">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        className="p-1 hover:scale-110 transition-transform focus:outline-none"
                      >
                        <svg
                          className={`w-8 h-8 ${
                            displayRating >= star
                              ? 'text-yellow-400 fill-yellow-400'
                              : 'text-gray-600 hover:text-gray-500'
                          } transition-colors`}
                          viewBox="0 0 20 20"
                        >
                          <path
                            fill={displayRating >= star ? 'var(--color-primary)' : 'none'}
                            stroke={displayRating >= star ? 'var(--color-primary)' : '#4B5563'}
                            strokeWidth={displayRating >= star ? 0 : 1}
                            d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"
                          />
                        </svg>
                      </button>
                    ))}
                  </div>
                  {displayRating > 0 && (
                    <span className="text-[var(--color-primary)] text-sm font-semibold">{ratingLabels[displayRating]}</span>
                  )}
                </div>
              </div>

              {/* Course Taught (Searchable Combobox Dropdown with Custom Entry Fallback) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label id="course-combobox-label" className="block text-sm font-semibold text-white">
                    Course / Subject Taught <span className="text-red-400">*</span>
                  </label>
                  {suggestedSubject && course.trim() && (
                    <span className="text-xs text-emerald-400 font-medium flex items-center gap-1 bg-emerald-950/40 border border-emerald-800/30 px-2 py-0.5 rounded-md">
                      <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Recognized as: <strong className="text-white ml-0.5">{suggestedSubject}</strong>
                    </span>
                  )}
                </div>

                <div className="relative" ref={comboboxRef}>
                  {/* Combobox Trigger Button */}
                  <button
                    type="button"
                    onClick={() => setIsCourseOpen(!isCourseOpen)}
                    aria-haspopup="listbox"
                    aria-expanded={isCourseOpen}
                    aria-labelledby="course-combobox-label"
                    className={`w-full bg-[var(--color-surface)] border ${
                      isCourseOpen
                        ? 'border-[var(--color-primary)] ring-1 ring-[var(--color-primary)]'
                        : 'border-[var(--color-border)] hover:border-gray-500'
                    } rounded-xl px-4 py-2.5 flex items-center justify-between text-left transition-all`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 pr-2">
                      <svg className="w-4 h-4 text-[var(--color-muted)] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                      </svg>
                      {course ? (
                        <span className="text-white font-medium text-sm truncate">{course}</span>
                      ) : (
                        <span className="text-gray-400 text-sm">Select or search course...</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {course && (
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            setCourse('');
                            setCourseSearch('');
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.stopPropagation();
                              setCourse('');
                              setCourseSearch('');
                            }
                          }}
                          className="p-1 text-gray-400 hover:text-white rounded hover:bg-white/10 transition-colors cursor-pointer"
                          aria-label="Clear selected course"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </span>
                      )}
                      <svg
                        className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${
                          isCourseOpen ? 'rotate-180 text-[var(--color-primary)]' : ''
                        }`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </button>

                  {/* Dropdown Menu */}
                  {isCourseOpen && (
                    <div
                      role="listbox"
                      className="absolute left-0 right-0 top-full mt-2 z-50 bg-[#162232] border border-[var(--color-border)] rounded-xl shadow-2xl overflow-hidden backdrop-blur-xl animate-in fade-in slide-in-from-top-2 duration-150"
                    >
                      {/* Sticky Search Header */}
                      <div className="sticky top-0 bg-[#162232]/98 border-b border-[var(--color-border)] p-2.5 flex items-center gap-2 backdrop-blur-md z-10">
                        <svg className="w-4 h-4 text-gray-400 shrink-0 ml-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input
                          ref={searchInputRef}
                          type="text"
                          value={courseSearch}
                          onChange={(e) => setCourseSearch(e.target.value)}
                          placeholder="Search official UMT catalog (e.g. Database, Calculus)..."
                          className="w-full bg-transparent text-sm text-white placeholder-gray-500 focus:outline-none py-0.5"
                        />
                        {courseSearch && (
                          <button
                            type="button"
                            onClick={() => setCourseSearch('')}
                            className="p-1 text-gray-400 hover:text-white rounded transition-colors"
                            aria-label="Clear search"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        )}
                      </div>

                      {/* Matching Courses Container */}
                      <div className="max-h-60 overflow-y-auto divide-y divide-white/5">
                        {filteredCourses.length > 0 ? (
                          filteredCourses.map((c) => {
                            const isSelected = c.name.toLowerCase() === course.toLowerCase();
                            // Find first matching alias (if search matched via alias, not name)
                            const q = courseSearch.trim().toLowerCase();
                            const matchedAlias = q && !c.name.toLowerCase().includes(q)
                              ? c.aliases.find(a => a.toLowerCase().includes(q))
                              : null;
                            return (
                              <button
                                key={c.name}
                                type="button"
                                onClick={() => {
                                  setCourse(c.name);
                                  setIsCourseOpen(false);
                                  setCourseSearch('');
                                }}
                                className={`w-full text-left px-4 py-2.5 text-sm flex items-start justify-between gap-2 transition-colors ${
                                  isSelected
                                    ? 'bg-emerald-500/15 text-emerald-300 font-medium'
                                    : 'text-gray-200 hover:bg-white/5 hover:text-white'
                                }`}
                              >
                                <div className="flex flex-col min-w-0">
                                  <span className="truncate">{c.name}</span>
                                  {matchedAlias && (
                                    <span className="text-[10px] text-emerald-400/70 font-normal mt-0.5 tracking-wide">
                                      via alias: <strong className="text-emerald-400">{matchedAlias}</strong>
                                    </span>
                                  )}
                                </div>
                                {isSelected && (
                                  <svg className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                  </svg>
                                )}
                              </button>
                            );
                          })
                        ) : (
                          <div className="px-4 py-4 text-center text-xs text-gray-400">
                            No official courses matching &quot;{courseSearch}&quot;
                          </div>
                        )}
                      </div>

                      {/* Custom Tag Fallback Option */}
                      {courseSearch.trim() && (
                        <button
                          type="button"
                          onClick={() => {
                            setCourse(courseSearch.trim());
                            setIsCourseOpen(false);
                            setCourseSearch('');
                          }}
                          className="w-full text-left px-4 py-3 bg-[#111a26] hover:bg-emerald-950/40 border-t border-[var(--color-border)] text-xs text-[var(--color-primary)] font-medium flex items-center gap-2 transition-colors"
                        >
                          <svg className="w-4 h-4 text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                          </svg>
                          <span className="truncate">
                            Use custom tag: <strong className="text-white underline">&quot;{courseSearch.trim()}&quot;</strong>
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <p className="text-xs text-[var(--color-muted)] mt-1.5">
                  Select an official course from the UMT catalog or type to use a custom subject tag.
                </p>
              </div>

              {/* Trait Tags */}
              <div>
                <label className="block text-sm font-semibold text-white mb-2">
                  Traits <span className="text-[var(--color-muted)] font-normal text-xs">(select up to 4)</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {AVAILABLE_TAGS.map(tag => {
                    const isSelected = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
                          isSelected
                            ? 'bg-emerald-900/40 border-emerald-500/50 text-[var(--color-primary)] font-semibold'
                            : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-muted)] hover:text-white hover:border-gray-600'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Review Comment */}
              <div>
                <label htmlFor="review-comment" className="block text-sm font-semibold text-white mb-2">
                  Written Review <span className="text-[var(--color-muted)] font-normal text-xs">(optional)</span>
                </label>
                <textarea
                  id="review-comment"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={4}
                  placeholder="Share your experience with this professor. How is the grading, attendance policy, exams, and teaching style?"
                  className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] text-sm rounded-xl p-3.5 focus:outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)] text-white placeholder-gray-500 resize-none"
                />
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--color-border)]">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-5 py-2.5 rounded-xl border border-[var(--color-border)] text-sm text-[var(--color-muted)] hover:text-white hover:bg-white/5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-gray-900 font-bold px-6 py-2.5 rounded-xl transition-all text-sm glow-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {submitting ? (
                    <>
                      <svg className="animate-spin h-4 w-4 text-gray-900" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Submitting...
                    </>
                  ) : (
                    'Submit Review'
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
