<template>
  <div class="pro-page">
    <div class="wrap">
      <header class="bt-page-head">
        <div>
          <h1>{{ title }}</h1>
          <p>{{ intro }}</p>
        </div>
        <nav class="bt-segment" aria-label="Sport">
          <RouterLink v-for="t in tabs" :key="t.key" :to="tabTo(t.to)" :class="{ active: t.key === sportKey }">{{ t.label }}</RouterLink>
        </nav>
      </header>

      <section v-if="rec && rec.all.picks" class="rec-strip" aria-label="Track record">
        <div><b>{{ rec.all.winRate }}%</b><span>win rate, {{ rec.all.picks }} settled picks</span></div>
        <div v-if="rec.last30.picks"><b>{{ rec.last30.won }}-{{ rec.last30.lost }}</b><span>last 30 days</span></div>
        <div v-for="b in rec.byConfidence" :key="b.range"><b>{{ b.winRate }}%</b><span>won at {{ b.range }} model confidence ({{ b.picks }})</span></div>
      </section>

      <div class="picks-toolbar" ref="anchor">
        <div class="bt-segment" role="tablist" aria-label="Time range">
          <button v-for="h in horizons" :key="h.v" type="button" role="tab" :aria-selected="horizon === h.v" :class="{ active: horizon === h.v }" @click="setFilter({ when: h.v })">{{ h.l }}</button>
        </div>
        <div class="bt-segment" role="tablist" aria-label="Result">
          <button v-for="s in statuses" :key="s.v" type="button" role="tab" :aria-selected="status === s.v" :class="{ active: status === s.v }" @click="setFilter({ status: s.v })">{{ s.l }}</button>
        </div>
        <label class="picks-search">
          <span class="sr-only">Search team, league or market</span>
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          <input v-model="searchInput" type="search" placeholder="Search team, league or market" @keydown.enter="applySearch" @search="applySearch" />
        </label>
      </div>

      <div class="bt-list" aria-live="polite">
        <template v-if="loading"><div v-for="i in 8" :key="i" class="bt-row"><span class="bt-skel" style="width:40px"></span><span class="bt-skel" style="width:60%"></span><span class="bt-skel" style="width:70%"></span><span class="bt-skel" style="width:40px"></span></div></template>
        <div v-else-if="error" class="bt-empty"><b>Couldn't load predictions</b>{{ error }} <button class="ghost" type="button" style="margin-top:12px" @click="load">Try again</button></div>
        <template v-else>
          <PickRow v-for="p in rows" :key="p._id" :p="p" />
          <div v-if="!rows.length" class="bt-empty">
            <b>No predictions match these filters</b>
            Try another time range or clear your search. Sports in their off-season have no picks.
            <div style="margin-top:14px"><button class="ghost" type="button" @click="setFilter({ when: '', status: '', q: '' })">Clear filters</button></div>
          </div>
        </template>
      </div>
      <Pagination :page="page" :pages="pages" :total="total" :per-page="perPage" @change="goPage" />

      <section v-if="!premium" class="picks-premium">
        <div>
          <h2>See every Premium pick</h2>
          <p>Premium unlocks the higher-value selections, full AI reasoning and the pre-kickoff lineup checks.</p>
        </div>
        <RouterLink to="/subscription" class="btn">View plans</RouterLink>
      </section>
    </div>
    <ChannelsStrip />
</div>
</template>

