/** Case-insensitive exact match of a project directory name. */
export function namesMatch(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase();
}

/** Subsequence fuzzy score: substring wins, then subsequence. -1 = no match. */
export function fuzzyScore(query: string, candidate: string): number {
  const q = query.toLowerCase();
  const c = candidate.toLowerCase();
  const idx = c.indexOf(q);
  if (idx !== -1) return 1000 - idx - c.length * 0.001;
  let qi = 0;
  for (let ci = 0; ci < c.length && qi < q.length; ci++) if (c[ci] === q[qi]) qi++;
  if (qi === q.length) return 500 - c.length * 0.001;
  return -1;
}