<template>
  <div class="pro-page">
    <div class="wrap">
      <header class="bt-page-head mx-head">
        <div>
          <h1>Matches</h1>
          <p>Live scores, prices and our pick for every game, grouped by competition.</p>
        </div>
        <span v-if="counts.live" class="bt-chip live mx-live-chip"><i class="bt-live-dot"></i>{{ counts.live }} live now</span>
      </header>

      <nav class="mx-days" aria-label="Choose a day" ref="daysEl">
        <button v-for="d in days" :key="d.iso" type="button" :class="{ active: d.iso === date, today: d.offset === 0 }" :aria-current="d.iso === date ? 'date' : undefined" @click="setQuery({ date: d.offset === 0 ? '' : d.iso })">
          <span>{{ d.label }}</span><b>{{ d.day }}</b>
        </button>
      </nav>

      <div class="mx-toolbar" ref="anchor">
        <div class="bt-segment" role="tablist" aria-label="Match status">
          <button v-for="s in statuses" :key="s.v" type="button" role="tab" :aria-selected="status === s.v" :class="{ active: status === s.v }" @click="setQuery({ status: s.v === 'all' ? '' : s.v })">
            <i v-if="s.v === 'live' && counts.live" class="bt-live-dot"></i>{{ s.l }} <span class="mx-count">{{ counts[s.v] ?? 0 }}</span>
          </button>
        </div>
        <label class="mx-search">
          <span class="sr-only">Search team or competition</span>
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          <input v-model="searchInput" type="search" placeholder="Search team or competition" @keydown.enter="applySearch" @search="applySearch" />
        </label>
        <label class="mx-league">
          <span class="sr-only">Competition</span>
          <select :value="league" @change="setQuery({ league: ($event.target as HTMLSelectElement).value })">
            <option value="">All competitions</option>
            <option v-for="l in leagues" :key="l._id" :value="l._id">{{ l.name }} ({{ l.n }})</option>
          </select>
        </label>
      </div>

      <section v-if="showOther" class="mx-other" aria-label="Live in other sports">
        <header><b>Basketball, American football and baseball</b><small>{{ otherLive.some((g) => g.status === 'live') ? 'Live now' : 'Just finished' }}</small></header>
        <div class="mx-other-grid">
          <RouterLink v-for="g in otherLive" :key="g._id" :to="`/sports/${g.sport}/games/${g._id}`" class="mx-og" :class="{ live: g.status === 'live' }">
            <span class="mx-og-top"><em>{{ sportLabel(g.sport) }}</em><span v-if="g.status === 'live'" class="mx-og-live"><i class="bt-live-dot"></i>Live</span><span v-else>Final</span></span>
            <span class="mx-og-team"><span>{{ g.away?.abbr || g.away?.name }}</span><b class="num">{{ g.awayScore ?? 0 }}</b></span>
            <span class="mx-og-team"><span>{{ g.home?.abbr || g.home?.name }}</span><b class="num">{{ g.homeScore ?? 0 }}</b></span>
            <span class="mx-og-cta">{{ g.status === 'live' ? 'Open live tracker' : 'View recap' }} →</span>
          </RouterLink>
        </div>
      </section>

      <div v-if="loading && !rows.length" class="mx-groups">
        <section v-for="g in 2" :key="g" class="mx-group">
          <div class="mx-group-head"><span class="bt-skel" style="width:180px;height:16px"></span></div>
          <div v-for="i in 4" :key="i" class="mx-row"><span class="bt-skel" style="width:40px"></span><span class="bt-skel" style="width:70%;height:30px"></span><span class="bt-skel mx-hide-sm" style="width:150px;height:30px"></span><span class="bt-skel mx-hide-sm" style="width:120px"></span></div>
        </section>
      </div>
      <div v-else-if="error && !rows.length" class="bt-list bt-empty"><b>Couldn't load matches</b>{{ error }}<div style="margin-top:12px"><button class="ghost" type="button" @click="load()">Try again</button></div></div>
      <div v-else-if="!rows.length" class="bt-list bt-empty">
        <b>{{ status === 'live' ? 'No live matches right now' : search ? 'No matches found' : 'No matches on this day' }}</b>
        {{ status === 'live' ? 'Live games appear here automatically when they kick off.' : search ? 'Try another team or competition name.' : 'Pick another day above.' }}
      </div>
      <div v-else class="mx-groups" :class="{ refreshing: loading }">
        <section v-for="g in groups" :key="g.id" class="mx-group">
          <header class="mx-group-head">
            <span class="mx-league-logo"><img v-if="g.logo" :src="g.logo" alt="" loading="lazy" /></span>
            <span class="mx-group-name"><b>{{ g.name }}</b><small v-if="g.country">{{ g.country }}</small></span>
            <button v-if="auth.isLoggedIn && g.id !== 'other'" type="button" class="mx-star" :class="{ on: favs.isLeague(g.id) }" :aria-pressed="favs.isLeague(g.id)" :aria-label="favs.isLeague(g.id) ? `Stop following ${g.name}` : `Follow ${g.name}`" @click="toggleFav('league', { _id: g.id, name: g.name, logo: g.logo })">
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>
            </button>
            <span class="mx-group-count">{{ g.matches.length }}</span>
          </header>
          <div class="mx-cols mx-hide-sm" aria-hidden="true"><span></span><span></span><span class="mx-cols-odds"><i>1</i><i>X</i><i>2</i></span><span>Our pick</span></div>
          <RouterLink v-for="m in g.matches" :key="m._id" :to="`/matches/${m._id}`" class="mx-row" :class="{ 'is-live': m.status === 'live' }">
            <span class="mx-time" :class="m.status">
              <template v-if="m.status === 'live'"><i class="bt-live-dot"></i>Live</template>
              <template v-else-if="m.status === 'finished'">FT</template>
              <template v-else-if="m.status === 'postponed'">PPD</template>
              <template v-else>{{ clock(m.kickoff) }}</template>
            </span>
            <span class="mx-teams">
              <span class="mx-team" :class="teamClass(m, 'home')"><TeamLogo :src="m.homeTeamId?.logo" :name="m.homeTeamId?.name" size="xs" /><b>{{ m.homeTeamId?.name }}</b><i v-if="favs.isTeam(m.homeTeamId?._id)" class="mx-fav" aria-label="Following"></i><em v-if="m.status !== 'scheduled' && m.status !== 'postponed'" class="num">{{ m.homeScore }}</em></span>
              <span class="mx-team" :class="teamClass(m, 'away')"><TeamLogo :src="m.awayTeamId?.logo" :name="m.awayTeamId?.name" size="xs" /><b>{{ m.awayTeamId?.name }}</b><i v-if="favs.isTeam(m.awayTeamId?._id)" class="mx-fav" aria-label="Following"></i><em v-if="m.status !== 'scheduled' && m.status !== 'postponed'" class="num">{{ m.awayScore }}</em></span>
            </span>
            <span class="mx-odds mx-hide-sm">
              <template v-if="m.odds">
                <span v-for="k in (['home', 'draw', 'away'] as const)" :key="k" :class="['mx-odd', oddMove(m.odds, k), { fav: isFav(m.odds, k) }]">{{ m.odds[k] ? m.odds[k].toFixed(2) : '–' }}</span>
              </template>
              <span v-else class="mx-odds-none">No prices</span>
            </span>
            <span class="mx-pick">
              <template v-if="m.pick">
                <span class="mx-pick-tag">
                  <template v-if="!m.pick.locked">
                    <span v-if="m.pick.isPremium" class="bt-chip premium">Premium</span>
                    <span v-else-if="m.pick.aiControlled" class="bt-chip ai">AI pick</span>
                    <span v-else class="bt-chip">Pick</span>
                  </template>
                  <span v-if="m.pick.status === 'won'" class="bt-chip won">Won</span>
                  <span v-else-if="m.pick.status === 'lost'" class="bt-chip lost">Lost</span>
                </span>
                <LockedPick v-if="m.pick.locked" />
                <span v-else class="mx-pick-text">{{ m.pick.prediction }} <b class="num">{{ Number(m.pick.odds || 0).toFixed(2) }}</b></span>
              </template>
              <span v-else class="mx-pick-none">{{ m.status === 'scheduled' ? 'Pick not published yet' : 'No pick for this match' }}</span>
            </span>
            <svg class="mx-chev mx-hide-sm" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </RouterLink>
        </section>
      </div>

      <Pagination :page="page" :pages="pages" :total="total" :per-page="perPage" @change="goPage" />
      <p v-if="updatedAt" class="mx-updated">Updated {{ updatedAt }}. {{ autoText }}</p>
    </div>
    <ChannelsStrip />
