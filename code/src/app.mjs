import { BOOKINGS, NOW, ROOM } from './fixtures.mjs';
import { checkRequest, MESSAGES } from './request.mjs';
import { timeLabel } from './time.mjs';

const form = document.querySelector('form');
const result = document.querySelector('#result');
const { start, duration, blocked } = form.elements;
const displayTime = (value) => timeLabel(String(value));
document.querySelector('#room').textContent = ROOM;
document.querySelector('#clock').textContent = displayTime(NOW) + ' · fixed sample day';
document.querySelector('#bookings').textContent = BOOKINGS
  .map((booking) => displayTime(booking.start) + '–' + displayTime(booking.end))
  .join(', ');

function reset() {
  document.querySelector('#start-hint').textContent = timeLabel(start.value);
  result.className = 'result';
  result.textContent = 'Choose a time and check availability.';
  delete result.dataset.available;
  delete result.dataset.reasonCode;
}

form.addEventListener('input', reset);
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const { isAvailable, reasonCode } = checkRequest(start.value, duration.value, blocked.checked);
  result.className = 'result ' + (isAvailable ? 'available' : 'unavailable');
  result.dataset.available = String(isAvailable);
  result.dataset.reasonCode = reasonCode;
  result.textContent = (isAvailable ? 'Available' : 'Unavailable') + ' — ' + MESSAGES[reasonCode];
});
reset();
document.querySelector('#request-fields').disabled = false;