<script setup lang="ts">
import ChannelsStrip from '../components/ChannelsStrip.vue';
import { computed, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { api } from '../services/api';
import PickRow from '../components/PickRow.vue';
import Pagination from '../components/Pagination.vue';
import { scrollToList } from '../composables/pagination';
import { sportLabel } from '../utils/sports';

const route = useRoute(), router = useRouter();
const perPage = 20;
const horizons = [{ v: 'today', l: 'Today' }, { v: 'week', l: 'This week' }, { v: 'all', l: 'All' }];
const HORIZON_PARAM: Record<string, string> = { today: 'daily', week: 'weekly', all: '' };
const statuses = [{ v: '', l: 'All' }, { v: 'published', l: 'Upcoming' }, { v: 'won', l: 'Won' }, { v: 'lost', l: 'Lost' }];

const isAll = computed(() => route.path === '/predictions');
// One page for every sport: the tabs change the list, not the layout.
const tabs = [
  { key: 'all', label: 'All sports', to: '/tips' }, { key: 'football', label: 'Football', to: '/picks' },
  ...['nba', 'nfl', 'mlb', 'nhl', 'tennis', 'mma'].map((k) => ({ key: k, label: sportLabel(k), to: `/sports/${k}` }))
];
const sportKey = computed(() => String(route.params.sport || (route.path === '/tips' ? 'all' : 'football')).toLowerCase());
const title = computed(() => isAll.value ? 'All predictions' : sportKey.value === 'all' ? 'Tips from every sport' : `${sportKey.value === 'football' ? 'Football' : sportLabel(sportKey.value)} tips`);
const intro = computed(() => sportKey.value === 'all' ? 'Football, basketball, hockey, tennis and more, all in one list ordered by kick-off.' : 'Every published pick from our AI models and tipsters. Open any pick for the full reasoning.');
// Switching sport keeps your time range, result filter and search.
const tabTo = (path: string) => { const { page: _p, ...rest } = route.query as Record<string, any>; return { path, query: rest }; };
const rec = ref<any>(null);
async function loadRecord() {
  rec.value = null;
  if (!['nba', 'nfl', 'mlb', 'nhl', 'tennis', 'mma'].includes(sportKey.value)) return;
  try { rec.value = ((await api.get('/sports/record')).data || []).find((r: any) => r.sport === sportKey.value) || null; } catch { rec.value = null; }
}
const page = computed(() => Math.max(1, Number(route.query.page) || 1));
const defaultWhen = computed(() => (isAll.value ? 'all' : 'today'));
// Old links used ?horizon=daily|weekly; keep them working.
const legacy: Record<string, string> = { daily: 'today', weekly: 'week' };
const horizon = computed(() => { const w = route.query.when as string; if (w && w in HORIZON_PARAM) return w; return legacy[route.query.horizon as string] || defaultWhen.value; });
const status = computed(() => (typeof route.query.status === 'string' ? route.query.status : ''));
const search = computed(() => (typeof route.query.q === 'string' ? route.query.q : ''));
const searchInput = ref(search.value);

const rows = ref<any[]>([]), total = ref(0), pages = ref(1), loading = ref(true), error = ref(''), premium = ref(false);
const anchor = ref<HTMLElement | null>(null);

function setFilter(patch: Record<string, string>) {
  const query: Record<string, any> = { ...route.query, ...patch, page: undefined, horizon: undefined };
  if (query.when === defaultWhen.value) delete query.when;
  Object.keys(query).forEach((k) => { if (query[k] === '' || query[k] === undefined) delete query[k]; });
  router.push({ query });
}
function applySearch() { setFilter({ q: searchInput.value.trim() }); }
function goPage(p: number) { router.push({ query: { ...route.query, page: p > 1 ? String(p) : undefined } }); scrollToList(anchor.value); }

async function load() {
  loading.value = true; error.value = '';
  try {
    const q = new URLSearchParams({ limit: String(perPage), page: String(page.value), });
    if (sportKey.value !== 'all') q.set('sport', sportKey.value);
    const h = HORIZON_PARAM[horizon.value];
    if (h) q.set('horizon', h);
    if (status.value) q.set('status', status.value);
    if (search.value) q.set('search', search.value);
    const r = await api.get(`/predictions?${q.toString()}`);
    rows.value = r.data || []; total.value = Number(r.pagination?.total || rows.value.length); pages.value = Math.max(1, Number(r.pagination?.pages || 1)); premium.value = Boolean(r.premium);
  } catch (e: any) { error.value = e?.message || 'Please check your connection and try again.'; }
  finally { loading.value = false; }
}
watch(() => [route.path, route.params.sport, route.query.page, route.query.when, route.query.horizon, route.query.status, route.query.q], () => { searchInput.value = search.value; load(); void loadRecord(); }, { immediate: true });
</script>

<style scoped>
.rec-strip{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 14px}.rec-strip div{background:var(--surface);border:1px solid var(--line-soft);border-radius:12px;padding:9px 14px;display:flex;flex-direction:column}.rec-strip b{font-size:18px;color:var(--ink)}.rec-strip span{font-size:12px;color:var(--muted)}
.bt-segment{overflow-x:auto;max-width:100%}.bt-segment :deep(a){white-space:nowrap}
.picks-toolbar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 14px; }
.picks-search { flex: 1; min-width: 220px; display: flex; align-items: center; gap: 8px; height: 42px; padding: 0 12px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface); color: var(--muted); }
.picks-search input { flex: 1; border: 0 !important; background: none !important; height: 40px; padding: 0 !important; outline: none; min-width: 0; }
.picks-search:focus-within { border-color: var(--ink); }
.picks-premium { margin-top: 32px; display: flex; align-items: center; justify-content: space-between; gap: 18px; flex-wrap: wrap; padding: 22px 24px; border-radius: var(--r-panel); background: var(--gold-soft); border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent); }
.picks-premium h2 { font-size: 26px; margin: 0 0 4px; }
.picks-premium p { margin: 0; color: var(--muted); }
@media (max-width: 640px) { .picks-toolbar .bt-segment { width: 100%; } .picks-toolbar .bt-segment button { flex: 1; } }
</style>
