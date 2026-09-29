import React from 'react';
import { Link } from 'react-router-dom';

const Section = ({ title, children }) => (
  <div className="mb-8">
    <h2 className="text-xl font-bold text-gray-900 mb-3">{title}</h2>
    <div className="text-gray-600 space-y-3 leading-relaxed">{children}</div>
  </div>
);

const RefundPolicyPage = () => (
  <div className="min-h-screen bg-gray-50 py-12">
    <div className="max-w-3xl mx-auto px-4 sm:px-6">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 sm:p-12">
        <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Refund Policy</h1>
        <p className="text-sm text-gray-400 mb-8">Last updated: June 2025</p>

        <p className="text-gray-600 mb-8 leading-relaxed">
          RentGear uses an escrow payment model via Razorpay. Funds are held securely and released
          only after a successful rental. This policy explains when and how refunds are issued.
        </p>

        <Section title="1. Cancellation Before Payment">
          <p>
            If a Renter cancels a rental request <strong>before making payment</strong>, no charge
            is applied. The rental request is simply cancelled at no cost.
          </p>
        </Section>

        <Section title="2. Cancellation Within 15-Minute Window">
          <p>
            After payment is made, a <strong>15-minute cancellation window</strong> opens. If the
            Renter cancels within this window:
          </p>
          <ul className="list-disc pl-5 space-y-1 mt-2">
            <li>A <strong>full refund</strong> of the rental fee is issued.</li>
            <li>The refund is processed via Razorpay to the original payment method.</li>
            <li>Refunds typically appear within <strong>5–7 business days</strong>, depending on your bank.</li>
          </ul>
        </Section>

        <Section title="3. Cancellation After 15-Minute Window">
          <p>
            Once the 15-minute window has closed and the Owner has confirmed pickup, cancellation
            is <strong>not permitted</strong> and no refund of the rental fee is issued.
          </p>
          <p>
            If there is a genuine dispute (e.g. item not as described, item not available), please
            raise a{' '}
            <Link to="/support" className="text-primary-500 hover:underline">
              support ticket
            </Link>{' '}
            and we will review the case.
          </p>
        </Section>

        <Section title="4. Security Deposit Refunds">
          <p>
            If a security deposit was collected as part of the rental:
          </p>
          <ul className="list-disc pl-5 space-y-1 mt-2">
            <li>The deposit is refunded in full if the item is returned undamaged and on time.</li>
            <li>The Owner may raise a damage claim via a support ticket before the deposit is released.</li>
            <li>If a damage claim is upheld, the deposit (or part of it) may be retained to cover repair costs.</li>
          </ul>
        </Section>

        <Section title="5. Owner Cancellations">
          <p>
            If an Owner cancels an accepted rental after the Renter has paid:
          </p>
          <ul className="list-disc pl-5 space-y-1 mt-2">
            <li>The Renter receives a <strong>full refund</strong> of all amounts paid.</li>
            <li>Repeated Owner cancellations may result in account suspension.</li>
          </ul>
        </Section>

        <Section title="6. Refund Processing">
          <ul className="list-disc pl-5 space-y-1">
            <li>All refunds are processed through Razorpay to the original payment method.</li>
            <li>RentGear does not issue cash refunds.</li>
            <li>Processing time: <strong>5–7 business days</strong> for cards; up to <strong>3 business days</strong> for UPI/net banking.</li>
            <li>RentGear is not responsible for delays caused by your bank or payment provider.</li>
          </ul>
        </Section>

        <Section title="7. Disputes">
          <p>
            For any refund dispute, raise a support ticket within <strong>48 hours</strong> of the
            rental end date. We will review and respond within 5 business days.
          </p>
          <p>
            Contact:{' '}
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
          <Link to="/privacy-policy" className="hover:text-primary-500 transition-colors">Privacy Policy</Link>
          <Link to="/cookie-policy" className="hover:text-primary-500 transition-colors">Cookie Policy</Link>
        </div>
      </div>
    </div>
  </div>
);

export default RefundPolicyPage;
