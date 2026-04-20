import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MagnifyingGlassIcon,
  HandThumbUpIcon,
  CreditCardIcon,
  TruckIcon,
  ArrowPathIcon,
  ShieldCheckIcon,
  ChatBubbleLeftRightIcon,
  CurrencyRupeeIcon,
  LockClosedIcon,
  CheckBadgeIcon,
  UserGroupIcon,
  QuestionMarkCircleIcon,
} from '@heroicons/react/24/outline';

const RENTER_STEPS = [
  {
    step: 1,
    icon: MagnifyingGlassIcon,
    title: 'Search & Discover',
    description:
      'Browse thousands of items across categories like electronics, vehicles, cameras, sports gear, and more. Filter by location, price, and availability.',
    color: 'from-blue-500 to-indigo-600',
  },
  {
    step: 2,
    icon: HandThumbUpIcon,
    title: 'Request to Rent',
    description:
      'Found what you need? Send a rental request with your dates. The owner will review and accept or suggest alternatives.',
    color: 'from-purple-500 to-pink-500',
  },
  {
    step: 3,
    icon: CreditCardIcon,
    title: 'Pay Securely',
    description:
      'Once accepted, pay via our Razorpay-powered escrow system. Your money is held safely — never released until you confirm pickup.',
    color: 'from-primary-500 to-orange-500',
  },
  {
    step: 4,
    icon: TruckIcon,
    title: 'Pick Up & Enjoy',
    description:
      'Coordinate pickup with the owner through our in-app chat. Take photos for condition documentation and start using your rental!',
    color: 'from-emerald-500 to-teal-500',
  },
  {
    step: 5,
    icon: ArrowPathIcon,
    title: 'Return & Review',
    description:
      'Return the item in good condition. Your security deposit is refunded automatically, and you can leave a review for the owner.',
    color: 'from-amber-500 to-orange-500',
  },
];

const OWNER_STEPS = [
  {
    step: 1,
    icon: MagnifyingGlassIcon,
    title: 'List Your Item',
    description:
      'Create a listing in under 2 minutes. Add photos, set your daily/weekly rates, define availability, and publish.',
    color: 'from-blue-500 to-indigo-600',
  },
  {
    step: 2,
    icon: ChatBubbleLeftRightIcon,
    title: 'Receive Requests',
    description:
      'Get notified when someone wants to rent your item. Review the renter\'s profile, verification status, and ratings before accepting.',
    color: 'from-purple-500 to-pink-500',
  },
  {
    step: 3,
    icon: HandThumbUpIcon,
    title: 'Accept & Coordinate',
    description:
      'Accept the request and coordinate handover via our built-in chat. Document the item condition with photos before handoff.',
    color: 'from-primary-500 to-orange-500',
  },
  {
    step: 4,
    icon: CurrencyRupeeIcon,
    title: 'Earn Money',
    description:
      'Funds are released from escrow once the rental is complete. Track all your earnings and payouts from your dashboard.',
    color: 'from-emerald-500 to-teal-500',
  },
];

const TRUST_FEATURES = [
  {
    icon: LockClosedIcon,
    title: 'Escrow Payments',
    description: 'Funds are held securely and only released after successful item handover.',
  },
  {
    icon: CheckBadgeIcon,
    title: 'Verified Profiles',
    description: 'Email and phone verification ensures every user on the platform is real.',
  },
  {
    icon: ShieldCheckIcon,
    title: 'Optional Insurance',
    description: 'High-value rentals can be protected with optional item insurance coverage.',
  },
  {
    icon: ChatBubbleLeftRightIcon,
    title: 'In-App Messaging',
    description: 'Communicate directly with renters or owners without sharing personal contact info.',
  },
  {
    icon: UserGroupIcon,
    title: 'Ratings & Reviews',
    description: 'Community-driven trust through transparent reviews after every transaction.',
  },
  {
    icon: QuestionMarkCircleIcon,
    title: '24/7 Support',
    description: 'Our support team is always ready to help resolve disputes and answer questions.',
  },
];

const FAQS = [
  {
    question: 'Is RentGear free to use?',
    answer:
      'Creating an account and browsing items is completely free. A small platform fee (10%) is applied only when a rental transaction is completed.',
  },
  {
    question: 'How does the escrow payment work?',
    answer:
      'When you pay for a rental, the money is held securely in escrow via Razorpay. Funds are released to the owner only after you confirm that you\'ve received the item. If the owner cancels, you get a full refund.',
  },
  {
    question: 'What if the item is damaged?',
    answer:
      'Both parties document item condition with photos at pickup and return. If damage occurs, owners can file a damage report and the security deposit covers the cost. For high-value items, optional insurance is available.',
  },
  {
    question: 'Can I cancel a rental?',
    answer:
      'Yes! You can cancel within the free cancellation window (shown on each listing). After that, cancellation policies set by the owner may apply.',
  },
  {
    question: 'How do I become a verified user?',
    answer:
      'After registering, verify your email (automatic link sent) and phone number (OTP verification). Verified users get a trust badge and are more likely to get rental requests.',
  },
  {
    question: 'Is my personal information safe?',
    answer:
      'Absolutely. We use industry-standard encryption and never share your personal details with other users. Communication happens through our in-app chat.',
  },
];

