export type Interval = [number, number];

/** Joins overlapping or touching intervals. */
export function mergeIntervals(list: Interval[]): Interval[] {
  const sorted = [...list].sort((a, b) => a[0] - b[0]);
  const out: Interval[] = [];
  for (const [a, b] of sorted) {
    const last = out[out.length - 1];
    if (last && a <= last[1]) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out;
}

/** What is left of [from, to] after cutting out the holes. */
export function cutIntervals(from: number, to: number, holes: Interval[]): Interval[] {
  const out: Interval[] = [];
  let cursor = from;
  for (const [a, b] of mergeIntervals(holes)) {
    if (b <= cursor || a >= to) continue;
    if (a > cursor) out.push([cursor, a]);
    cursor = Math.max(cursor, b);
  }
  if (cursor < to) out.push([cursor, to]);
  return out;
}
