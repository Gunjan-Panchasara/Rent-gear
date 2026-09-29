import React from 'react';
import { Link } from 'react-router-dom';

const Section = ({ title, children }) => (
  <div className="mb-8">
    <h2 className="text-xl font-bold text-gray-900 mb-3">{title}</h2>
    <div className="text-gray-600 space-y-3 leading-relaxed">{children}</div>
  </div>
);

const TermsPage = () => (
  <div className="min-h-screen bg-gray-50 py-12">
    <div className="max-w-3xl mx-auto px-4 sm:px-6">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 sm:p-12">
        <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Terms &amp; Conditions</h1>
        <p className="text-sm text-gray-400 mb-8">Last updated: June 2025</p>

        <p className="text-gray-600 mb-8 leading-relaxed">
          Please read these Terms &amp; Conditions ("Terms") carefully before using RentGear. By
          registering or using the platform, you agree to be bound by these Terms. If you do not
          agree, do not use the platform.
        </p>

        <Section title="1. About RentGear">
          <p>
            RentGear is a peer-to-peer (P2P) rental marketplace developed as a student Design
            Engineering project at V.V.P. Engineering College, Rajkot, Gujarat, India. The platform
            connects item owners ("Owners") with people who wish to rent items ("Renters"). RentGear
            is the platform operator and is <strong>not</strong> a party to any rental agreement
            between Owners and Renters.
          </p>
          <p>
            <strong>Important:</strong> This is a student prototype project. It is not a registered
            commercial entity. Use the platform accordingly.
          </p>
        </Section>

        <Section title="2. Eligibility">
          <ul className="list-disc pl-5 space-y-1">
            <li>You must be at least 18 years old to use RentGear.</li>
            <li>You must provide accurate registration information.</li>
            <li>You must complete email verification before transacting.</li>
            <li>One account per person. Creating multiple accounts is prohibited.</li>
          </ul>
        </Section>

        <Section title="3. User Accounts">
          <ul className="list-disc pl-5 space-y-1">
            <li>You are responsible for maintaining the confidentiality of your account credentials.</li>
            <li>You are responsible for all activity that occurs under your account.</li>
            <li>Notify us immediately of any unauthorised access.</li>
            <li>We reserve the right to suspend or terminate accounts that violate these Terms.</li>
          </ul>
        </Section>

        <Section title="4. Listing Items (Owners)">
          <ul className="list-disc pl-5 space-y-1">
            <li>You must own or have the legal right to rent out any item you list.</li>
            <li>Listings must be accurate, complete, and not misleading.</li>
            <li>Photos must be of the actual item and must be images you own or have rights to use.</li>
            <li>Prohibited items include: weapons, illegal goods, hazardous materials, counterfeit goods, and any item whose rental is prohibited by Indian law.</li>
            <li>You are responsible for the condition of the item at the time of handover.</li>
          </ul>
        </Section>

        <Section title="5. Renting Items (Renters)">
          <ul className="list-disc pl-5 space-y-1">
            <li>You must use rented items only for their intended, lawful purpose.</li>
            <li>You are responsible for returning items in the same condition as received, subject to normal wear and tear.</li>
            <li>You are liable for any damage, loss, or theft of the item during the rental period.</li>
            <li>You must return items by the agreed return date.</li>
          </ul>
        </Section>

        <Section title="6. Payments &amp; Escrow">
          <ul className="list-disc pl-5 space-y-1">
            <li>All payments are processed via Razorpay. RentGear does not store card or bank details.</li>
            <li>Rental fees are held in escrow and released to the Owner after successful return confirmation.</li>
            <li>A platform commission of up to 10% may be deducted from the rental fee.</li>
            <li>Security deposits, if applicable, are refunded after the Owner confirms the item is returned undamaged.</li>
          </ul>
        </Section>

        <Section title="7. Cancellations &amp; Refunds">
          <p>
            Please refer to our{' '}
            <Link to="/refund-policy" className="text-primary-500 hover:underline">
              Refund Policy
            </Link>{' '}
            for full details. In summary:
          </p>
          <ul className="list-disc pl-5 space-y-1 mt-2">
            <li>Cancellation before payment: no charge.</li>
            <li>Cancellation within 15 minutes of payment: full refund.</li>
            <li>Cancellation after the 15-minute window: no refund of rental fee.</li>
          </ul>
        </Section>

        <Section title="8. Reviews">
          <ul className="list-disc pl-5 space-y-1">
            <li>Reviews must be honest, based on genuine rental experience, and not defamatory.</li>
            <li>Fake, incentivised, or retaliatory reviews are prohibited and will be removed.</li>
            <li>Only users who have completed a rental transaction may leave a review for that transaction.</li>
          </ul>
        </Section>

        <Section title="9. Prohibited Conduct">
          <p>You must not:</p>
          <ul className="list-disc pl-5 space-y-1 mt-2">
            <li>Use the platform for any unlawful purpose.</li>
            <li>Harass, threaten, or abuse other users.</li>
            <li>Attempt to circumvent the platform's payment system.</li>
            <li>Scrape, copy, or reproduce platform content without permission.</li>
            <li>Introduce malware or attempt to compromise platform security.</li>
            <li>Impersonate another person or entity.</li>
          </ul>
        </Section>

        <Section title="10. Intellectual Property">
          <p>
            The RentGear name, logo, and platform code are the intellectual property of the project
            team. User-generated content (listings, photos) remains the property of the user who
            uploaded it. By uploading content, you grant RentGear a non-exclusive, royalty-free
            licence to display it on the platform.
          </p>
          <p className="mt-2">
            <strong>Image copyright:</strong> You must only upload images you own or have explicit
            permission to use. Do not upload copyrighted images from the internet.
          </p>
        </Section>

        <Section title="11. Limitation of Liability">
          <p>
            RentGear is a platform intermediary. To the maximum extent permitted by Indian law:
          </p>
          <ul className="list-disc pl-5 space-y-1 mt-2">
            <li>We are not liable for the condition, quality, or legality of listed items.</li>
            <li>We are not liable for disputes between Owners and Renters.</li>
            <li>We are not liable for indirect, incidental, or consequential damages.</li>
            <li>Our total liability shall not exceed the platform commission collected on the relevant transaction.</li>
          </ul>
          <p className="mt-3">
            As an intermediary under the <strong>IT Act 2000 (Section 79)</strong>, RentGear is not
            liable for third-party content provided it acts expeditiously to remove unlawful content
            upon notice.
          </p>
        </Section>

        <Section title="12. Dispute Resolution">
          <p>
            Users are encouraged to resolve disputes directly. If unresolved, you may raise a
            support ticket. These Terms are governed by the laws of India. Any disputes shall be
            subject to the exclusive jurisdiction of courts in Rajkot, Gujarat, India.
          </p>
        </Section>

        <Section title="13. Changes to Terms">
          <p>
            We may update these Terms. Material changes will be notified via email or in-app notice.
            Continued use after changes constitutes acceptance.
          </p>
        </Section>

        <Section title="14. Contact">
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
          <Link to="/privacy-policy" className="hover:text-primary-500 transition-colors">Privacy Policy</Link>
          <Link to="/cookie-policy" className="hover:text-primary-500 transition-colors">Cookie Policy</Link>
          <Link to="/refund-policy" className="hover:text-primary-500 transition-colors">Refund Policy</Link>
        </div>
      </div>
    </div>
  </div>
);

export default TermsPage;
