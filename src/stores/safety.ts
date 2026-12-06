import { defineStore } from 'pinia';
import { api } from '../services/api';

/** The member's self-set break. While it runs, pick pages show a break screen instead of picks. */
export const useSafety = defineStore('safety', {
  state: () => ({ breakUntil: null as string | null, checked: false }),
  getters: { onBreak: (s) => Boolean(s.breakUntil && new Date(s.breakUntil) > new Date()) },
  actions: {
    async refresh() { try { const d = (await api.get('/me/safety')).data; this.breakUntil = d?.breakUntil || null; } catch { this.breakUntil = null; } this.checked = true; },
    set(v: string | null) { this.breakUntil = v; this.checked = true; },
    reset() { this.breakUntil = null; this.checked = false; }
  }
});
