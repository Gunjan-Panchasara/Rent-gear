import React from 'react';
import { Link } from 'react-router-dom';
import { ITEM_CATEGORIES } from '../utils/apiConstants';
import {
  ShieldCheckIcon,
  UserGroupIcon,
  CurrencyRupeeIcon,
  LinkIcon,
} from '@heroicons/react/24/outline';


const HOW_IT_WORKS_STEPS = [
  {
    step: 1,
    title: 'Browse & Request',
    description: 'Search for what you need, check availability, and send a rental request to the owner.',
  },
  {
    step: 2,
    title: 'Owner Accepts & You Pay Securely',
    description: 'Once accepted, pay securely via our escrow system. Your money is held safely until you confirm receipt.',
  },
  {
    step: 3,
    title: 'Return & Get Your Deposit Back',
    description: 'Return the item in good condition and get your security deposit refunded automatically.',
  },
];

const FEATURES = [
  {
    icon: ShieldCheckIcon,
    title: 'Secure Escrow Payments',
    description: 'Your money is safe with our escrow system. Funds are released only after successful handover.',
  },
  {
    icon: UserGroupIcon,
    title: 'Verified Users',
    description: 'All users go through email and phone verification. Trust the community before you transact.',
  },
  {
    icon: CurrencyRupeeIcon,
    title: 'Insurance Available',
    description: 'Optional item insurance for high-value rentals gives both owners and renters peace of mind.',
  },
  {
    icon: LinkIcon,
    title: 'Direct P2P Connection',
    description: 'Connect directly with owners and renters in your city. No middlemen, better prices.',
  },
];

const HomePage = () => {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-500 to-orange-600 text-white py-20 sm:py-28">
        <div className="page-container text-center">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight mb-6 animate-fade-in">
            Rent Anything,{' '}
            <span className="text-orange-100">Earn from Everything</span>
          </h1>
          <p className="text-lg sm:text-xl text-orange-50 max-w-2xl mx-auto mb-10 font-medium">
            India's trusted P2P rental marketplace. Rent tools, electronics, vehicles and more from people near you.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-14">
            <Link
              to="/items"
              className="bg-white text-primary-600 hover:bg-orange-50 font-bold py-3 px-8 rounded-lg text-base transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              Start Renting
            </Link>
            <Link
              to="/auth/register"
              className="bg-transparent border-2 border-white text-white hover:bg-white hover:text-primary-600 font-bold py-3 px-8 rounded-lg text-base transition-all duration-200"
            >
              List Your Item
            </Link>
          </div>

          {/* Stats Bar */}
          
        </div>
      </section>

      {/* Category Grid */}
      <section className="py-16 bg-white">
        <div className="page-container">
          <div className="text-center mb-10">
            <h2 className="section-title mb-3">Browse by Category</h2>
            <p className="text-gray-500">Find anything you need across popular categories</p>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-4">
            {ITEM_CATEGORIES.map((category) => (
              <Link
                key={category.value}
                to={`/items?category=${category.value}`}
                className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-100 hover:border-primary-200 hover:bg-primary-50 transition-all duration-200 group cursor-pointer"
              >
                <span className="text-3xl group-hover:scale-110 transition-transform duration-200">
                  {category.icon}
                </span>
                <span className="text-xs sm:text-sm font-medium text-gray-700 text-center group-hover:text-primary-600 transition-colors">
                  {category.label}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16 bg-gray-50">
        <div className="page-container">
          <div className="text-center mb-12">
            <h2 className="section-title mb-3">How It Works</h2>
            <p className="text-gray-500">Renting is simple, safe, and secure in just 3 steps</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {HOW_IT_WORKS_STEPS.map((step, index) => (
              <div key={step.step} className="flex flex-col items-center text-center relative">
                <div className="h-14 w-14 rounded-full bg-primary-500 text-white flex items-center justify-center text-xl font-extrabold mb-5 shadow-lg">
                  {step.step}
                </div>
                {/* Connector line */}
                {index < HOW_IT_WORKS_STEPS.length - 1 && (
                  <div className="hidden md:block absolute top-7 left-[calc(50%+40px)] right-0 h-0.5 bg-primary-200 w-[calc(100%-80px)]" />
                )}
                <h3 className="text-lg font-bold text-gray-900 mb-2">{step.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose RentGear */}
      <section className="py-16 bg-white">
        <div className="page-container">
          <div className="text-center mb-12">
            <h2 className="section-title mb-3">Why Choose RentGear?</h2>
            <p className="text-gray-500">Built for trust, convenience, and savings</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="card hover:shadow-md transition-shadow duration-200">
                <div className="h-12 w-12 bg-primary-50 rounded-xl flex items-center justify-center mb-4">
                  <feature.icon className="h-6 w-6 text-primary-500" />
                </div>
                <h3 className="text-base font-bold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-16 bg-gradient-to-r from-primary-500 to-orange-600">
        <div className="page-container text-center">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4">
            Ready to start renting or earning?
          </h2>
          <p className="text-orange-100 text-lg mb-8 max-w-xl mx-auto">
            Save money by renting instead of buying, and earn from items you already own.
          </p>
          <Link
            to="/auth/register"
            className="inline-block bg-white text-primary-600 hover:bg-orange-50 font-bold py-3.5 px-10 rounded-lg text-base transition-all duration-200 shadow-lg hover:shadow-xl"
          >
            Create Free Account
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-12">
        <div className="page-container">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-8 mb-10">
            <div>
              <span className="text-2xl font-extrabold text-primary-400 tracking-tight block mb-3">
                Rent<span className="text-white">Gear</span>
              </span>
              <p className="text-sm text-gray-400 leading-relaxed">
                A peer-to-peer rental marketplace connecting owners and renters across India.
              </p>
              <p className="text-xs text-gray-600 mt-3 leading-relaxed">
                V.V.P. Engineering College<br />
                Rajkot, Gujarat, India — 360005<br />
                <a href="mailto:23ce082.gunjan.panchasara@vvpedulink.ac.in" className="hover:text-primary-400 transition-colors">
                  Contact Us
                </a>
              </p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Platform</h4>
              <ul className="space-y-2">
                {[
                  { label: 'About Us', to: '/about-us' },
                  { label: 'How it Works', to: '/how-it-works' },
                  { label: 'Categories', to: '/items' },
                  { label: 'Support', to: '/support' },
                ].map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="text-sm text-gray-400 hover:text-primary-400 transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Legal</h4>
              <ul className="space-y-2">
                {[
                  { label: 'Terms & Conditions', to: '/terms' },
                  { label: 'Privacy Policy', to: '/privacy-policy' },
                  { label: 'Cookie Policy', to: '/cookie-policy' },
                  { label: 'Refund Policy', to: '/refund-policy' },
                ].map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="text-sm text-gray-400 hover:text-primary-400 transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Follow Us</h4>
              <p className="text-xs text-gray-500">Social media links coming soon.</p>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-8 text-center">
            <p className="text-sm text-gray-500">
              &copy; {new Date().getFullYear()} RentGear — V.V.P. Engineering College. All rights reserved.
            </p>
            <p className="text-xs text-gray-600 mt-1">
              Student project. Not a registered commercial entity.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;
