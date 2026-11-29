// A question to confirm an action, asked in a window of the site (components/AskHost.jsx) rather than the browser's.
// askConfirm(text) gives a promise of true (confirmed) or false. Without the window on the page, the browser's question.

let host = null;

/** AskHost hands over the function that opens its window (null when it leaves the page). */
export function setAskHost(fn) {
  host = fn;
}

/** Opens the question; { danger: true } styles the confirming button as a destructive action. */
export function askConfirm(text, { danger = false } = {}) {
  if (host) return host({ text, danger });
  return Promise.resolve(typeof window !== "undefined" ? window.confirm(text) : false);
}
