// Business rules of Kezek. Functions only, no page code.
const MINUTES_PER_PERSON = 10;
const LONG_QUEUE_LIMIT = 10;

// Next ticket number: 1, 2, 3...
function nextNumber(tickets) {
  return tickets.reduce((max, t) => Math.max(max, t.number), 0) + 1;
}

// Waiting people in order: elderly and pregnant first, then by ticket number
function waitingQueue(tickets) {
  return tickets
    .filter((t) => t.status === "Waiting")
    .sort((a, b) => Number(b.priority) - Number(a.priority) || a.number - b.number);
}

// Wait time = people before you x 10 minutes
function waitMinutes(peopleBefore) {
  return peopleBefore * MINUTES_PER_PERSON;
}

// Red banner when more than 10 people are waiting
function isLongQueue(tickets) {
  return waitingQueue(tickets).length > LONG_QUEUE_LIMIT;
}

// Returns an error text, or an empty string if the form is correct
function validateTicket(name, service) {
  if (!name.trim()) return "Please enter your name.";
  if (!service) return "Please choose a service.";
  return "";
}
