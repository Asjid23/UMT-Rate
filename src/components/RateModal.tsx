'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Professor } from '@/lib/supabase';
import { normalizeSubject, getSuggestedCourses } from '@/lib/subjectMatcher';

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

export function RateModal({ isOpen, onClose, professor, isLoggedIn, userEmail, userId, onRequireAuth, onSuccess }: RateModalProps) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [course, setCourse] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !professor) return null;

  const reset = () => {
    setRating(0); setHoverRating(0); setSelectedTags([]);
    setCourse(''); setComment(''); setSubmitting(false);
    setSubmitted(false); setError('');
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

    const isUmtEmail = userEmail?.endsWith('@umt.edu.pk') || userEmail?.endsWith('@my.umt.edu.pk');
    if (!isUmtEmail) {
      setError('Only UMT email addresses (@umt.edu.pk or @my.umt.edu.pk) can submit reviews.');
      return;
    }

    if (rating === 0) { setError('Please select a star rating.'); return; }
    if (!course.trim()) { setError('Please enter the course name.'); return; }

    setSubmitting(true);
    setError('');

    const normalizedSubject = normalizeSubject(course);

    const { error: insertError } = await supabase.from('reviews').insert({
      professor_id: professor.id,
      user_id: userId || '00000000-0000-0000-0000-000000000000',
      course_code: normalizedSubject,
      subject: normalizedSubject,
      rating,
      tags: selectedTags,
      comment: comment.trim(),
    });

    if (insertError) {
      setError('Failed to submit review. Please try again: ' + insertError.message);
      setSubmitting(false);
    } else {
      // Complementary client-side update for immediate UI reflection
      try {
        const { data: profData } = await supabase.from('professors').select('subjects').eq('id', professor.id).single();
        if (profData) {
          const currentList = profData.subjects ? profData.subjects.split(',').map((s: string) => s.trim()) : [];
          if (!currentList.some((s: string) => s.toLowerCase() === normalizedSubject.toLowerCase())) {
            const updated = currentList.length > 0 ? `${profData.subjects}, ${normalizedSubject}` : normalizedSubject;
            await supabase.from('professors').update({ subjects: updated }).eq('id', professor.id);
          }
        }
      } catch {
        // Handled automatically by database trigger if RLS denies client UPDATE
      }

      setSubmitted(true);
      setSubmitting(false);
      onSuccess?.(normalizedSubject);
    }
  };

  const displayRating = hoverRating || rating;
  const ratingLabels = ['', 'Terrible 😞', 'Poor 😕', 'Okay 😐', 'Good 👍', 'Excellent 🌟'];

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && handleClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="rate-modal-title"
    >
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm"></div>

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
              {error && (
                <div className="bg-red-900/20 border border-red-800/40 rounded-xl p-3 text-red-400 text-sm flex items-center gap-2">
                  <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  {error}
                </div>
              )}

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

              {/* Course Taught (Clean single input with auto-formatting feedback) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor="course-input" className="block text-sm font-semibold text-white">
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
                <input
                  id="course-input"
                  type="text"
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  placeholder="e.g. Computer Science, CS, Data Structures, AI, Networks, OOP..."
                  className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] text-sm rounded-xl px-4 py-2.5 focus:outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)] text-white placeholder-gray-500 transition-all"
                />
                {course.trim().length >= 2 && getSuggestedCourses(course, 4).length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap mt-2">
                    <span className="text-xs text-[var(--color-muted)]">Suggestions:</span>
                    {getSuggestedCourses(course, 4).map(s => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setCourse(s)}
                        className="text-xs bg-emerald-950/30 hover:bg-emerald-900/50 border border-emerald-800/40 text-emerald-400 px-2.5 py-0.5 rounded-full transition-colors"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
                <p className="text-xs text-[var(--color-muted)] mt-1.5">
                  Enter abbreviations or full names (e.g. <span className="text-gray-300">CS</span>, <span className="text-gray-300">SE</span>, <span className="text-gray-300">OOP</span>, <span className="text-gray-300">DSA</span>, <span className="text-gray-300">Calculus</span>) — typos and acronyms are auto-accommodated.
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
