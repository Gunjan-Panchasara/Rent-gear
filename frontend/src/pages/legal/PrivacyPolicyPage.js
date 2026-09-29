import React from 'react';
import { Link } from 'react-router-dom';

const Section = ({ title, children }) => (
  <div className="mb-8">
    <h2 className="text-xl font-bold text-gray-900 mb-3">{title}</h2>
    <div className="text-gray-600 space-y-3 leading-relaxed">{children}</div>
  </div>
);

const PrivacyPolicyPage = () => (
  <div className="min-h-screen bg-gray-50 py-12">
    <div className="max-w-3xl mx-auto px-4 sm:px-6">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 sm:p-12">
        <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Privacy Policy</h1>
        <p className="text-sm text-gray-400 mb-8">Last updated: June 2025</p>

        <p className="text-gray-600 mb-8 leading-relaxed">
          RentGear ("we", "us", or "our") is a peer-to-peer rental marketplace operated as a
          student Design Engineering project at V.V.P. Engineering College, Rajkot, Gujarat, India.
          This Privacy Policy explains how we collect, use, and protect your personal data in
          accordance with the <strong>Information Technology Act, 2000</strong>, the{' '}
          <strong>IT (Reasonable Security Practices) Rules, 2011</strong>, and the{' '}
          <strong>Digital Personal Data Protection Act, 2023 (DPDP Act)</strong>.
        </p>

        <Section title="1. Data We Collect">
          <p>We collect only the minimum data necessary to operate the platform:</p>
          <ul className="list-disc pl-5 space-y-1 mt-2">
            <li><strong>Account data:</strong> First name, last name, email address, hashed password.</li>
            <li><strong>Verification data:</strong> Phone number (OTP verification), email verification token.</li>
            <li><strong>Listing data:</strong> Item descriptions, photos, pricing, and city-level location.</li>
            <li><strong>Transaction data:</strong> Rental dates, payment status, escrow records via Razorpay.</li>
            <li><strong>Communication data:</strong> In-app messages between renters and owners.</li>
            <li><strong>Support data:</strong> Ticket content you submit to us.</li>
            <li><strong>Technical data:</strong> HTTP-only refresh token cookie, server error logs.</li>
          </ul>
          <p className="mt-3">
            We do <strong>not</strong> collect precise GPS location, government ID numbers, or
            financial card details (payments are handled entirely by Razorpay).
          </p>
        </Section>

        <Section title="2. How We Use Your Data">
          <ul className="list-disc pl-5 space-y-1">
            <li>To create and manage your account.</li>
            <li>To facilitate rental transactions between users.</li>
            <li>To send transactional emails (verification, rental updates, password reset).</li>
            <li>To send SMS OTPs for phone verification via Twilio.</li>
            <li>To process and hold payments securely via Razorpay escrow.</li>
            <li>To resolve disputes and support tickets.</li>
            <li>To maintain platform security and prevent fraud.</li>
          </ul>
          <p className="mt-3">
            We do <strong>not</strong> use your data for advertising, sell it to third parties,
            or use it for automated profiling.
          </p>
        </Section>

        <Section title="3. Legal Basis for Processing">
          <p>Under the DPDP Act 2023, we process your data on the following bases:</p>
          <ul className="list-disc pl-5 space-y-1 mt-2">
            <li><strong>Consent:</strong> You provide explicit consent at registration.</li>
            <li><strong>Contract:</strong> Processing necessary to fulfil rental agreements.</li>
            <li><strong>Legal obligation:</strong> Compliance with Indian law.</li>
          </ul>
        </Section>

        <Section title="4. Third-Party Services">
          <p>We share data with the following processors only as necessary:</p>
          <ul className="list-disc pl-5 space-y-1 mt-2">
            <li><strong>Razorpay</strong> — payment processing.</li>
            <li><strong>Cloudinary</strong> — image storage and delivery.</li>
            <li><strong>Twilio</strong> — SMS OTP delivery.</li>
            <li><strong>Google Firebase</strong> — push notifications (FCM).</li>
            <li><strong>MongoDB Atlas</strong> — database hosting.</li>
          </ul>
          <p className="mt-3">
            No third-party analytics scripts (e.g. Google Analytics) are embedded on this platform.
          </p>
        </Section>

        <Section title="5. Cookies">
          <p>
            We use only <strong>strictly necessary cookies</strong>: an HTTP-only refresh token
            cookie required for authentication. We do not use advertising or analytics cookies.
            See our{' '}
            <Link to="/cookie-policy" className="text-primary-500 hover:underline">
              Cookie Policy
            </Link>{' '}
            for full details.
          </p>
        </Section>

        <Section title="6. Data Retention">
          <ul className="list-disc pl-5 space-y-1">
            <li>Account data is retained while your account is active.</li>
            <li>Rental and payment records are retained for 7 years as required by Indian financial regulations.</li>
            <li>Server logs are retained for 90 days.</li>
            <li>On account deletion, personal data is anonymised within 30 days, except where retention is legally required.</li>
          </ul>
        </Section>

        <Section title="7. Your Rights (DPDP Act 2023)">
          <p>You have the right to:</p>
          <ul className="list-disc pl-5 space-y-1 mt-2">
            <li>Access the personal data we hold about you.</li>
            <li>Correct inaccurate data.</li>
            <li>Erase your data (subject to legal retention obligations).</li>
            <li>Withdraw consent at any time (this will not affect prior processing).</li>
            <li>Nominate a person to exercise rights on your behalf.</li>
          </ul>
          <p className="mt-3">
            To exercise these rights, email:{' '}
            <a
              href="mailto:23ce082.gunjan.panchasara@vvpedulink.ac.in"
              className="text-primary-500 hover:underline"
            >
              23ce082.gunjan.panchasara@vvpedulink.ac.in
            </a>
          </p>
        </Section>

        <Section title="8. Security">
          <p>
            We implement bcrypt password hashing, JWT-based authentication, HTTPS, rate limiting,
            and input validation. No system is 100% secure — please use a strong, unique password.
          </p>
        </Section>

        <Section title="9. Children's Privacy">
          <p>
            RentGear is not intended for users under 18 years of age. We do not knowingly collect
            data from minors. If you believe a minor has registered, contact us immediately.
          </p>
        </Section>

        <Section title="10. Changes to This Policy">
          <p>
            Material changes will be notified via email or an in-app notice. Continued use after
            changes constitutes acceptance of the updated policy.
          </p>
        </Section>

        <Section title="11. Contact / Grievance Officer">
          <p>
            <strong>RentGear — V.V.P. Engineering College</strong><br />
            Rajkot, Gujarat, India — 360005<br />
            Email:{' '}
            <a
              href="mailto:23ce082.gunjan.panchasara@vvpedulink.ac.in"
              className="text-primary-500 hover:underline"
            >
              23ce082.gunjan.panchasara@vvpedulink.ac.in
            </a>
          </p>
        </Section>

        <div className="border-t border-gray-100 pt-6 mt-6 flex flex-wrap gap-4 text-sm text-gray-400">
          <Link to="/terms" className="hover:text-primary-500 transition-colors">Terms &amp; Conditions</Link>
          <Link to="/cookie-policy" className="hover:text-primary-500 transition-colors">Cookie Policy</Link>
          <Link to="/refund-policy" className="hover:text-primary-500 transition-colors">Refund Policy</Link>
        </div>
      </div>
    </div>
  </div>
);

export default PrivacyPolicyPage;
