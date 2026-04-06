'use strict';

/**
 * Calculate the optimal rental amount based on duration-based pricing.
 * Applies weekly or monthly rates when they reduce the total cost.
 */
function calculateRentalAmount(pricePerDay, pricePerWeek, pricePerMonth, totalDays) {
  if (!pricePerWeek && !pricePerMonth) {
    return parseFloat((pricePerDay * totalDays).toFixed(2));
  }

  let totalAmount = 0;
  let remainingDays = totalDays;

  if (pricePerMonth && remainingDays >= 30) {
    const months = Math.floor(remainingDays / 30);
    totalAmount += months * pricePerMonth;
    remainingDays -= months * 30;
  }

  if (pricePerWeek && remainingDays >= 7) {
    const weeks = Math.floor(remainingDays / 7);
    totalAmount += weeks * pricePerWeek;
    remainingDays -= weeks * 7;
  }

  totalAmount += remainingDays * pricePerDay;

  return parseFloat(totalAmount.toFixed(2));
}

function calculatePlatformFee(rentalAmount, rate = 0.10) {
  return parseFloat((rentalAmount * rate).toFixed(2));
}

function calculateGST(platformFee, gstRate = 0.18) {
  return parseFloat((platformFee * gstRate).toFixed(2));
}

function calculateTotalAmount(rentalAmount, depositAmount, platformFee, insuranceFee, gst) {
  const total = rentalAmount + depositAmount + platformFee + insuranceFee + gst;
  return parseFloat(total.toFixed(2));
}

function calculateOwnerPayout(rentalAmount, platformFee) {
  return parseFloat((rentalAmount - platformFee).toFixed(2));
}

module.exports = {
  calculateRentalAmount,
  calculatePlatformFee,
  calculateGST,
  calculateTotalAmount,
  calculateOwnerPayout,
};
