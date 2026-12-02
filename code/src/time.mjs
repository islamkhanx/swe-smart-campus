/** Interpret whole minutes consistently in the check and the live clock hint. */
export function wholeMinutes(input) {
  if (typeof input === 'number') return Number.isSafeInteger(input) ? input : NaN;
  if (typeof input !== 'string') return NaN;
  const text = input.trim();
  if (text.length > 12 || !/^[+-]?\d+$/.test(text)) return NaN;
  return Number(text);
}

export function timeLabel(raw) {
  if (raw.trim() === '') return 'Enter a time';
  const minutes = wholeMinutes(raw);
  if (!Number.isInteger(minutes) || minutes < 0 || minutes > 1440) return 'Use whole minutes, 0–1440';
  return String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
}
