import React from 'react';
import { Link } from 'react-router-dom';

const Section = ({ title, children }) => (
  <div className="mb-8">
    <h2 className="text-xl font-bold text-gray-900 mb-3">{title}</h2>
    <div className="text-gray-600 space-y-3 leading-relaxed">{children}</div>
  </div>
);

const CookiePolicyPage = () => (
  <div className="min-h-screen bg-gray-50 py-12">
    <div className="max-w-3xl mx-auto px-4 sm:px-6">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 sm:p-12">
        <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Cookie Policy</h1>
        <p className="text-sm text-gray-400 mb-8">Last updated: June 2025</p>

        <Section title="1. What Are Cookies?">
          <p>
            Cookies are small text files stored on your device by your browser. They are widely
            used to make websites work correctly and to remember your preferences.
          </p>
        </Section>

        <Section title="2. Cookies We Use">
          <p>
            RentGear uses <strong>only one cookie</strong>, which is strictly necessary for the
            platform to function:
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm border border-gray-200 rounded-lg overflow-hidden">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold text-gray-700">Name</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-700">Purpose</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-700">Type</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-700">Duration</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-gray-100">
                  <td className="px-4 py-3 font-mono text-xs">refreshToken</td>
                  <td className="px-4 py-3">Keeps you logged in securely (HTTP-only, not accessible to JavaScript)</td>
                  <td className="px-4 py-3">Strictly Necessary</td>
                  <td className="px-4 py-3">7 days</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Section>

        <Section title="3. Cookies We Do NOT Use">
          <p>We do <strong>not</strong> use:</p>
          <ul className="list-disc pl-5 space-y-1 mt-2">
            <li>Analytics cookies (e.g. Google Analytics)</li>
            <li>Advertising or tracking cookies</li>
            <li>Social media tracking pixels</li>
            <li>Third-party profiling cookies</li>
          </ul>
        </Section>

        <Section title="4. Do We Need Your Consent?">
          <p>
            Under Indian law and general best practice, <strong>strictly necessary cookies</strong>{' '}
            do not require prior consent because they are essential for the service to function.
            The refresh token cookie falls into this category — without it, you cannot stay logged
            in. We therefore do not display a cookie consent banner, but we inform you of this
            cookie through this policy.
          </p>
          <p>
            If we ever add non-essential cookies (analytics, advertising), we will update this
            policy and implement a consent mechanism before setting those cookies.
          </p>
        </Section>

        <Section title="5. Third-Party Scripts">
          <p>
            The Razorpay checkout script (<code>checkout.razorpay.com</code>) is loaded on pages
            where payment is initiated. Razorpay may set its own cookies governed by{' '}
            <a
              href="https://razorpay.com/privacy/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary-500 hover:underline"
            >
              Razorpay's Privacy Policy
            </a>
            . No other third-party scripts are loaded.
          </p>
        </Section>

        <Section title="6. Managing Cookies">
          <p>
            You can control cookies through your browser settings. Blocking the refresh token
            cookie will prevent you from staying logged in, but the site will still be accessible
            in a logged-out state.
          </p>
          <p>
            Browser cookie guides:{' '}
            <a href="https://support.google.com/chrome/answer/95647" target="_blank" rel="noopener noreferrer" className="text-primary-500 hover:underline">Chrome</a>
            {' · '}
            <a href="https://support.mozilla.org/en-US/kb/cookies-information-websites-store-on-your-computer" target="_blank" rel="noopener noreferrer" className="text-primary-500 hover:underline">Firefox</a>
            {' · '}
            <a href="https://support.apple.com/en-in/guide/safari/sfri11471/mac" target="_blank" rel="noopener noreferrer" className="text-primary-500 hover:underline">Safari</a>
          </p>
        </Section>

        <Section title="7. Contact">
          <p>
            Questions about this policy? Email:{' '}
            <a
              href="mailto:23ce082.gunjan.panchasara@vvpedulink.ac.in"
              className="text-primary-500 hover:underline"
            >
              23ce082.gunjan.panchasara@vvpedulink.ac.in
            </a>
          </p>
        </Section>

        <div className="border-t border-gray-100 pt-6 mt-6 flex flex-wrap gap-4 text-sm text-gray-400">
          <Link to="/privacy-policy" className="hover:text-primary-500 transition-colors">Privacy Policy</Link>
          <Link to="/terms" className="hover:text-primary-500 transition-colors">Terms &amp; Conditions</Link>
          <Link to="/refund-policy" className="hover:text-primary-500 transition-colors">Refund Policy</Link>
        </div>
      </div>
    </div>
  </div>
);

export default CookiePolicyPage;
