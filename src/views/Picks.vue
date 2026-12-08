<template>
  <div class="pro-page">
    <div class="wrap">
      <header class="bt-page-head">
        <div>
          <h1>{{ isAll ? 'All predictions' : 'Football tips' }}</h1>
          <p>Every published pick from our AI models and tipsters. Open any pick for the full reasoning.</p>
        </div>
        <div class="bt-segment" aria-label="Sport">
          <RouterLink to="/picks" class="active">Football</RouterLink>
          <RouterLink to="/sports/nba">NBA</RouterLink>
          <RouterLink to="/sports/nfl">NFL</RouterLink>
          <RouterLink to="/sports/mlb">MLB</RouterLink>
          <RouterLink to="/sports/nhl">NHL</RouterLink>
          <RouterLink to="/sports/tennis">Tennis</RouterLink>
          <RouterLink to="/sports/mma">UFC</RouterLink>
        </div>
      </header>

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
            Try another time range or clear your search.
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

const route = useRoute(), router = useRouter();
const perPage = 20;
const horizons = [{ v: 'today', l: 'Today' }, { v: 'week', l: 'This week' }, { v: 'all', l: 'All' }];
const HORIZON_PARAM: Record<string, string> = { today: 'daily', week: 'weekly', all: '' };
const statuses = [{ v: '', l: 'All' }, { v: 'published', l: 'Upcoming' }, { v: 'won', l: 'Won' }, { v: 'lost', l: 'Lost' }];

const isAll = computed(() => route.path === '/predictions');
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
    const q = new URLSearchParams({ limit: String(perPage), page: String(page.value), sport: 'football' });
    const h = HORIZON_PARAM[horizon.value];
    if (h) q.set('horizon', h);
    if (status.value) q.set('status', status.value);
    if (search.value) q.set('search', search.value);
    const r = await api.get(`/predictions?${q.toString()}`);
    rows.value = r.data || []; total.value = Number(r.pagination?.total || rows.value.length); pages.value = Math.max(1, Number(r.pagination?.pages || 1)); premium.value = Boolean(r.premium);
  } catch (e: any) { error.value = e?.message || 'Please check your connection and try again.'; }
  finally { loading.value = false; }
}
watch(() => [route.path, route.query.page, route.query.when, route.query.horizon, route.query.status, route.query.q], () => { searchInput.value = search.value; load(); }, { immediate: true });
</script>

<style scoped>
.picks-toolbar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 14px; }
.picks-search { flex: 1; min-width: 220px; display: flex; align-items: center; gap: 8px; height: 42px; padding: 0 12px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface); color: var(--muted); }
.picks-search input { flex: 1; border: 0 !important; background: none !important; height: 40px; padding: 0 !important; outline: none; min-width: 0; }
.picks-search:focus-within { border-color: var(--ink); }
.picks-premium { margin-top: 32px; display: flex; align-items: center; justify-content: space-between; gap: 18px; flex-wrap: wrap; padding: 22px 24px; border-radius: var(--r-panel); background: var(--gold-soft); border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent); }
.picks-premium h2 { font-size: 26px; margin: 0 0 4px; }
.picks-premium p { margin: 0; color: var(--muted); }
@media (max-width: 640px) { .picks-toolbar .bt-segment { width: 100%; } .picks-toolbar .bt-segment button { flex: 1; } }
</style>