const FAQItem = ({ faq }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden transition-all duration-300 hover:border-primary-200">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-6 py-4 text-left bg-white hover:bg-gray-50 transition-colors"
      >
        <span className="text-sm font-semibold text-gray-900 pr-4">{faq.question}</span>
        <span
          className={`flex-shrink-0 h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
            isOpen
              ? 'bg-primary-500 text-white rotate-45'
              : 'bg-gray-100 text-gray-500'
          }`}
        >
          +
        </span>
      </button>
      <div
        className={`overflow-hidden transition-all duration-300 ${
          isOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <p className="px-6 pb-4 text-sm text-gray-500 leading-relaxed">{faq.answer}</p>
      </div>
    </div>
  );
};

const HowItWorksPage = () => {
  const [activeTab, setActiveTab] = useState('renter');

  const steps = activeTab === 'renter' ? RENTER_STEPS : OWNER_STEPS;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-600 via-primary-500 to-orange-500 text-white py-24 sm:py-32">
        {/* Decorative elements */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 w-32 h-32 border-2 border-white rounded-full" />
          <div className="absolute bottom-10 right-10 w-48 h-48 border-2 border-white rounded-full" />
          <div className="absolute top-1/2 left-1/3 w-24 h-24 border-2 border-white rounded-full" />
        </div>

        <div className="page-container relative z-10 text-center">
          <span className="inline-block text-xs font-semibold tracking-widest uppercase text-orange-200 mb-4">
            Simple & Secure
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight mb-6 animate-fade-in">
            How{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-white to-orange-200">
              RentGear
            </span>{' '}
            Works
          </h1>
          <p className="text-lg sm:text-xl text-orange-100 max-w-2xl mx-auto leading-relaxed">
            Whether you're renting gear or earning from your idle items, we've made the process
            effortless, transparent, and secure.
          </p>
        </div>
      </section>

      {/* Tab Selector */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="page-container">
          <div className="text-center mb-12">
            <h2 className="section-title mb-6">Choose Your Journey</h2>
            <div className="inline-flex bg-gray-100 rounded-xl p-1.5">
              <button
                onClick={() => setActiveTab('renter')}
                className={`px-6 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 ${
                  activeTab === 'renter'
                    ? 'bg-white text-primary-600 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                🛒 I Want to Rent
              </button>
              <button
                onClick={() => setActiveTab('owner')}
                className={`px-6 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 ${
                  activeTab === 'owner'
                    ? 'bg-white text-primary-600 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                💰 I Want to Earn
              </button>
            </div>
          </div>

          {/* Steps */}
          <div className="max-w-3xl mx-auto space-y-6">
            {steps.map((step, index) => (
              <div
                key={step.step}
                className="flex gap-5 items-start group"
              >
                {/* Step indicator */}
                <div className="flex flex-col items-center flex-shrink-0">
                  <div
                    className={`h-14 w-14 rounded-2xl bg-gradient-to-br ${step.color} text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300`}
                  >
                    <step.icon className="h-6 w-6" />
                  </div>
                  {index < steps.length - 1 && (
                    <div className="w-0.5 h-12 bg-gray-200 mt-2" />
                  )}
                </div>

                {/* Content */}
                <div className="card flex-1 group-hover:shadow-md group-hover:border-primary-100 transition-all duration-300 pt-3">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-bold text-primary-500 uppercase tracking-wider">
                      Step {step.step}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">{step.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust & Safety */}
      <section className="py-16 sm:py-20 bg-gray-50">
        <div className="page-container">
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-primary-50 mb-4">
              <ShieldCheckIcon className="h-7 w-7 text-primary-500" />
            </div>
            <h2 className="section-title mb-3">Built on Trust & Safety</h2>
            <p className="text-gray-500 max-w-xl mx-auto">
              Every feature we build is designed to keep both renters and owners safe
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {TRUST_FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="card group hover:shadow-lg hover:border-primary-100 transition-all duration-300"
              >
                <div className="h-11 w-11 bg-primary-50 rounded-xl flex items-center justify-center mb-4 group-hover:bg-primary-100 transition-colors duration-300">
                  <feature.icon className="h-5 w-5 text-primary-500" />
                </div>
                <h3 className="text-sm font-bold text-gray-900 mb-1.5">{feature.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quick Numbers */}
      <section className="py-12 bg-gradient-to-r from-gray-900 to-gray-800">
        <div className="page-container">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {[
              { value: '<2 min', label: 'To List an Item' },
              { value: '10%', label: 'Platform Fee' },
              { value: '7 Days', label: 'Auto Escrow Release' },
              { value: '24/7', label: 'Support Available' },
            ].map((stat) => (
              <div key={stat.label}>
                <div className="text-2xl sm:text-3xl font-extrabold text-white">{stat.value}</div>
                <div className="text-sm text-gray-400 font-medium mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="page-container">
          <div className="text-center mb-12">
            <h2 className="section-title mb-3">Frequently Asked Questions</h2>
            <p className="text-gray-500">Everything you need to know about renting on RentGear</p>
          </div>
          <div className="max-w-2xl mx-auto space-y-3">
            {FAQS.map((faq, index) => (
              <FAQItem key={index} faq={faq} />
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-gradient-to-r from-primary-500 to-orange-600">
        <div className="page-container text-center">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4">
            Ready to Get Started?
          </h2>
          <p className="text-orange-100 text-lg mb-8 max-w-xl mx-auto">
            Join thousands of Indians already saving money and earning from their idle items.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/items"
              className="inline-block bg-white text-primary-600 hover:bg-orange-50 font-bold py-3.5 px-10 rounded-lg text-base transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              Browse Items
            </Link>
            <Link
              to="/auth/register"
              className="inline-block bg-transparent border-2 border-white text-white hover:bg-white hover:text-primary-600 font-bold py-3.5 px-10 rounded-lg text-base transition-all duration-200"
            >
              Create Free Account
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HowItWorksPage;