</div>
</template>

<script setup lang="ts">
import ChannelsStrip from '../components/ChannelsStrip.vue';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { api } from '../services/api';
import TeamLogo from '../components/TeamLogo.vue';
import LockedPick from '../components/LockedPick.vue';
import { sportLabel } from '../utils/sports';
import Pagination from '../components/Pagination.vue';
import { scrollToList } from '../composables/pagination';
import { useAuth } from '../stores/auth';
import { useFavorites } from '../stores/favorites';
import { useToast } from '../composables/feedback';

const route = useRoute(), router = useRouter(), auth = useAuth(), favs = useFavorites(), { show: toast } = useToast();
if (auth.isLoggedIn) favs.load();
async function toggleFav(type: 'team' | 'league', item: any) {
  try { const on = await favs.toggle(type, item); toast(on ? `Following ${item.name}. We'll alert you when picks are published.` : `Stopped following ${item.name}.`, 'success', 'Following'); }
  catch (e: any) { toast(e?.message || 'Could not update.', 'error', 'Following'); }
}
const perPage = 40;
const statuses = [{ v: 'all', l: 'All' }, { v: 'live', l: 'Live' }, { v: 'scheduled', l: 'Upcoming' }, { v: 'finished', l: 'Results' }] as const;

const iso = (d: Date) => d.toISOString().slice(0, 10);
const todayIso = iso(new Date());
const date = computed(() => (typeof route.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(route.query.date) ? route.query.date : todayIso));
const status = computed(() => (statuses.some((s) => s.v === route.query.status) ? String(route.query.status) : 'all'));
const league = computed(() => (typeof route.query.league === 'string' ? route.query.league : ''));
const search = computed(() => (typeof route.query.q === 'string' ? route.query.q : ''));
const page = computed(() => Math.max(1, Number(route.query.page) || 1));
const searchInput = ref(search.value);

