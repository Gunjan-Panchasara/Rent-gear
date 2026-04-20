import React from 'react';
import { Link } from 'react-router-dom';
import {
  HeartIcon,
  GlobeAltIcon,
  SparklesIcon,
  UserGroupIcon,
  ShieldCheckIcon,
  ArrowTrendingUpIcon,
  StarIcon,
  RocketLaunchIcon,
} from '@heroicons/react/24/outline';

const VALUES = [
  {
    icon: HeartIcon,
    title: 'Community First',
    description:
      'We believe in building a sharing economy where neighbours help neighbours. Every rental strengthens local communities.',
  },
  {
    icon: ShieldCheckIcon,
    title: 'Trust & Safety',
    description:
      'Verified users, secure escrow payments, and optional insurance ensure every transaction is safe for both parties.',
  },
  {
    icon: GlobeAltIcon,
    title: 'Sustainability',
    description:
      'Why buy when you can rent? Sharing resources reduces waste, lowers consumption, and is kinder to the planet.',
  },
  {
    icon: SparklesIcon,
    title: 'Simplicity',
    description:
      'List in under 2 minutes, rent with a single click. We obsess over making the experience effortless.',
  },
];

const LEADER = {
  name: 'Gunjan Panchasara',
  role: 'Founder & Team Lead',
  bio: 'Visionary entrepreneur and full-stack developer who conceptualized RentGear to revolutionize how Indians share resources. Gunjan leads product strategy, architecture, and the overall mission to make ownership optional across the country.',
  initials: 'GP',
  color: 'bg-gradient-to-br from-primary-400 to-orange-500',
  skills: ['Product Strategy', 'Full-Stack Dev', 'System Architecture', 'Leadership'],
  quote: '"The best way to predict the future is to build it — one shared resource at a time."',
};

const TEAM_MEMBERS = [
  {
    name: 'Tirth Pambhar',
    role: 'Backend Developer',
    bio: 'Expert in building scalable APIs, database architecture, and secure payment integrations. Tirth ensures RentGear\'s backend is robust, fast, and reliable.',
    initials: 'TP',
    color: 'bg-gradient-to-br from-indigo-400 to-purple-500',
    skills: ['Node.js', 'MongoDB', 'REST APIs', 'Security'],
  },
  {
    name: 'Divya Parmar',
    role: 'Frontend Developer',
    bio: 'Crafts pixel-perfect, responsive user interfaces with a keen eye for design and user experience. Divya brings RentGear\'s vision to life on every screen.',
    initials: 'DP',
    color: 'bg-gradient-to-br from-emerald-400 to-teal-500',
    skills: ['React', 'UI/UX', 'Tailwind CSS', 'Animations'],
  },
];

const MILESTONES = [
  { year: '2024', event: 'RentGear founded with a vision of a sharing economy for India' },
  { year: '2024', event: 'Launched MVP with core rental, escrow, and chat features' },
  { year: '2025', event: 'Reached 5,000+ registered users across multiple cities' },
  { year: '2025', event: 'Introduced insurance options and advanced verification' },
  { year: '2026', event: 'Expanding to 50+ cities with 10,000+ items listed' },
];

