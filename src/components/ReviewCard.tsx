'use client';

import { StarDisplay } from '@/components/ProfessorCard';
import type { Review } from '@/lib/supabase';

export function ReviewCard({ review }: { review: Review }) {
  const date = new Date(review.created_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-5 fade-in">
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="bg-gray-800 border border-gray-700 text-white font-bold px-3 py-1 rounded-lg text-sm">
            {review.subject || review.course_code}
          </span>
          <StarDisplay rating={review.rating} />
          <span className="text-sm font-semibold text-[var(--color-primary)]">
            {review.rating} / 5
          </span>
        </div>
        <span className="text-xs text-[var(--color-muted)] shrink-0">{date}</span>
      </div>

      <div className="flex items-center gap-1.5 mb-3">
        <svg className="h-3.5 w-3.5 text-[var(--color-primary)]" viewBox="0 0 20 20" fill="currentColor">
          <path
            fillRule="evenodd"
            d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
            clipRule="evenodd"
          />
        </svg>
        <span className="text-xs text-emerald-400 font-medium">Verified UMT Student</span>
      </div>

      {review.tags && review.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {review.tags.map(tag => (
            <span
              key={tag}
              className="bg-gray-800 text-gray-300 border border-gray-700 px-2 py-0.5 rounded-full text-xs"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {review.comment && (
        <p className="text-gray-300 text-sm leading-relaxed">{review.comment}</p>
      )}
    </div>
  );
}
