import React from 'react';
import { CurrencyRupeeIcon, ShieldCheckIcon, InformationCircleIcon } from '@heroicons/react/24/outline';

const PLATFORM_COMMISSION_RATE = 0.10;
const INSURANCE_TAX_RATE = 0.18; // GST

function PriceBreakdown({ item, rentalDays = 1, includeInsurance = false }) {
  if (!item) return null;

  const { pricePerDay, pricePerWeek, pricePerMonth, depositAmount, insurancePricePerDay } = item;

  // Determine the best rate to use based on rental duration
  let baseRentalCost;
  let rateDescription;

  if (rentalDays >= 30 && pricePerMonth) {
    const fullMonths = Math.floor(rentalDays / 30);
    const remainingDays = rentalDays % 30;
    baseRentalCost = fullMonths * pricePerMonth + remainingDays * pricePerDay;
    rateDescription = `${fullMonths} month(s)${remainingDays > 0 ? ` + ${remainingDays} day(s)` : ''}`;
  } else if (rentalDays >= 7 && pricePerWeek) {
    const fullWeeks = Math.floor(rentalDays / 7);
    const remainingDays = rentalDays % 7;
    baseRentalCost = fullWeeks * pricePerWeek + remainingDays * pricePerDay;
    rateDescription = `${fullWeeks} week(s)${remainingDays > 0 ? ` + ${remainingDays} day(s)` : ''}`;
  } else {
    baseRentalCost = rentalDays * pricePerDay;
    rateDescription = `${rentalDays} day(s) × ₹${pricePerDay}/day`;
  }

  const platformFee = Math.round(baseRentalCost * PLATFORM_COMMISSION_RATE);
  const insuranceCost = includeInsurance && insurancePricePerDay
    ? Math.round(rentalDays * insurancePricePerDay)
    : 0;
  const insuranceTax = includeInsurance ? Math.round(insuranceCost * INSURANCE_TAX_RATE) : 0;
  const totalAmount = baseRentalCost + platformFee + insuranceCost + insuranceTax;

  return (
    <div className="bg-gray-50 rounded-xl p-4 space-y-3">
      <h3 className="font-semibold text-gray-900 flex items-center gap-2">
        <CurrencyRupeeIcon className="w-5 h-5 text-indigo-600" />
        Price Breakdown
      </h3>

      <div className="space-y-2 text-sm">
        <div className="flex justify-between text-gray-700">
          <span>Rental ({rateDescription})</span>
          <span>₹{baseRentalCost.toLocaleString('en-IN')}</span>
        </div>

        <div className="flex justify-between text-gray-500">
          <span className="flex items-center gap-1">
            Platform fee (10%)
            <InformationCircleIcon className="w-3.5 h-3.5" title="Platform service fee" />
          </span>
          <span>₹{platformFee.toLocaleString('en-IN')}</span>
        </div>

        {includeInsurance && insurancePricePerDay > 0 && (
          <>
            <div className="flex justify-between text-emerald-700">
              <span className="flex items-center gap-1">
                <ShieldCheckIcon className="w-3.5 h-3.5" />
                Insurance ({rentalDays} day{rentalDays > 1 ? 's' : ''} × ₹{insurancePricePerDay}/day)
              </span>
              <span>₹{insuranceCost.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-gray-500">
              <span>GST on insurance (18%)</span>
              <span>₹{insuranceTax.toLocaleString('en-IN')}</span>
            </div>
          </>
        )}

        {depositAmount > 0 && (
          <div className="flex justify-between text-blue-700 pt-1 border-t border-gray-200">
            <span>Security deposit (refundable)</span>
            <span>₹{depositAmount.toLocaleString('en-IN')}</span>
          </div>
        )}

        <div className="flex justify-between font-bold text-gray-900 pt-2 border-t border-gray-200 text-base">
          <span>Total</span>
          <span className="text-indigo-600">₹{totalAmount.toLocaleString('en-IN')}</span>
        </div>
        {depositAmount > 0 && (
          <p className="text-xs text-gray-400">
            * Security deposit of ₹{depositAmount.toLocaleString('en-IN')} will be held in escrow and refunded after item return
          </p>
        )}
      </div>
    </div>
  );
}

export default PriceBreakdown;
