import { defineStore } from 'pinia';
import { api } from '../services/api';

/** Teams and competitions the member follows; used for stars on match lists and pick alerts. */
export const useFavorites = defineStore('favorites', {
  state: () => ({ teams: [] as any[], leagues: [] as any[], loaded: false, loading: null as Promise<void> | null }),
  getters: {
    isTeam: (s) => (id?: string) => Boolean(id && s.teams.some((t) => String(t._id) === String(id))),
    isLeague: (s) => (id?: string) => Boolean(id && s.leagues.some((l) => String(l._id) === String(id)))
  },
  actions: {
    async load(force = false) {
      if ((this.loaded && !force) || this.loading) return this.loading || undefined;
      this.loading = api.get('/me/favorites').then((r: any) => { this.teams = r.data?.teams || []; this.leagues = r.data?.leagues || []; this.loaded = true; }).catch(() => {}).finally(() => { this.loading = null; });
      return this.loading;
    },
    async toggle(type: 'team' | 'league', item: { _id: string; name?: string; logo?: string }) {
      const list = type === 'team' ? 'teams' : 'leagues';
      const on = !this[list].some((x: any) => String(x._id) === String(item._id));
      this[list] = on ? [...this[list], item] : this[list].filter((x: any) => String(x._id) !== String(item._id));
      try { await api.post('/me/favorites', { type, id: item._id, on }); return on; }
      catch (e) { await this.load(true); throw e; }
    }
  }
});
