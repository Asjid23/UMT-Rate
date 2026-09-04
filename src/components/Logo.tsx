import React from 'react';

export default function Logo({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 font-sans ${className}`}>
      {/* --- Minimalist Geometric Spark Mark --- */}
      <div className="relative w-8 h-8 flex items-center justify-center">
        {/* Supabase-style clean geometry. Loads instantly. */}
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          className="w-full h-full text-emerald-400"
        >
          {/* Main geometric body */}
          <path d="M12 .587l3.668 7.568 8.332 1.151-6.064 5.828 1.48 8.279L12 18.897l-7.416 3.936 1.48-8.279L0 9.306l8.332-1.151z" />
        </svg>
      </div>

      {/* --- Simple Typography --- */}
      <div className="flex items-baseline">
        <span className="text-2xl font-bold tracking-tight text-white">
          UMT
        </span>
        <span className="text-2xl font-light tracking-tight text-emerald-400 ml-0.5">
          Rate
        </span>
      </div>
    </div>
  );
}
