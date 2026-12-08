/**
 * Pitch maths for the live tracker. The free live feed has events (shots, corners, fouls, goals) but no ball
 * coordinates, so the ball position is ESTIMATED from the latest event. The home team attacks left to right.
 * Pitch units are metres: 105 long, 68 wide.
 */
export const PW = 105, PH = 68;

export interface FeedItem { id: string; clock: string; minute: number | null; kind: string; team: 'home' | 'away' | null; text: string; outcome?: string }
export interface Pt { x: number; y: number }

/** Small stable number 0..1 from a string, so the same event always lands in the same spot. */
export function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Where the ball most likely is for one feed item. `side` = the team who has the ball / took the action. */
export function ballFor(item: FeedItem, prev: Pt | null): Pt {
  const j = hash01(item.id + item.text);
  const j2 = hash01(item.text + item.id);
  const home = item.team === 'home';
  const atk = (depth: number) => (home ? PW - depth : depth); // depth metres from the goal line being attacked
  const own = (depth: number) => (home ? depth : PW - depth);
  switch (item.kind) {
    case 'goal': return { x: atk(1.5), y: 34 + (j - 0.5) * 6 };
    case 'shot': {
      const wide = item.outcome === 'missed' ? 0.5 : 0.25;
      return { x: atk(item.outcome === 'blocked' ? 14 + j * 6 : 9 + j * 9), y: 34 + (j2 - 0.5) * 40 * wide + (j2 - 0.5) * 8 };
    }
    case 'corner': return { x: atk(0.8), y: j < 0.5 ? 1.2 : PH - 1.2 };
    case 'freekick': return { x: atk(24 + j * 20), y: 10 + j2 * 48 };
    // A foul by a team is a free kick for the other side, near where the foul happened (their own half-ish).
    case 'foul': case 'card': return { x: own(28 + j * 22), y: 8 + j2 * 52 };
    case 'offside': return { x: atk(16 + j * 14), y: 10 + j2 * 48 };
    case 'kickoff': case 'halftime': case 'fulltime': return { x: PW / 2, y: PH / 2 };
    case 'sub': return prev || { x: PW / 2, y: PH / 2 };
    default: {
      if (!item.team) return prev || { x: PW / 2, y: PH / 2 };
      // Open play: the ball drifts a little toward the attacked goal of the team in possession.
      const base = prev ? prev.x : PW / 2;
      const target = home ? base + 8 + j * 10 : base - 8 - j * 10;
      return { x: clamp(target, 12, PW - 12), y: clamp((prev ? prev.y : 34) + (j2 - 0.5) * 24, 6, PH - 6) };
    }
  }
}

/** Short label for the part of the pitch the ball is in, from the viewpoint of the team attacking. */
export function zoneLabel(p: Pt, attacking: 'home' | 'away' | null): string {
  const dist = attacking === 'away' ? p.x : PW - p.x; // distance to the goal being attacked
  if (!attacking) return 'Midfield';
  if (dist < 16.5 && Math.abs(p.y - 34) < 20) return 'In the box';
  if (dist < 35) return 'Final third';
  if (dist < 70) return 'Midfield';
  return 'Own third';
}

export interface Bin { start: number; home: number; away: number }
const WEIGHT: Record<string, number> = { goal: 5, shot: 3, corner: 2, freekick: 1, offside: 0.6, foul: 0.5, card: 0.5 };

/** Attack momentum per 5-minute bin, built only from reported events. Fouls and cards count for the OTHER team. */
export function momentum(feed: FeedItem[], nowMinute: number): Bin[] {
  const last = Math.max(10, Math.ceil(Math.max(nowMinute, ...feed.map((f) => f.minute ?? 0)) / 5) * 5);
  const bins: Bin[] = Array.from({ length: last / 5 }, (_, i) => ({ start: i * 5, home: 0, away: 0 }));
  for (const f of feed) {
    const w = WEIGHT[f.kind]; if (!w || f.minute == null || !f.team) continue;
    const beneficiary = f.kind === 'foul' || f.kind === 'card' ? (f.team === 'home' ? 'away' : 'home') : f.team;
    const b = bins[Math.min(bins.length - 1, Math.floor(f.minute / 5))];
    b[beneficiary] += w;
  }
  return bins;
}

/** Share of recent pressure (last `windowMin` minutes) per side, 0..1 for home. 0.5 when nothing has happened. */
export function pressure(feed: FeedItem[], nowMinute: number, windowMin = 10): number {
  let h = 0, a = 0;
  for (const f of feed) {
    const w = WEIGHT[f.kind]; if (!w || f.minute == null || !f.team || nowMinute - f.minute > windowMin) continue;
    const beneficiary = f.kind === 'foul' || f.kind === 'card' ? (f.team === 'home' ? 'away' : 'home') : f.team;
    const decay = 1 - (nowMinute - f.minute) / (windowMin * 1.4);
    if (beneficiary === 'home') h += w * decay; else a += w * decay;
  }
  // A small prior keeps one early shot from reading as 100% / 0%.
  return h + a === 0 ? 0.5 : (h + 1.5) / (h + a + 3);
}

/** Formation "4-3-3" + 11 players ordered by formation place -> pitch coordinates for the home side (attacks right). */
export function formationPoints(formation: string, count: number): Pt[] {
  const rows = (formation.match(/\d+/g) || []).map(Number);
  const layout = rows.reduce((a, b) => a + b, 0) === count - 1 ? rows : [4, 4, 2];
  const pts: Pt[] = [{ x: 5, y: 34 }];
  const cols = layout.length;
  layout.forEach((n, r) => {
    const x = lerp(20, 44 + (cols > 3 ? 0 : 6), cols === 1 ? 0 : r / (cols - 1));
    for (let i = 0; i < n; i++) pts.push({ x: x + (r === cols - 1 ? 4 : 0), y: n === 1 ? 34 : lerp(9, PH - 9, i / (n - 1)) });
  });
  return pts.slice(0, count);
}
