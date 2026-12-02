/** Pure deterministic rules. Times use integer minutes on one fictional day. */
export function evaluateBooking({ start, end, now, blocked, bookings }) {
  if (!Number.isInteger(start) || !Number.isInteger(end) ||
      !Number.isInteger(now) || now < 0 || now > 1439 ||
      typeof blocked !== 'boolean' || !Array.isArray(bookings)) {
    return { isAvailable: false, reasonCode: 'INVALID' };
  }
  if (start < 0 || start >= end || end > 1440) {
    return { isAvailable: false, reasonCode: 'INVALID' };
  }
  if (start <= now) return { isAvailable: false, reasonCode: 'PAST' };
  if (end - start > 120) return { isAvailable: false, reasonCode: 'DURATION' };
  if (blocked) return { isAvailable: false, reasonCode: 'BLOCKED' };
  for (const booking of bookings) {
    if (!booking || !Number.isInteger(booking.start) || !Number.isInteger(booking.end) ||
        booking.start < 0 || booking.start >= booking.end || booking.end > 1440) {
      return { isAvailable: false, reasonCode: 'INVALID' };
    }
  }
  if (bookings.some(booking => start < booking.end && end > booking.start)) {
    return { isAvailable: false, reasonCode: 'OVERLAP' };
  }
  return { isAvailable: true, reasonCode: 'AVAILABLE' };
}

export function canBook(input) {
  return evaluateBooking(input).isAvailable;
}
