const DAY_MS = 86_400_000;

const VISITORS = ['sweeper', 'snail', 'mail'] as const;

/** Picks the background character of the home page. It changes once a day, so a cached page stays correct. */
export const visitorOfDay = (date: Date) => VISITORS[Math.floor(date.getTime() / DAY_MS) % VISITORS.length];