const days = computed(() => Array.from({ length: 10 }, (_, i) => {
  const offset = i - 3; const d = new Date(); d.setUTCDate(d.getUTCDate() + offset);
  const label = offset === 0 ? 'Today' : offset === -1 ? 'Yesterday' : offset === 1 ? 'Tomorrow' : d.toLocaleDateString(undefined, { weekday: 'short', timeZone: 'UTC' });
  return { iso: iso(d), offset, label, day: d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' }) };
}));

const rows = ref<any[]>([]), leagues = ref<any[]>([]), counts = ref<Record<string, number>>({ all: 0, live: 0, scheduled: 0, finished: 0 });
const total = ref(0), pages = ref(1), loading = ref(true), error = ref(''), updatedAt = ref('');
const anchor = ref<HTMLElement | null>(null), daysEl = ref<HTMLElement | null>(null);

const groups = computed(() => {
  const map = new Map<string, any>();
  for (const m of rows.value) {
    const id = String(m.leagueId?._id || 'other');
    if (!map.has(id)) map.set(id, { id, name: m.leagueId?.name || 'Other', country: m.leagueId?.country, logo: m.leagueId?.logo, matches: [], live: 0 });
    const g = map.get(id); g.matches.push(m); if (m.status === 'live') g.live++;
  }
  // Competitions with live games first, then the rest alphabetically.
  return [...map.values()].sort((a, b) => b.live - a.live || a.name.localeCompare(b.name));
});

const clock = (v: any) => { const d = new Date(v); return Number.isNaN(d.getTime()) ? '—' : d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false }); };
function teamClass(m: any, side: 'home' | 'away') {
  if (m.status !== 'finished') return '';
  const a = Number(m.homeScore), b = Number(m.awayScore);
  if (a === b) return '';
  return (side === 'home') === a > b ? 'winner' : 'loser';
}
function isFav(o: any, k: 'home' | 'draw' | 'away') { const vals = [o.home, o.draw, o.away].filter((x) => x > 1); return o[k] > 1 && o[k] === Math.min(...vals); }
function oddMove(o: any, k: 'home' | 'draw' | 'away') { const p = o.prev?.[k], v = o[k]; if (!p || !v || p === v) return ''; return v < p ? 'down' : 'up'; }

