<template>
  <div class="pro-page">
    <div class="wrap">
      <header class="bt-page-head">
        <div>
          <h1>Results history</h1>
          <p>Every settled pick, won or lost, settled automatically from the final score. Nothing is removed.</p>
        </div>
      </header>

      <div class="hist-summary">
        <div><span class="num">{{ stats.total || 0 }}</span><small>settled picks</small></div>
        <div><span class="num">{{ Number(stats.winRate || 0).toFixed(1) }}%</span><small>win rate, voids excluded</small></div>
        <div><span class="num">{{ stats.wins || 0 }}<em>/</em>{{ stats.losses ?? Math.max(0, (stats.total || 0) - (stats.wins || 0)) }}</span><small>won and lost</small></div>
        <div><span class="num" :class="Number(stats.profit) >= 0 ? 'pos' : 'neg'">{{ Number(stats.profit) >= 0 ? '+' : '' }}{{ Number(stats.profit || 0).toFixed(1) }}</span><small>profit in units</small></div>
      </div>

      <div ref="anchor" class="hist-toolbar">
        <div class="bt-segment" aria-label="Sport">
          <button v-for="s in sports" :key="s.v" type="button" :class="{ active: sport === s.v }" @click="setFilter({ sport: s.v })">{{ s.l }}</button>
        </div>
        <div class="bt-segment" aria-label="Result">
          <button v-for="r in results" :key="r.v" type="button" :class="{ active: result === r.v }" @click="setFilter({ result: r.v })">{{ r.l }}</button>
        </div>
      </div>

      <div class="bt-list" aria-live="polite">
        <template v-if="loading"><div v-for="i in 8" :key="i" class="bt-row"><span class="bt-skel" style="width:40px"></span><span class="bt-skel" style="width:60%"></span><span class="bt-skel" style="width:70%"></span><span class="bt-skel" style="width:40px"></span></div></template>
        <div v-else-if="error" class="bt-empty"><b>Couldn't load results</b>{{ error }} <button class="ghost" type="button" style="margin-top:12px" @click="load">Try again</button></div>
        <template v-else>
          <PickRow v-for="p in rows" :key="p._id" :p="p" />
          <div v-if="!rows.length" class="bt-empty"><b>No settled picks for these filters</b>Choose another sport or result.</div>
        </template>
      </div>
      <Pagination :page="page" :pages="pages" :total="total" :per-page="perPage" @change="goPage" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '../services/api';
import PickRow from '../components/PickRow.vue';
import Pagination from '../components/Pagination.vue';
import { scrollToList } from '../composables/pagination';

const route = useRoute(), router = useRouter();
const perPage = 25;
const sports = [{ v: '', l: 'All sports' }, { v: 'football', l: 'Football' }, { v: 'nba', l: 'NBA' }, { v: 'nfl', l: 'NFL' }, { v: 'mlb', l: 'MLB' }, { v: 'nhl', l: 'NHL' }, { v: 'tennis', l: 'Tennis' }, { v: 'mma', l: 'UFC' }];
const results = [{ v: '', l: 'All results' }, { v: 'won', l: 'Won' }, { v: 'lost', l: 'Lost' }, { v: 'void', l: 'Void' }];
const page = computed(() => Math.max(1, Number(route.query.page) || 1));
const sport = computed(() => String(route.query.sport || ''));
const result = computed(() => String(route.query.result || ''));
const rows = ref<any[]>([]), total = ref(0), pages = ref(1), loading = ref(true), error = ref('');
const stats = ref<any>({ total: 0, winRate: 0, profit: 0, wins: 0 });
const anchor = ref<HTMLElement | null>(null);

function setFilter(patch: Record<string, string>) {
  const query: Record<string, any> = { ...route.query, ...patch, page: undefined };
  Object.keys(query).forEach((k) => { if (!query[k]) delete query[k]; });
  router.push({ query });
}
function goPage(p: number) { router.push({ query: { ...route.query, page: p > 1 ? String(p) : undefined } }); scrollToList(anchor.value); }
async function load() {
  loading.value = true; error.value = '';
  try {
    const q = new URLSearchParams({ limit: String(perPage), page: String(page.value) });
    if (sport.value) q.set('sport', sport.value);
    if (result.value) q.set('result', result.value);
    const r = await api.get(`/prediction-history?${q.toString()}`);
    rows.value = r.data || []; stats.value = r.stats || stats.value;
    total.value = Number(r.pagination?.total ?? rows.value.length); pages.value = Math.max(1, Number(r.pagination?.pages || 1));
  } catch (e: any) { error.value = e?.message || 'Please check your connection and try again.'; }
  finally { loading.value = false; }
}
watch(() => [route.query.page, route.query.sport, route.query.result], load, { immediate: true });
</script>

<style scoped>
.hist-summary { display: grid; grid-template-columns: repeat(4, 1fr); background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-panel); margin-bottom: 18px; }
.hist-summary > div { padding: 16px 20px; border-left: 1px solid var(--line-soft); display: flex; flex-direction: column; }
.hist-summary > div:first-child { border-left: 0; }
.hist-summary .num { font-size: 32px; line-height: 1; }
.hist-summary .num em { font-style: normal; color: var(--muted); margin: 0 2px; }
.hist-summary small { color: var(--muted); font-size: 13px; margin-top: 4px; }
.hist-toolbar { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 14px; }
@media (max-width: 720px) { .hist-summary { grid-template-columns: 1fr 1fr; } .hist-summary > div:nth-child(3) { border-left: 0; } .hist-summary > div:nth-child(n+3) { border-top: 1px solid var(--line-soft); } .hist-toolbar .bt-segment { width: 100%; overflow-x: auto; flex-wrap: nowrap; } }
</style>
