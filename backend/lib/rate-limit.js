/* A limit on how often one caller may do something, counted per key (an IP
   address) over a window of time.

   shortcut: the counts live in this server instance's memory, so each Vercel
   instance counts on its own and a restart forgets them. That stops one
   machine filling a form, not a spread-out attack; for that, add a Vercel
   Firewall rate-limit rule on POST /api/waitlist in the dashboard. */

const callsByKey = new Map();
// So the map can't grow without end under many different callers.
const MOST_KEYS_KEPT = 5000;

/* Counts this call for the key, and says whether it is over the limit: more
   than `limit` calls within the last `windowMilliseconds`. */
export function isOverLimit(key, limit, windowMilliseconds) {
  const now = Date.now();
  if (callsByKey.size > MOST_KEYS_KEPT) {
    callsByKey.clear();
  }
  const recent = (callsByKey.get(key) || []).filter(function (time) {
    return now - time < windowMilliseconds;
  });
  recent.push(now);
  callsByKey.set(key, recent);
  return recent.length > limit;
}

/* The caller's address as Vercel reports it (it sets this header itself, so
   a visitor can't choose it); the connection's address when it is missing. */
export function callerAddress(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return (req.socket && req.socket.remoteAddress) || "unknown";
}

/* Forgets every count. For the tests. */
export function forgetAllLimits() {
  callsByKey.clear();
}