function setQuery(patch: Record<string, string>) {
  const query: Record<string, any> = { ...route.query, ...patch, page: undefined };
  if ('date' in patch) { query.league = undefined; }
  Object.keys(query).forEach((k) => { if (!query[k]) delete query[k]; });
  router.push({ query });
}
function applySearch() { setQuery({ q: searchInput.value.trim() }); }
function goPage(p: number) { router.push({ query: { ...route.query, page: p > 1 ? String(p) : undefined } }); scrollToList(anchor.value); }

let timer: number | undefined;
const otherLive = ref<any[]>([]);
const isToday = computed(() => date.value === todayIso);
const showOther = computed(() => isToday.value && !search.value && !league.value && ['all', 'live'].includes(status.value) && otherLive.value.length > 0);
async function loadOther() { if (!isToday.value) { otherLive.value = []; return; } try { otherLive.value = ((await api.get('/sports/live/now')).data || []).slice(0, 12); } catch { /* optional strip */ } }
const autoText = computed(() => (isToday.value ? (counts.value.live ? 'Live scores refresh every 30 seconds.' : 'Refreshes every 2 minutes.') : ''));
function schedule() {
  if (timer) window.clearTimeout(timer);
  if (!isToday.value) return;
  timer = window.setTimeout(async () => { await load(true); schedule(); }, counts.value.live ? 30000 : 120000);
}
async function load(silent = false) {
  if (!silent) loading.value = true;
  error.value = '';
  try {
    const q = new URLSearchParams({ date: date.value, status: status.value, page: String(page.value), limit: String(perPage) });
    if (league.value) q.set('league', league.value);
    if (search.value) q.set('q', search.value);
    const r = await api.get(`/matches/board?${q.toString()}&_=${silent ? Date.now() : ''}`);
    rows.value = r.data || []; leagues.value = r.leagues || []; counts.value = r.counts || counts.value;
    total.value = Number(r.pagination?.total || 0); pages.value = Math.max(1, Number(r.pagination?.pages || 1));
    updatedAt.value = new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    loadOther();
  } catch (e: any) { error.value = e?.message || 'Please check your connection and try again.'; }
  finally { loading.value = false; }
}
watch(() => [route.query.date, route.query.status, route.query.league, route.query.q, route.query.page], async () => { searchInput.value = search.value; await load(); schedule(); }, { immediate: true });
onMounted(() => { daysEl.value?.querySelector('.active')?.scrollIntoView({ block: 'nearest', inline: 'center' }); });
onUnmounted(() => { if (timer) window.clearTimeout(timer); });
</script>