const AboutUsPage = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-gray-900 via-gray-800 to-primary-900 text-white py-24 sm:py-32">
        {/* Decorative blobs */}
        <div className="absolute top-0 left-0 w-72 h-72 bg-primary-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-orange-500 rounded-full mix-blend-multiply filter blur-3xl opacity-15 translate-x-1/3 translate-y-1/3" />

        <div className="page-container relative z-10 text-center">
          <span className="inline-block text-xs font-semibold tracking-widest uppercase text-primary-300 mb-4">
            Our Story
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight mb-6 animate-fade-in">
            Rent More,{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-orange-400">
              Own Less
            </span>
          </h1>
          <p className="text-lg sm:text-xl text-gray-300 max-w-2xl mx-auto leading-relaxed">
            RentGear is India's trusted peer-to-peer rental marketplace, connecting people who have
            things with people who need them — one rental at a time.
          </p>
        </div>
      </section>

      {/* Mission Section */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="page-container">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-primary-50 mb-6">
              <ArrowTrendingUpIcon className="h-7 w-7 text-primary-500" />
            </div>
            <h2 className="section-title mb-4">Our Mission</h2>
            <p className="text-gray-500 text-lg leading-relaxed">
              We're on a mission to make ownership optional. Millions of items sit idle in Indian
              households — cameras gathering dust, tools used once a year, vehicles parked all week.
              RentGear unlocks the value of those idle assets, helping owners earn passive income and
              renters save money — all while reducing unnecessary consumption.
            </p>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 bg-gray-50">
        <div className="page-container">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { value: '5,000+', label: 'Happy Users', emoji: '😊' },
              { value: '10,000+', label: 'Items Listed', emoji: '📦' },
              { value: '₹50L+', label: 'Saved by Renters', emoji: '💰' },
              { value: '50+', label: 'Cities', emoji: '🏙️' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="card text-center hover:shadow-md transition-shadow duration-300"
              >
                <span className="text-2xl mb-2 block">{stat.emoji}</span>
                <div className="text-2xl sm:text-3xl font-extrabold text-gray-900">{stat.value}</div>
                <div className="text-sm text-gray-500 font-medium mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="page-container">
          <div className="text-center mb-12">
            <h2 className="section-title mb-3">What We Stand For</h2>
            <p className="text-gray-500">The principles that guide everything we build</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {VALUES.map((value) => (
              <div
                key={value.title}
                className="card group hover:shadow-lg hover:border-primary-100 transition-all duration-300"
              >
                <div className="h-12 w-12 bg-primary-50 rounded-xl flex items-center justify-center mb-5 group-hover:bg-primary-100 transition-colors duration-300">
                  <value.icon className="h-6 w-6 text-primary-500" />
                </div>
                <h3 className="text-base font-bold text-gray-900 mb-2">{value.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{value.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="py-16 sm:py-20 bg-gray-50">
        <div className="page-container">
          <div className="text-center mb-12">
            <h2 className="section-title mb-3">Our Journey</h2>
            <p className="text-gray-500">Key milestones in the RentGear story</p>
          </div>
          <div className="max-w-2xl mx-auto">
            {MILESTONES.map((m, i) => (
              <div key={i} className="flex gap-4 mb-6 last:mb-0">
                <div className="flex flex-col items-center">
                  <div className="h-10 w-10 rounded-full bg-primary-500 text-white flex items-center justify-center text-xs font-bold shadow-lg flex-shrink-0">
                    {m.year}
                  </div>
                  {i < MILESTONES.length - 1 && (
                    <div className="w-0.5 flex-1 bg-primary-200 mt-2" />
                  )}
                </div>
                <div className="card flex-1 py-4 px-5 hover:shadow-md transition-shadow duration-300">
                  <p className="text-sm text-gray-700 font-medium">{m.event}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="page-container">
          <div className="text-center mb-14">
            <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-primary-50 mb-4">
              <UserGroupIcon className="h-7 w-7 text-primary-500" />
            </div>
            <h2 className="section-title mb-3">Meet the Team</h2>
            <p className="text-gray-500 max-w-lg mx-auto">
              A small but mighty team united by one goal — making renting effortless for every Indian
            </p>
          </div>

          {/* Leader Spotlight */}
          <div className="max-w-3xl mx-auto mb-12">
            <div className="relative card overflow-hidden group hover:shadow-xl transition-all duration-500 border-primary-100">
              {/* Decorative accent */}
              <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-primary-400 via-orange-400 to-primary-400" />
              <div className="absolute top-4 right-4">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-primary-500 bg-primary-50 px-3 py-1 rounded-full">
                  <StarIcon className="h-3.5 w-3.5" /> Team Lead
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-6 pt-4">
                <div
                  className={`h-28 w-28 rounded-2xl ${LEADER.color} flex items-center justify-center text-white text-4xl font-extrabold shadow-xl flex-shrink-0 group-hover:scale-105 transition-transform duration-500`}
                >
                  {LEADER.initials}
                </div>
                <div className="text-center sm:text-left flex-1">
                  <h3 className="text-xl font-extrabold text-gray-900">{LEADER.name}</h3>
                  <p className="text-sm font-semibold text-primary-500 uppercase tracking-wider mt-1 mb-3">
                    {LEADER.role}
                  </p>
                  <p className="text-sm text-gray-500 leading-relaxed mb-4">{LEADER.bio}</p>
                  <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                    {LEADER.skills.map((skill) => (
                      <span
                        key={skill}
                        className="text-xs font-medium bg-gray-100 text-gray-600 px-3 py-1 rounded-full hover:bg-primary-50 hover:text-primary-600 transition-colors"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Quote */}
              <div className="mt-6 pt-5 border-t border-gray-100">
                <p className="text-sm italic text-gray-400 text-center">{LEADER.quote}</p>
              </div>
            </div>
          </div>

          {/* Team Members */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
            {TEAM_MEMBERS.map((member) => (
              <div
                key={member.name}
                className="card text-center group hover:shadow-lg hover:border-primary-100 transition-all duration-300"
              >
                <div
                  className={`h-20 w-20 rounded-2xl ${member.color} flex items-center justify-center text-white text-2xl font-bold mx-auto mb-4 shadow-lg group-hover:scale-105 transition-transform duration-300`}
                >
                  {member.initials}
                </div>
                <h3 className="text-base font-bold text-gray-900">{member.name}</h3>
                <p className="text-xs font-semibold text-primary-500 uppercase tracking-wider mt-1 mb-3">
                  {member.role}
                </p>
                <p className="text-sm text-gray-500 leading-relaxed mb-4">{member.bio}</p>
                <div className="flex flex-wrap gap-2 justify-center">
                  {member.skills.map((skill) => (
                    <span
                      key={skill}
                      className="text-xs font-medium bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full hover:bg-primary-50 hover:text-primary-600 transition-colors"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Team Culture Banner */}
          <div className="mt-12 max-w-3xl mx-auto">
            <div className="bg-gradient-to-r from-gray-900 to-gray-800 rounded-2xl p-8 text-center">
              <RocketLaunchIcon className="h-8 w-8 text-primary-400 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-white mb-2">We're Building the Future of Sharing</h3>
              <p className="text-sm text-gray-400 max-w-md mx-auto leading-relaxed">
                Our team blends creativity, engineering, and a deep understanding of Indian communities
                to build a platform that truly makes a difference.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-gradient-to-r from-primary-500 to-orange-600">
        <div className="page-container text-center">
          <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white bg-opacity-20 mb-6">
            <UserGroupIcon className="h-7 w-7 text-white" />
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4">
            Join the RentGear Community
          </h2>
          <p className="text-orange-100 text-lg mb-8 max-w-xl mx-auto">
            Whether you want to earn from your idle items or save money by renting — we've got you covered.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/auth/register"
              className="inline-block bg-white text-primary-600 hover:bg-orange-50 font-bold py-3.5 px-10 rounded-lg text-base transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              Get Started Free
            </Link>
            <Link
              to="/how-it-works"
              className="inline-block bg-transparent border-2 border-white text-white hover:bg-white hover:text-primary-600 font-bold py-3.5 px-10 rounded-lg text-base transition-all duration-200"
            >
              See How It Works
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default AboutUsPage;
