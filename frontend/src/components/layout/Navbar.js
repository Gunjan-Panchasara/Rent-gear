import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Bars3Icon,
  XMarkIcon,
  BellIcon,
  ChevronDownIcon,
  UserCircleIcon,
  ExclamationCircleIcon,
  MagnifyingGlassIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import NavbarSearch from './NavbarSearch';
import toast from 'react-hot-toast';
import { getUnreadNotificationCount } from '../../services/notificationApiService';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Browse Items', to: '/items' },
  { label: 'How it Works', to: '/how-it-works' },
  { label: 'About Us', to: '/about' },
];

const Navbar = () => {
  const { isAuthenticated, currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const dropdownRef = useRef(null);

  // Fetch unread notifications
  useEffect(() => {
    if (isAuthenticated) {
      const fetchUnreadCount = async () => {
        try {
          const res = await getUnreadNotificationCount();
          setUnreadNotifications(res.data?.unreadCount || 0);
        } catch (error) {
          console.error('Failed to fetch unread notifications', error);
        }
      };

      fetchUnreadCount();
      const interval = setInterval(fetchUnreadCount, 60000); // Poll every 60s
      return () => clearInterval(interval);
    }
  }, [isAuthenticated, location.pathname]);

  // Shadow on scroll
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsUserDropdownOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
    navigate('/');
  };

  const userInitials = currentUser
    ? `${(currentUser.firstName || '')[0] || ''}${(currentUser.lastName || '')[0] || ''}`.toUpperCase()
    : '';

  const phoneNotVerified = isAuthenticated && currentUser && !currentUser.isPhoneVerified;

  return (
    <nav
      className={`sticky top-0 z-50 bg-white transition-shadow duration-200 ${
        isScrolled ? 'shadow-md' : 'shadow-sm border-b border-gray-100'
      }`}
    >
      <div className="page-container">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 flex-shrink-0">
            <span className="text-2xl font-extrabold text-primary-500 tracking-tight">
              Rent<span className="text-gray-800">Gear</span>
            </span>
          </Link>

          {/* Desktop Nav Links */}
          <div className="hidden md:flex items-center gap-5">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`text-sm font-medium transition-colors duration-150 hover:text-primary-500 ${
                  location.pathname === link.to
                    ? 'text-primary-500'
                    : 'text-gray-600'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* Desktop Search + Right Section */}
          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <>
                {/* Search */}
                <NavbarSearch />

                {/* Phone verification warning */}
                {phoneNotVerified && (
                  <Link
                    to="/auth/verify-phone"
                    className="flex items-center gap-1 text-xs font-medium text-amber-600 bg-amber-50 border border-amber-200 rounded-full px-3 py-1 hover:bg-amber-100 transition-colors"
                  >
                    <ExclamationCircleIcon className="h-4 w-4" />
                    Verify Phone
                  </Link>
                )}

                {/* List an Item */}
                <Link
                  to="/items/new"
                  className="text-sm font-medium text-indigo-600 border border-indigo-200 px-3 py-1.5 rounded-lg hover:bg-indigo-50 transition-colors"
                >
                  + List Item
                </Link>

                {/* Notification Bell */}
                <Link
                  to="/notifications"
                  className="relative p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                  aria-label="Notifications"
                >
                  <BellIcon className="h-5 w-5" />
                  {unreadNotifications > 0 && (
                    <span className="absolute top-1.5 right-1.5 flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500 border-2 border-white"></span>
                    </span>
                  )}
                </Link>

                {/* User Dropdown */}
                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setIsUserDropdownOpen((prev) => !prev)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors"
                    aria-expanded={isUserDropdownOpen}
                  >
                    <div className="h-8 w-8 rounded-full bg-primary-500 flex items-center justify-center text-white text-sm font-semibold">
                      {userInitials || <UserCircleIcon className="h-5 w-5" />}
                    </div>
                    <span className="text-sm font-medium text-gray-700 max-w-[100px] truncate">
                      {currentUser?.firstName || 'Account'}
                    </span>
                    <ChevronDownIcon
                      className={`h-4 w-4 text-gray-400 transition-transform ${
                        isUserDropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isUserDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-lg border border-gray-100 py-1 animate-slide-up">
                      <div className="px-4 py-3 border-b border-gray-100">
                        <p className="text-sm font-semibold text-gray-900 truncate">
                          {currentUser?.firstName} {currentUser?.lastName}
                        </p>
                        <p className="text-xs text-gray-500 truncate mt-0.5">
                          {currentUser?.email}
                        </p>
                      </div>
                      <Link
                        to="/profile"
                        className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                      >
                        My Profile
                      </Link>
                      <Link
                        to="/my-listings"
                        className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                      >
                        My Listings
                      </Link>
                      <Link
                        to="/rentals"
                        className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                      >
                        My Rentals
                      </Link>
                      <Link
                        to="/support"
                        className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                      >
                        Support Tickets
                      </Link>
                      <Link
                        to="/notifications"
                        className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                      >
                        Notifications
                      </Link>
                      <div className="border-t border-gray-100 mt-1">
                        <button
                          onClick={handleLogout}
                          className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                        >
                          Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                {/* Search */}
                <NavbarSearch />

                <Link to="/auth/login" className="btn-secondary text-sm py-2 px-4">
                  Log In
                </Link>
                <Link to="/auth/register" className="btn-primary text-sm py-2 px-4">
                  Register
                </Link>
              </>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
            aria-label="Toggle menu"
          >
            {isMobileMenuOpen ? (
              <XMarkIcon className="h-6 w-6" />
            ) : (
              <Bars3Icon className="h-6 w-6" />
            )}
          </button>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-gray-100 py-4 space-y-1 animate-slide-up">
            {/* Mobile Search */}
            <div className="px-4 pb-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const val = e.target.elements.mobileSearch.value.trim();
                  if (val) {
                    navigate(`/items?search=${encodeURIComponent(val)}`);
                    setIsMobileMenuOpen(false);
                  }
                }}
                className="relative"
              >
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                <input
                  name="mobileSearch"
                  type="text"
                  placeholder="Search items..."
                  className="w-full h-10 pl-9 pr-4 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-transparent placeholder-gray-400"
                  autoComplete="off"
                />
              </form>
            </div>

            {NAV_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="block px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-primary-500 rounded-lg transition-colors"
              >
                {link.label}
              </Link>
            ))}

            <div className="pt-3 border-t border-gray-100 mt-3">
              {isAuthenticated ? (
                <>
                  <div className="px-4 py-2 mb-2">
                    <p className="text-sm font-semibold text-gray-900">
                      {currentUser?.firstName} {currentUser?.lastName}
                    </p>
                    <p className="text-xs text-gray-500">{currentUser?.email}</p>
                  </div>
                  {phoneNotVerified && (
                    <Link
                      to="/auth/verify-phone"
                      className="flex items-center gap-2 px-4 py-2.5 text-sm text-amber-600 hover:bg-amber-50 rounded-lg"
                    >
                      <ExclamationCircleIcon className="h-4 w-4" />
                      Verify Phone Number
                    </Link>
                  )}
                  <Link
                    to="/profile"
                    className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 rounded-lg"
                  >
                    My Profile
                  </Link>
                  <Link
                    to="/my-listings"
                    className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 rounded-lg"
                  >
                    My Listings
                  </Link>
                  <Link
                    to="/rentals"
                    className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 rounded-lg"
                  >
                    My Rentals
                  </Link>
                  <Link
                    to="/support"
                    className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 rounded-lg"
                  >
                    Support Tickets
                  </Link>
                  <Link
                    to="/notifications"
                    className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 rounded-lg"
                  >
                    Notifications
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 rounded-lg mt-1"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <div className="flex flex-col gap-2 px-4">
                  <Link to="/auth/login" className="btn-secondary text-sm text-center">
                    Log In
                  </Link>
                  <Link to="/auth/register" className="btn-primary text-sm text-center">
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