<style scoped>
.mx-head { align-items: center; }
.mx-live-chip { font-size: 13px; padding: 5px 12px; }
.mx-days { display: flex; gap: 6px; overflow-x: auto; padding: 2px 2px 10px; margin-bottom: 8px; scrollbar-width: none; }
.mx-days::-webkit-scrollbar { display: none; }
.mx-days button { flex: none; min-width: 84px; display: flex; flex-direction: column; align-items: center; gap: 1px; padding: 9px 12px; border-radius: 12px; border: 1px solid var(--line); background: var(--surface); color: var(--muted); font: 500 12.5px/1.2 var(--font-body); cursor: pointer; }
.mx-days button b { font: 800 19px/1.1 var(--font-display); color: var(--ink); }
.mx-days button:hover { border-color: var(--ink); }
.mx-days button.active { background: var(--ink); border-color: var(--ink); color: color-mix(in srgb, var(--surface) 70%, transparent); }
.mx-days button.active b { color: var(--surface); }
.mx-days button.today:not(.active) span { color: var(--signal-ink); font-weight: 600; }

.mx-toolbar { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin-bottom: 16px; }
.mx-toolbar .bt-segment button { display: inline-flex; align-items: center; gap: 6px; }
.mx-count { font-size: 12px; opacity: .7; font-variant-numeric: tabular-nums; }
.mx-search { flex: 1; min-width: 200px; display: flex; align-items: center; gap: 8px; height: 42px; padding: 0 12px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface); color: var(--muted); }
.mx-search input { flex: 1; min-width: 0; border: 0 !important; background: none !important; height: 40px; padding: 0 !important; outline: none; }
.mx-search:focus-within { border-color: var(--ink); }
.mx-league select { height: 42px; padding: 0 12px; max-width: 260px; border-radius: 12px; }

