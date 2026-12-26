const DAY_MS = 86_400_000;

const CAST = {
  ribbon: ['sweeper', 'snail', 'mail'],
  carry: ['gremlin', 'storm', 'slime'],
  topics: ['librarian', 'token', 'guard', 'watch']
} as const;

const turn = <Name>(names: ReadonlyArray<Name>, day: number): Name => names[day % names.length];

/** Picks the background characters of the home page. They change once a day, so a cached page stays correct. */
export const castOfDay = (date: Date) => {
  const day = Math.floor(date.getTime() / DAY_MS);
  return { ribbon: turn(CAST.ribbon, day), carry: turn(CAST.carry, day), topics: turn(CAST.topics, day) };
};
