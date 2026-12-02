import { evaluateBooking } from './booking.mjs';
import { NOW, BOOKINGS } from './fixtures.mjs';
import { wholeMinutes } from './time.mjs';

export function checkRequest(rawStart, rawDuration, blocked) {
  const start = wholeMinutes(rawStart);
  const duration = wholeMinutes(rawDuration);
  return evaluateBooking({ start, end: start + duration, now: NOW, blocked, bookings: BOOKINGS });
}

export const MESSAGES = Object.freeze({
  AVAILABLE: 'The room is free for this interval.',
  OVERLAP: 'The request overlaps the existing booking.',
  BLOCKED: 'The room is marked as blocked.',
  INVALID: 'Enter whole minutes, a positive duration, and an interval within this day.',
  PAST: 'The start must be later than 09:00.',
  DURATION: 'Choose a duration of 120 minutes or less.',
});