.mx-groups { display: flex; flex-direction: column; gap: 14px; transition: opacity .2s; }
.mx-groups.refreshing { opacity: .6; }
.mx-group { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-panel); overflow: hidden; }
.mx-group-head { display: flex; align-items: center; gap: 12px; padding: 12px 18px; border-bottom: 1px solid var(--line-soft); background: var(--surface-2); }
.mx-league-logo { width: 26px; height: 26px; border-radius: 6px; display: grid; place-items: center; overflow: hidden; flex: none; }
.mx-league-logo img { width: 100%; height: 100%; object-fit: contain; }
.mx-group-name { display: flex; align-items: baseline; gap: 8px; min-width: 0; flex: 1; }
.mx-group-name b { font-weight: 700; font-size: 14.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mx-group-name small { color: var(--muted); font-size: 12.5px; }
.mx-star { width: 30px; height: 30px; border-radius: 8px; border: 0; background: none; color: var(--muted); display: grid; place-items: center; cursor: pointer; padding: 0; }
.mx-star svg { fill: none; }
.mx-star:hover { color: var(--ink); background: var(--surface); }
.mx-star.on { color: var(--gold); } .mx-star.on svg { fill: currentColor; }
.mx-fav { width: 7px; height: 7px; border-radius: 50%; background: var(--gold); flex: none; }
.mx-group-count { font-size: 12.5px; color: var(--muted); font-variant-numeric: tabular-nums; }

.mx-cols, .mx-row { display: grid; grid-template-columns: 64px minmax(0, 1fr) 186px minmax(150px, 220px) 16px; gap: 16px; align-items: center; padding: 0 18px; }
.mx-cols { padding-top: 8px; padding-bottom: 2px; font-size: 11.5px; color: var(--muted); }
.mx-cols-odds { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; text-align: center; }
.mx-cols-odds i { font-style: normal; }
.mx-row { padding-top: 11px; padding-bottom: 11px; border-top: 1px solid var(--line-soft); text-decoration: none; color: var(--ink); }
.mx-cols + .mx-row { border-top: 0; }
.mx-row:hover { background: var(--surface-2); }
.mx-row.is-live { box-shadow: inset 3px 0 0 var(--signal); }
.mx-time { font: 800 18px/1 var(--font-display); font-variant-numeric: tabular-nums; color: var(--ink); display: inline-flex; align-items: center; gap: 6px; }
.mx-time.live { color: var(--signal); font-size: 17px; }
.mx-time.finished, .mx-time.postponed { color: var(--muted); font-size: 16px; }
.mx-teams { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
.mx-team { display: flex; align-items: center; gap: 9px; min-width: 0; font-size: 14.5px; }
.mx-team b { font-weight: 500; flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mx-team em { font-style: normal; font-size: 19px; min-width: 18px; text-align: right; }
.mx-team.winner b, .mx-team.winner em { font-weight: 700; }
.mx-team.loser b, .mx-team.loser em { color: var(--muted); }
.mx-team :deep(.team-logo) { width: 22px; height: 22px; font-size: 8px; }
.is-live .mx-team em { color: var(--signal); }
.mx-odds { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.mx-odd { text-align: center; padding: 8px 0; border-radius: 8px; background: var(--surface-2); font-weight: 600; font-size: 13.5px; font-variant-numeric: tabular-nums; border: 1px solid transparent; }
.mx-odd.fav { border-color: var(--line); background: var(--surface); }
.mx-odd.down { color: var(--pitch); } .mx-odd.down::after { content: ' ↓'; font-size: 11px; }
.mx-odd.up { color: var(--loss); } .mx-odd.up::after { content: ' ↑'; font-size: 11px; }
.mx-odds-none { grid-column: 1 / -1; text-align: center; font-size: 12.5px; color: var(--muted); }
.mx-pick { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.mx-pick-tag { display: flex; gap: 5px; }
.mx-pick-text { font-weight: 600; font-size: 13.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mx-pick-text b { font-size: 17px; margin-left: 4px; }
.mx-pick-text.is-locked { color: var(--gold); }
.mx-pick-none { font-size: 12.5px; color: var(--muted); }
.mx-chev { color: var(--muted); }
.mx-updated { font-size: 12.5px; color: var(--muted); text-align: center; margin-top: 10px; }

@media (max-width: 900px) {
  .mx-hide-sm { display: none !important; }
  .mx-row { grid-template-columns: 50px minmax(0, 1fr); grid-template-areas: "time teams" ". pick"; gap: 6px 12px; padding: 12px 14px; }
  .mx-time { grid-area: time; align-self: start; padding-top: 3px; font-size: 16px; }
  .mx-teams { grid-area: teams; }
  .mx-pick { grid-area: pick; flex-direction: row; align-items: center; gap: 8px; }
  .mx-pick-none { display: none; }
  .mx-group-head { padding: 11px 14px; }
  .mx-toolbar .bt-segment { width: 100%; }
  .mx-toolbar .bt-segment button { flex: 1; justify-content: center; padding: 7px 6px; }
  .mx-league, .mx-league select { width: 100%; max-width: none; }
}
.mx-other { margin-bottom: 16px; padding: 14px; border: 1px solid var(--line); border-radius: var(--r-panel); background: var(--surface); }
.mx-other header { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; margin-bottom: 10px; }
.mx-other header b { font: 800 16px var(--font-display); text-transform: uppercase; }
.mx-other header small { color: var(--muted); font-size: 12.5px; }
.mx-other-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 10px; }
.mx-og { display: grid; gap: 4px; padding: 12px; border-radius: 12px; background: var(--surface-2); color: var(--ink); text-decoration: none; border: 1px solid transparent; }
.mx-og:hover { border-color: var(--ink); }
.mx-og.live { box-shadow: inset 3px 0 0 var(--signal); }
.mx-og-top { display: flex; justify-content: space-between; font-size: 11.5px; color: var(--muted); }
.mx-og-top em { font-style: normal; font-weight: 800; letter-spacing: .05em; color: var(--ink); }
.mx-og-live { display: inline-flex; align-items: center; gap: 5px; color: var(--signal); font-weight: 700; }
.mx-og-team { display: flex; justify-content: space-between; align-items: center; font-weight: 600; }
.mx-og-team b { font: 800 20px var(--font-display); }
.mx-og-cta { margin-top: 4px; font-size: 12px; font-weight: 700; color: var(--signal-ink); }
</style>
