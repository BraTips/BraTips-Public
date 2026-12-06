import { defineStore } from 'pinia';

/** The bet slip: picks a member is combining into an accumulator. Kept in the browser between visits. */
export type SlipLeg = { _id: string; prediction: string; odds: number; home: string; away: string; league?: string; kickoff?: string; matchKey: string };
const KEY = 'bratips-slip';
const load = (): SlipLeg[] => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.slice(0, 20) : []; } catch { return []; } };
const save = (legs: SlipLeg[]) => { try { localStorage.setItem(KEY, JSON.stringify(legs)); } catch { /* private mode */ } };

export const useSlip = defineStore('slip', {
  state: () => ({ legs: load() as SlipLeg[], open: false, stake: 10 }),
  getters: {
    count: (s) => s.legs.length,
    combinedOdds: (s) => Math.round(s.legs.reduce((m, l) => m * (Number(l.odds) || 1), 1) * 100) / 100,
    has: (s) => (id: string) => s.legs.some((l) => l._id === id)
  },
  actions: {
    /** Adds a pick, replacing any other pick from the same match (one pick per match in an accumulator). */
    toggle(leg: SlipLeg) {
      if (this.legs.some((l) => l._id === leg._id)) this.legs = this.legs.filter((l) => l._id !== leg._id);
      else if (this.legs.length < 20) this.legs = [...this.legs.filter((l) => l.matchKey !== leg.matchKey), leg];
      save(this.legs);
    },
    remove(id: string) { this.legs = this.legs.filter((l) => l._id !== id); save(this.legs); },
    clear() { this.legs = []; save(this.legs); },
    /** Drops picks whose match has started, so a saved slip never holds closed picks. */
    prune() { const now = Date.now(); const before = this.legs.length; this.legs = this.legs.filter((l) => !l.kickoff || new Date(l.kickoff).getTime() > now); if (this.legs.length !== before) save(this.legs); }
  }
});

/** Builds a slip leg from a prediction as the API returns it. */
export function legFromPrediction(p: any): SlipLeg {
  const m = p.matchId || {}, g = p.gameId || null;
  const [fh, fa] = String(p.fixture || '').split(' vs ');
  return {
    _id: String(p._id), prediction: p.prediction, odds: Number(p.odds),
    home: g?.home?.name || m.homeTeamId?.name || fh || 'Home', away: g?.away?.name || m.awayTeamId?.name || fa || 'Away',
    league: p.league || m.leagueId?.name || g?.league, kickoff: g?.kickoff || m.kickoff, matchKey: String(g?._id || m._id || p.fixture || p._id)
  };
}
