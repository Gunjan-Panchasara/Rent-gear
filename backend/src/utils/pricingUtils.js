'use strict';

const PLATFORM_FEE_RATE = parseFloat(process.env.PLATFORM_COMMISSION_RATE) || 0.10;
const INSURANCE_FEE_RATE = 0.15;
const GST_RATE = 0.18;

/**
 * Calculate the optimal rental amount based on duration-based pricing.
 * Applies weekly or monthly rates when they reduce the total cost.
 */
function calculateRentalAmount(pricePerDay, pricePerWeek, pricePerMonth, totalDays) {
  const days = Math.max(0, Math.ceil(Number(totalDays) || 0));
  const dailyRate = Number(pricePerDay) || 0;
  const weeklyRate = Number(pricePerWeek) > 0 ? Number(pricePerWeek) : null;
  const monthlyRate = Number(pricePerMonth) > 0 ? Number(pricePerMonth) : null;

  // Each tier is a cap: e.g. a six-day rental can never cost more than a
  // weekly tier. Dynamic programming also chooses the least expensive mix of
  // daily, weekly, and monthly caps for longer rentals.
  const bestAmount = Array(days + 1).fill(Infinity);
  bestAmount[0] = 0;
  for (let day = 1; day <= days; day += 1) {
    bestAmount[day] = bestAmount[day - 1] + dailyRate;
    if (weeklyRate !== null) {
      bestAmount[day] = Math.min(bestAmount[day], bestAmount[Math.max(0, day - 7)] + weeklyRate);
    }
    if (monthlyRate !== null) {
      bestAmount[day] = Math.min(bestAmount[day], bestAmount[Math.max(0, day - 30)] + monthlyRate);
    }
  }

  return parseFloat(bestAmount[days].toFixed(2));
}

function calculatePlatformFee(rentalAmount, rate = PLATFORM_FEE_RATE) {
  return parseFloat((rentalAmount * rate).toFixed(2));
}

function calculateInsuranceFee(rentalAmount, hasInsurance, rate = INSURANCE_FEE_RATE) {
  if (!hasInsurance) return 0;
  return parseFloat((rentalAmount * rate).toFixed(2));
}

/**
 * GST is applied only on (Platform Fee + Insurance Fee) per business rules.
 */
function calculateGST(platformFee, insuranceFee = 0, gstRate = GST_RATE) {
  return parseFloat(((platformFee + insuranceFee) * gstRate).toFixed(2));
}

/**
 * Full price breakdown for a rental.
 * Total = Rental Price + Deposit + Platform Fee + Insurance Fee + GST
 * GST is only applied on (Platform Fee + Insurance Fee).
 */
function calculatePriceBreakdown(rentalAmount, depositAmount, hasInsurance) {
  const platformFee = calculatePlatformFee(rentalAmount);
  const insuranceFee = calculateInsuranceFee(rentalAmount, hasInsurance);
  const gst = calculateGST(platformFee, insuranceFee);
  const totalAmount = parseFloat(
    (rentalAmount + depositAmount + platformFee + insuranceFee + gst).toFixed(2)
  );

  return {
    rentalAmount,
    depositAmount,
    platformFee,
    insuranceFee,
    gst,
    totalAmount,
  };
}

function calculateTotalAmount(rentalAmount, depositAmount, platformFee, insuranceFee, gst) {
  const total = rentalAmount + depositAmount + platformFee + insuranceFee + gst;
  return parseFloat(total.toFixed(2));
}

function calculateOwnerPayout(rentalAmount) {
  return parseFloat(rentalAmount.toFixed(2));
}

module.exports = {
  calculateRentalAmount,
  calculatePlatformFee,
  calculateInsuranceFee,
  calculateGST,
  calculatePriceBreakdown,
  calculateTotalAmount,
  calculateOwnerPayout,
  PLATFORM_FEE_RATE,
  INSURANCE_FEE_RATE,
  GST_RATE,
};
