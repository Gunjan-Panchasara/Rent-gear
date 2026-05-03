import React from 'react';
import { Link } from 'react-router-dom';
import {
  HeartIcon,
  GlobeAltIcon,
  SparklesIcon,
  UserGroupIcon,
  ShieldCheckIcon,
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

const PROJECT_DETAILS = {
  id: '895523',
  name: 'RentGear: P2P Rental Marketplace',
  college: 'V.V.P. Engineering College',
  faculty: 'Mrs. Oza Pooja Dweej',
  type: 'Design Engineering (DE) Project',
};

const LEADER = {
  name: 'Gunjan Panchasara',
  enrollment: '230470107126',
  role: 'Team Lead',
  bio: 'Lead Architect and Full-stack Developer for the RentGear project. Gunjan conceptualized the platform to address the resource-sharing needs in local communities through engineering.',
  initials: 'GP',
  color: 'bg-gradient-to-br from-primary-400 to-orange-500',
  skills: ['System Architecture', 'Full-Stack Dev', 'UI/UX Design', 'Project Management'],
  quote: '',
};

const TEAM_MEMBERS = [
  {
    name: 'Tirth Pambhar',
    enrollment: '230470107125',
    role: 'Backend Developer',
    bio: 'Expertise in building scalable APIs and secure database architectures. Tirth ensures the backend infrastructure is robust and reliable.',
    initials: 'TP',
    color: 'bg-gradient-to-br from-indigo-400 to-purple-500',
    skills: ['Node.js', 'MongoDB', 'REST APIs', 'Security'],
  },
  {
    name: 'Divya Parmar',
    enrollment: '230470107131',
    role: 'Frontend Developer',
    bio: 'Crafts responsive and intuitive user interfaces. Divya brings the vision to life with a focus on performance and user experience.',
    initials: 'DP',
    color: 'bg-gradient-to-br from-emerald-400 to-teal-500',
    skills: ['React', 'Tailwind CSS', 'Animations', 'UI Design'],
  },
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
            RentGear is a Design Engineering project developed at {PROJECT_DETAILS.college}, 
            aiming to build a trusted peer-to-peer rental marketplace.

          </p>
        </div>
      </section>

      {/* Methodology Section */}
      <section className="py-16 sm:py-20 bg-gray-50">
        <div className="page-container">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-primary-50 mb-6">
              <ShieldCheckIcon className="h-7 w-7 text-primary-500" />
            </div>
            <h2 className="section-title mb-4">Design Engineering Methodology</h2>
            <p className="text-gray-500 text-lg leading-relaxed">
              Our development process follows the structured Design Thinking methodology:
              Empathizing with potential users, defining core resource-sharing problems, 
              ideating a scalable web solution, and building this high-fidelity prototype. 
              The project aims to demonstrate how technical architecture can facilitate social sustainability.
            </p>
          </div>
        </div>
      </section>

      {/* Project Overview Section */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="page-container">
          <div className="max-w-4xl mx-auto">
            <div className="mb-12">
              <span className="text-primary-600 font-bold text-sm tracking-widest uppercase mb-2 block">Project Abstract</span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-6">Sustainable Resource Sharing Platform</h2>
              <p className="text-gray-600 text-lg leading-relaxed mb-8">
                RentGear is an innovative Design Engineering project that addresses the underutilization 
                of consumer goods through a secure, peer-to-peer rental ecosystem. By leveraging modern 
                web technologies, the platform enables users to list idle items and rent resources 
                on-demand, fostering a circular economy within the {PROJECT_DETAILS.college} community and beyond. 
                The project focuses on solving the high cost of temporary ownership and reducing 
                environmental impact through shared access.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6 bg-gray-50 p-8 rounded-3xl border border-gray-100">
                <div className="space-y-4">
                  <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Identification</h4>
                  {[
                    { label: 'Project Name', value: PROJECT_DETAILS.name },
                    { label: 'Project ID', value: PROJECT_DETAILS.id },
                    { label: 'Project Type', value: PROJECT_DETAILS.type },
                  ].map((item) => (
                    <div key={item.label} className="flex flex-col border-b border-gray-200 pb-2">
                      <span className="text-xs font-semibold text-gray-500 uppercase">{item.label}</span>
                      <span className="text-base font-bold text-gray-900">{item.value}</span>
                    </div>
                  ))}
                </div>
                <div className="space-y-4">
                  <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Institutional Details</h4>
                  {[
                    { label: 'Institution', value: PROJECT_DETAILS.college },
                    { label: 'Faculty Guide', value: PROJECT_DETAILS.faculty },
                    { label: 'Development Year', value: '2026' },
                  ].map((item) => (
                    <div key={item.label} className="flex flex-col border-b border-gray-200 pb-2">
                      <span className="text-xs font-semibold text-gray-500 uppercase">{item.label}</span>
                      <span className="text-base font-bold text-gray-900">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>



      {/* Project Goals */}
      <section className="py-16 sm:py-20 bg-gray-50">
        <div className="page-container">
          <div className="text-center mb-12">
            <h2 className="section-title mb-3">Key Project Objectives</h2>
            <p className="text-gray-500">The core technical and social goals of our development</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {VALUES.map((value) => (
              <div
                key={value.title}
                className="card group hover:shadow-lg hover:border-primary-100 transition-all duration-300 bg-white"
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

          {/* Simplified Team Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {/* Leader Card */}
            <div className="bg-white p-6 rounded-2xl border border-gray-100 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-4 mb-4">
                <div className={`h-16 w-16 rounded-xl ${LEADER.color} flex items-center justify-center text-white text-xl font-black shadow-sm`}>
                  {LEADER.initials}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 leading-tight">{LEADER.name}</h3>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-primary-600 uppercase">{LEADER.role}</span>
                    <StarIcon className="h-3 w-3 text-orange-400 fill-orange-400" />
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 px-3 py-1 rounded-lg border border-gray-100 mb-4 inline-block">
                <span className="text-sm font-bold font-mono text-gray-600">{LEADER.enrollment}</span>
              </div>
              <p className="text-sm text-gray-500 leading-relaxed mb-4 italic">"{LEADER.bio}"</p>
              <div className="flex flex-wrap gap-1.5">
                {LEADER.skills.map((skill) => (
                  <span key={skill} className="text-[9px] font-semibold bg-primary-50 text-primary-700 px-2 py-0.5 rounded-md border border-primary-100">
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {/* Other Members */}
            {TEAM_MEMBERS.map((member) => (
              <div key={member.name} className="bg-white p-6 rounded-2xl border border-gray-100 hover:shadow-md transition-shadow">
                <div className="flex items-center gap-4 mb-4">
                  <div className={`h-16 w-16 rounded-xl ${member.color} flex items-center justify-center text-white text-xl font-black shadow-sm`}>
                    {member.initials}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 leading-tight">{member.name}</h3>
                    <span className="text-[10px] font-bold text-primary-500 uppercase">{member.role}</span>
                  </div>
                </div>
                <div className="bg-gray-50 px-3 py-1 rounded-lg border border-gray-100 mb-4 inline-block">
                  <span className="text-sm font-bold font-mono text-gray-600">{member.enrollment}</span>
                </div>
                <p className="text-sm text-gray-500 leading-relaxed mb-4">{member.bio}</p>
                <div className="flex flex-wrap gap-1.5">
                  {member.skills.map((skill) => (
                    <span key={skill} className="text-[9px] font-semibold bg-primary-50 text-primary-700 px-2 py-0.5 rounded-md border border-primary-100">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Technical Implementation Showcase */}
          <div className="mt-20 max-w-4xl mx-auto">
            <div className="relative bg-gray-900 rounded-[3rem] p-10 overflow-hidden shadow-2xl">
              {/* Animated decorative lines/background */}
              <div className="absolute top-0 right-0 w-full h-full opacity-10 pointer-events-none">
                <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-primary-400 to-transparent translate-y-20" />
                <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-orange-400 to-transparent translate-y-40" />
              </div>

              <div className="relative z-10 flex flex-col lg:flex-row items-center gap-10">
                <div className="text-center lg:text-left lg:w-1/2">
                  <div className="inline-flex items-center gap-2 bg-primary-500/10 text-primary-400 px-4 py-1.5 rounded-full mb-6">
                    <RocketLaunchIcon className="h-4 w-4" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Core Infrastructure</span>
                  </div>
                  <h3 className="text-3xl font-black text-white mb-4 tracking-tight">Technical Implementation</h3>
                  <p className="text-gray-400 leading-relaxed text-sm mb-8">
                    Developed using the <strong>MERN Stack</strong>, RentGear demonstrates a scalable 
                    architecture featuring real-time state management, secure payment 
                    gateways, and a high-performance database schema optimized for 
                    transactional integrity.
                  </p>
                  <div className="flex flex-wrap gap-4 justify-center lg:justify-start">
                    {['MongoDB', 'Express', 'React', 'Node.js'].map((tech) => (
                      <div key={tech} className="flex items-center gap-2 bg-white/5 border border-white/10 px-4 py-2 rounded-2xl">
                        <div className="w-1.5 h-1.5 bg-primary-500 rounded-full shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
                        <span className="text-xs font-bold text-gray-200">{tech}</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="lg:w-1/2 w-full">
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-sm">
                    <div className="space-y-4">
                      {[
                        { label: 'Frontend', value: 'React.js, Tailwind CSS, Heroicons' },
                        { label: 'Backend', value: 'Node.js, Express.js, JWT Auth' },
                        { label: 'Database', value: 'MongoDB Atlas, Mongoose ODM' },
                        { label: 'Payments', value: 'Razorpay API (Escrow Model)' },
                      ].map((spec) => (
                        <div key={spec.label} className="flex items-center justify-between border-b border-white/5 pb-3 last:border-0 last:pb-0">
                          <span className="text-[10px] font-mono text-gray-500 uppercase">{spec.label}</span>
                          <span className="text-[10px] font-bold text-gray-300">{spec.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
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
