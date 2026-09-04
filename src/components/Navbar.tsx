'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import Link from 'next/link';

type NavbarProps = {
  onSearch: (query: string) => void;
  onCampusChange: (campus: string) => void;
  onSchoolChange: (school: string) => void;
  onSubjectChange?: (subject: string) => void;
  uniqueSubjects?: string[];
  isLoggedIn: boolean;
  userEmail?: string;
  onSignIn: () => void;
  onSignOut: () => void;
};

const UMT_SCHOOLS = [
  { value: '', label: 'All Schools' },
  { value: 'School of Systems and Technology (SST)', label: 'SST – Systems & Technology' },
  { value: 'Dr Hasan Murad School of Management (HSM)', label: 'HSM – Management' },
  { value: 'School of Engineering (SEN)', label: 'SEN – Engineering' },
  { value: 'School of Science (SSS)', label: 'SSS – Sciences' },
  { value: 'School of Social Sciences and Humanities (SSS&H)', label: 'SSS&H – Social Sciences' },
  { value: 'School of Media and Communication Studies (SMCS)', label: 'SMCS – Media & Communication' },
  { value: 'School of Design and Textiles (SDT)', label: 'SDT – Design & Textiles' },
  { value: 'School of Architecture and Planning (SAP)', label: 'SAP – Architecture' },
  { value: 'School of Law and Policy (SLP)', label: 'SLP – Law & Policy' },
  { value: 'School of Health Sciences (SHS)', label: 'SHS – Health Sciences' },
  { value: 'School of Pharmacy (SOP)', label: 'SOP – Pharmacy' },
];

export function Navbar({ onSearch, onCampusChange, onSchoolChange, onSubjectChange = () => {}, uniqueSubjects = [], isLoggedIn, userEmail, onSignIn, onSignOut }: NavbarProps) {
  const [searchValue, setSearchValue] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const handleSearch = useCallback((value: string) => {
    setSearchValue(value);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      onSearch(value);
    }, 300);
  }, [onSearch]);

  useEffect(() => {
    return () => clearTimeout(debounceRef.current);
  }, []);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[var(--color-border)] bg-[#0d1520]/90 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        
        {/* Logo */}
        <Link href="/" className="flex items-center space-x-2 shrink-0">
          <div className="w-8 h-8 bg-[var(--color-primary)] rounded-lg flex items-center justify-center">
            <span className="text-gray-900 font-black text-sm">U</span>
          </div>
          <div className="hidden sm:block">
            <span className="text-white font-bold text-lg tracking-tight">UniTeacherRate</span>
            <span className="ml-1 text-[10px] font-semibold text-[var(--color-primary)] bg-emerald-900/30 px-1.5 py-0.5 rounded-full border border-emerald-800/50">UMT Edition</span>
          </div>
        </Link>

        {/* Search Bar */}
        <div className="relative flex-1 max-w-md hidden md:block">
          <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
            <svg className="h-4 w-4 text-[var(--color-muted)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            type="text"
            id="global-search"
            value={searchValue}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search professor name or course code..."
            className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] text-sm text-white rounded-xl pl-10 pr-4 py-2 focus:outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)] transition-all placeholder-[var(--color-muted)]"
          />
          {searchValue && (
            <button
              onClick={() => handleSearch('')}
              className="absolute inset-y-0 right-3 flex items-center text-[var(--color-muted)] hover:text-white"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="hidden lg:flex items-center gap-2">
          <select
            id="subject-filter"
            onChange={(e) => onSubjectChange(e.target.value)}
            className="bg-[var(--color-surface)] border border-[var(--color-border)] text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-[var(--color-primary)] transition-all max-w-[200px]"
          >
            <option value="">All Subjects</option>
            {uniqueSubjects.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            id="campus-filter"
            onChange={(e) => onCampusChange(e.target.value)}
            className="bg-[var(--color-surface)] border border-[var(--color-border)] text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-[var(--color-primary)] transition-all"
          >
            <option value="">All Campuses</option>
            <option value="Main Campus (Lahore)">Main Campus (Lahore)</option>
            <option value="Sialkot Campus">Sialkot Campus</option>
          </select>

          <select
            id="school-filter"
            onChange={(e) => onSchoolChange(e.target.value)}
            className="bg-[var(--color-surface)] border border-[var(--color-border)] text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-[var(--color-primary)] transition-all max-w-[200px]"
          >
            {UMT_SCHOOLS.map(s => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>

        {/* Auth */}
        <div className="flex items-center gap-2 shrink-0">
          {isLoggedIn ? (
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-2 bg-emerald-900/20 border border-emerald-800/30 rounded-lg px-3 py-1.5">
                <div className="w-2 h-2 bg-[var(--color-primary)] rounded-full"></div>
                <span className="text-xs text-emerald-400 font-medium truncate max-w-[140px]">{userEmail}</span>
              </div>
              <button
                onClick={onSignOut}
                className="text-sm text-[var(--color-muted)] hover:text-white transition-colors px-3 py-1.5 rounded-lg hover:bg-white/5"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <button
              id="sign-in-btn"
              onClick={onSignIn}
              className="flex items-center gap-2 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-gray-900 font-semibold px-4 py-2 rounded-lg transition-all text-sm glow-primary hover:glow-primary-lg"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span className="hidden sm:inline">Sign In with UMT Email</span>
              <span className="sm:hidden">Sign In</span>
            </button>
          )}

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg hover:bg-white/5 text-[var(--color-muted)]"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={mobileMenuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden px-4 pb-4 space-y-3 border-t border-[var(--color-border)] bg-[#0d1520]">
          <div className="relative mt-3">
            <svg className="h-4 w-4 absolute left-3 top-2.5 text-[var(--color-muted)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={searchValue}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search professor..."
              className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] text-sm rounded-xl pl-10 pr-4 py-2 focus:outline-none focus:border-[var(--color-primary)] text-white placeholder-[var(--color-muted)]"
            />
          </div>
          <select onChange={(e) => onSubjectChange(e.target.value)} className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] text-sm rounded-lg px-3 py-2 focus:outline-none">
            <option value="">All Subjects</option>
            {uniqueSubjects.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select onChange={(e) => onCampusChange(e.target.value)} className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] text-sm rounded-lg px-3 py-2 focus:outline-none">
            <option value="">All Campuses</option>
            <option value="Main Campus (Lahore)">Main Campus (Lahore)</option>
            <option value="Sialkot Campus">Sialkot Campus</option>
          </select>
          <select onChange={(e) => onSchoolChange(e.target.value)} className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] text-sm rounded-lg px-3 py-2 focus:outline-none">
            {UMT_SCHOOLS.map(s => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>
      )}
    </header>
  );
}
