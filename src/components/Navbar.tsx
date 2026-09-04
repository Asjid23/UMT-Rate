'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import Link from 'next/link';
import Logo from '@/components/Logo';

type NavbarProps = {
  onSearch: (query: string) => void;
  searchValue?: string;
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

export function Navbar({
  onSearch,
  searchValue: controlledSearchValue,
  onCampusChange,
  onSchoolChange,
  onSubjectChange = () => {},
  uniqueSubjects = [],
  isLoggedIn,
  userEmail,
  onSignIn,
  onSignOut
}: NavbarProps) {
  const [searchValue, setSearchValue] = useState(controlledSearchValue ?? '');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [placeholder, setPlaceholder] = useState('Search professor name or course code...');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (controlledSearchValue !== undefined) {
      setSearchValue(controlledSearchValue);
    }
  }, [controlledSearchValue]);

  const handleSearch = useCallback((value: string) => {
    setSearchValue(value);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      onSearch(value);
    }, 300);
  }, [onSearch]);

  useEffect(() => {
    const updatePlaceholder = () => {
      setPlaceholder(window.innerWidth < 640 ? 'Search...' : 'Search professor name or course code...');
    };
    updatePlaceholder();
    window.addEventListener('resize', updatePlaceholder);
    return () => {
      clearTimeout(debounceRef.current);
      window.removeEventListener('resize', updatePlaceholder);
    };
  }, []);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[var(--color-border)] bg-[#0d1520]/90 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
        
        {/* Left: Brand Logo */}
        <Link href="/" className="shrink-0 hover:opacity-95 transition-opacity">
          <Logo />
        </Link>

        {/* Center/Flexible: Search Bar (Desktop only, hidden on mobile) */}
        <div className="relative flex-1 max-w-md min-w-0 hidden md:flex">
          <div className="absolute inset-y-0 left-2.5 sm:left-3 flex items-center pointer-events-none">
            <svg className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[var(--color-muted)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            type="text"
            id="global-search"
            value={searchValue}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder={placeholder}
            className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] text-xs sm:text-sm text-white rounded-xl pl-8 sm:pl-10 pr-7 sm:pr-8 py-1.5 sm:py-2 focus:outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)] transition-all placeholder-[var(--color-muted)]"
          />
          {searchValue && (
            <button
              type="button"
              onClick={() => handleSearch('')}
              className="absolute inset-y-0 right-2 sm:right-3 flex items-center text-[var(--color-muted)] hover:text-white"
              aria-label="Clear search"
            >
              <svg className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Desktop Filters */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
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

        {/* Right: Auth & Mobile menu toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {isLoggedIn ? (
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="hidden sm:flex items-center gap-2 bg-emerald-900/20 border border-emerald-800/30 rounded-lg px-3 py-1.5">
                <div className="w-2 h-2 bg-[var(--color-primary)] rounded-full"></div>
                <span className="text-xs text-emerald-400 font-medium truncate max-w-[140px]">{userEmail}</span>
              </div>
              <button
                onClick={onSignOut}
                className="text-xs sm:text-sm text-[var(--color-muted)] hover:text-white transition-colors px-2 sm:px-3 py-1.5 rounded-lg hover:bg-white/5"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <button
              id="sign-in-btn"
              onClick={onSignIn}
              className="flex items-center gap-1.5 sm:gap-2 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-gray-900 font-semibold px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-lg transition-all text-xs sm:text-sm glow-primary hover:glow-primary-lg"
            >
              <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span className="hidden sm:inline">Sign In with UMT Email</span>
              <span className="sm:hidden">Sign In</span>
            </button>
          )}

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-1.5 sm:p-2 rounded-lg hover:bg-white/5 text-[var(--color-muted)]"
            aria-label="Toggle navigation menu"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={mobileMenuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden px-4 pb-4 pt-3 space-y-3 border-t border-[var(--color-border)] bg-[#0d1520]">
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
