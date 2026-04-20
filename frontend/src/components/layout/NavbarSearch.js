import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MagnifyingGlassIcon,
  XMarkIcon,
  ClockIcon,
  ArrowTrendingUpIcon,
} from '@heroicons/react/24/outline';

const TRENDING_SEARCHES = [
  { label: 'DSLR Camera', icon: '📷' },
  { label: 'MacBook Pro', icon: '💻' },
  { label: 'Camping Tent', icon: '⛺' },
  { label: 'Electric Scooter', icon: '🛵' },
  { label: 'Guitar', icon: '🎸' },
  { label: 'Projector', icon: '📽️' },
];

const MAX_RECENT = 5;
const RECENT_KEY = 'rentgear_recent_searches';

const getRecentSearches = () => {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY)) || [];
  } catch {
    return [];
  }
};

const saveRecentSearch = (query) => {
  if (!query.trim()) return;
  const recent = getRecentSearches().filter((q) => q !== query.trim());
  recent.unshift(query.trim());
  localStorage.setItem(RECENT_KEY, JSON.stringify(recent.slice(0, MAX_RECENT)));
};

const clearRecentSearches = () => {
  localStorage.removeItem(RECENT_KEY);
};

const NavbarSearch = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState([]);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  // Load recent searches when modal opens
  useEffect(() => {
    if (isOpen) {
      setRecentSearches(getRecentSearches());
      // Delay focus to after the animation
      requestAnimationFrame(() => {
        setTimeout(() => inputRef.current?.focus(), 30);
      });
    } else {
      setQuery('');
    }
  }, [isOpen]);

  // Lock body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Keyboard shortcut: Ctrl+K or Cmd+K
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const performSearch = useCallback(
    (searchQuery) => {
      const trimmed = searchQuery.trim();
      if (!trimmed) return;
      saveRecentSearch(trimmed);
      setIsOpen(false);
      navigate(`/items?search=${encodeURIComponent(trimmed)}`);
    },
    [navigate]
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    performSearch(query);
  };

  const handleClearRecent = () => {
    clearRecentSearches();
    setRecentSearches([]);
  };

  const handleRemoveRecent = (term, e) => {
    e.stopPropagation();
    const updated = recentSearches.filter((q) => q !== term);
    localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
    setRecentSearches(updated);
  };

  return (
    <>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2.5 h-9 pl-3 pr-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-400 hover:border-primary-300 hover:bg-white hover:shadow-sm transition-all duration-200 cursor-text group"
        aria-label="Search items"
        id="navbar-search-trigger"
      >
        <MagnifyingGlassIcon className="h-4 w-4 text-gray-400 group-hover:text-primary-500 transition-colors" />
        <span className="hidden lg:inline text-gray-400 group-hover:text-gray-500 transition-colors select-none">
          Search items...
        </span>
        <kbd className="hidden lg:inline-flex items-center gap-0.5 ml-1 px-1.5 py-0.5 bg-white border border-gray-200 rounded-md text-[10px] font-medium text-gray-400 shadow-sm">
          <span className="text-xs">⌘</span>K
        </kbd>
      </button>

      {/* Search Modal Overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] sm:pt-[18vh] px-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />

          {/* Modal */}
          <div
            className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-gray-200/50 overflow-hidden"
            style={{ animation: 'searchModalIn 0.2s ease-out' }}
          >
            {/* Search Input */}
            <form onSubmit={handleSubmit} className="relative">
              <div className="flex items-center border-b border-gray-100">
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 ml-4 flex-shrink-0" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search cameras, laptops, bikes, furniture..."
                  className="flex-1 h-14 px-3 text-base text-gray-900 placeholder-gray-400 border-0 focus:outline-none focus:ring-0 bg-transparent"
                  autoComplete="off"
                  spellCheck="false"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      inputRef.current?.focus();
                    }}
                    className="mr-2 p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                  >
                    <XMarkIcon className="h-4 w-4" />
                  </button>
                ) : (
                  <kbd className="mr-4 px-2 py-1 bg-gray-100 border border-gray-200 rounded-lg text-xs font-medium text-gray-400 select-none">
                    ESC
                  </kbd>
                )}
              </div>
            </form>

            {/* Search Results Area */}
            {query.trim() ? (
              /* Quick action when typing */
              <div className="p-2">
                <button
                  onClick={() => performSearch(query)}
                  className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm text-gray-700 hover:bg-primary-50 transition-colors group"
                >
                  <div className="h-9 w-9 rounded-lg bg-primary-100 flex items-center justify-center flex-shrink-0 group-hover:bg-primary-200 transition-colors">
                    <MagnifyingGlassIcon className="h-4 w-4 text-primary-600" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="font-medium text-gray-900">
                      Search for "<span className="text-primary-600">{query.trim()}</span>"
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">Press Enter to search</p>
                  </div>
                  <span className="text-xs text-gray-300">↵</span>
                </button>
              </div>
            ) : (
              /* Default: Recent + Trending */
              <div className="max-h-[50vh] overflow-y-auto">
                {/* Recent Searches */}
                {recentSearches.length > 0 && (
                  <div className="px-3 pt-3 pb-1">
                    <div className="flex items-center justify-between mb-1.5 px-1">
                      <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                        Recent Searches
                      </span>
                      <button
                        onClick={handleClearRecent}
                        className="text-[11px] font-medium text-gray-400 hover:text-red-500 transition-colors"
                      >
                        Clear all
                      </button>
                    </div>
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        onClick={() => performSearch(term)}
                        className="w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-sm text-gray-600 hover:bg-gray-50 transition-colors group"
                      >
                        <div className="h-8 w-8 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                          <ClockIcon className="h-4 w-4 text-gray-400" />
                        </div>
                        <span className="flex-1 text-left truncate font-medium">{term}</span>
                        <span
                          onClick={(e) => handleRemoveRecent(term, e)}
                          className="p-1 rounded-md text-gray-300 opacity-0 group-hover:opacity-100 hover:text-red-400 hover:bg-red-50 transition-all cursor-pointer"
                        >
                          <XMarkIcon className="h-3.5 w-3.5" />
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Trending Searches */}
                <div className="px-3 pt-3 pb-3">
                  {recentSearches.length > 0 && <div className="border-t border-gray-100 mb-3" />}
                  <div className="flex items-center gap-1.5 mb-3 px-1">
                    <ArrowTrendingUpIcon className="h-3.5 w-3.5 text-primary-500" />
                    <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                      Trending Now
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {TRENDING_SEARCHES.map((item) => (
                      <button
                        key={item.label}
                        onClick={() => performSearch(item.label)}
                        className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-600 hover:bg-primary-50 hover:text-primary-700 transition-all duration-200 group text-left"
                      >
                        <span className="text-base group-hover:scale-110 transition-transform duration-200">
                          {item.icon}
                        </span>
                        <span className="truncate">{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Footer */}
            <div className="px-4 py-2.5 bg-gray-50/80 border-t border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1 text-[11px] text-gray-400">
                  <kbd className="px-1.5 py-0.5 bg-white border border-gray-200 rounded text-[10px] font-medium shadow-sm">↵</kbd>
                  Search
                </span>
                <span className="flex items-center gap-1 text-[11px] text-gray-400">
                  <kbd className="px-1.5 py-0.5 bg-white border border-gray-200 rounded text-[10px] font-medium shadow-sm">Esc</kbd>
                  Close
                </span>
              </div>
              <span className="text-[11px] text-gray-300">Powered by RentGear</span>
            </div>
          </div>
        </div>
      )}

      {/* Animation keyframes */}
      <style>{`
        @keyframes searchModalIn {
          from {
            opacity: 0;
            transform: scale(0.96) translateY(-8px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
      `}</style>
    </>
  );
};

export default NavbarSearch;
