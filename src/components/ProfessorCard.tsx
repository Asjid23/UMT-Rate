'use client';
import { useState } from 'react';
import type { Professor } from '@/lib/supabase';

type ProfessorCardProps = {
  professor: Professor;
  onRate: (professor: Professor) => void;
};

function StarDisplay({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'md' }) {
  const h = size === 'sm' ? 'h-3.5 w-3.5' : 'h-5 w-5';
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = rating >= star;
        return (
          <svg key={star} className={`${h} text-[var(--color-primary)]`} viewBox="0 0 20 20">
            <path
              fill={filled ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth={filled ? 0 : 1.5}
              d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"
            />
          </svg>
        );
      })}
    </div>
  );
}

function RatingBadge({ rating }: { rating: number }) {
  const color = rating >= 4 ? 'text-emerald-400 bg-emerald-900/30 border-emerald-800/40'
    : rating >= 2.5 ? 'text-yellow-400 bg-yellow-900/20 border-yellow-800/30'
    : 'text-red-400 bg-red-900/20 border-red-800/30';
  return (
    <span className={`text-lg font-black px-2 py-0.5 rounded-lg border ${color}`}>
      {rating > 0 ? rating.toFixed(1) : 'N/A'}
    </span>
  );
}

function Avatar({ name, photoUrl }: { name: string; photoUrl?: string }) {
  let cleanName = name.trim();
  const prefixes = ['Dr.', 'Dr', 'Prof.', 'Prof', 'Adv.', 'Adv', 'Ar.', 'Ar', 'Engr.', 'Engr', 'Mr.', 'Mrs.', 'Ms.'];
  
  const matchedPrefix = prefixes.find(p => cleanName.toLowerCase().startsWith(p.toLowerCase() + ' '));
  if (matchedPrefix) {
    cleanName = cleanName.substring(matchedPrefix.length + 1).trim();
  }

  const uiAvatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(cleanName)}&background=10B981&color=fff&bold=true&length=2`;

  return (
    <img 
      src={photoUrl || uiAvatarUrl} 
      alt={name}
      onError={(e) => {
        e.currentTarget.src = uiAvatarUrl;
      }}
      className="w-24 h-24 rounded-full object-cover border-2 border-gray-700 mx-auto mb-3"
    />
  );
}

export function ProfessorCard({ professor, onRate }: ProfessorCardProps) {
  const { name, school, department, campus, avg_rating = 0, review_count = 0, photo_url, subjects } = professor;

  return (
    <div className="bg-[#111827] border border-gray-800 rounded-2xl p-6 flex flex-col items-center justify-between text-center relative card-hover fade-in h-full">
      
      {/* Top-Right Campus Tag */}
      <div className="absolute top-4 right-4 bg-gray-800 text-gray-300 text-xs px-2 py-1 rounded">
        {campus === 'Main Campus (Lahore)' ? 'LHR' : 'SKT'}
      </div>

      {/* Avatar */}
      <div className="mt-2 mb-4">
        <Avatar name={name} photoUrl={photo_url} />
      </div>
      
      {/* Name and Details */}
      <div className="w-full px-2 mb-4">
        <h3 className="text-lg font-semibold text-white tracking-wide truncate" title={name}>{name}</h3>
        
        <div className="flex flex-wrap justify-center gap-1 my-2 max-w-xs h-6 items-center">
          {subjects ? (
            subjects.split(',').slice(0, 3).map((subject, idx) => (
              <span key={idx} className="bg-emerald-500/20 text-emerald-400 text-xs px-2.5 py-0.5 rounded-full font-medium">
                {subject.trim()}
              </span>
            ))
          ) : (
            <span className="text-gray-500 text-xs italic">No subjects reviewed yet</span>
          )}
        </div>
      </div>

      {/* Ratings & Reviews */}
      <div className="flex flex-col items-center justify-center gap-1.5 mb-6">
        <div className="flex justify-center mb-1 text-amber-400">
          <StarDisplay rating={avg_rating} size="md" />
        </div>
        <div className="text-sm font-medium text-white flex items-center gap-1.5">
          <span className="text-gray-400">💬</span> {review_count} {review_count === 1 ? 'review' : 'reviews'}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex w-full gap-3 mt-auto">
        <a
          href={`/professor/${professor.id}`}
          className="flex-1 text-center bg-gray-800 hover:bg-gray-700 text-white py-2 rounded-full transition-colors text-sm font-medium border border-gray-700 hover:border-gray-600"
        >
          Profile
        </a>
        <button
          id={`rate-btn-${professor.id}`}
          onClick={() => onRate(professor)}
          className="flex-1 bg-blue-600 hover:bg-blue-500 text-white py-2 rounded-full transition-all text-sm font-medium"
        >
          Rate 
        </button>
      </div>
    </div>
  );
}

export { StarDisplay };
