<template>
  <div class="pro-page">
    <div class="wrap">
      <header class="bt-page-head">
        <div>
          <h1>Tipsters</h1>
          <p>Human and AI tipsters, every pick settled and counted the same way. AI tipsters are labelled and don't take cash rewards.</p>
        </div>
        <RouterLink to="/tipster-signup" class="btn">Become a tipster</RouterLink>
      </header>

      <div class="tip-summary">
        <div><span class="num">{{ items.length }}</span><small>active tipsters</small></div>
        <div><span class="num">{{ aiCount }}</span><small>AI tipsters</small></div>
        <div><span class="num">{{ totalTips }}</span><small>settled picks</small></div>
        <div><span class="num" :class="bestRoi >= 0 ? 'pos' : 'neg'">{{ bestRoi >= 0 ? '+' : '' }}{{ bestRoi.toFixed(1) }}%</span><small>best ROI</small></div>
      </div>

      <div ref="anchor" class="tip-toolbar">
        <label class="tip-search">
          <span class="sr-only">Search tipsters</span>
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          <input v-model="search" type="search" placeholder="Search by name or country" />
        </label>
        <div class="bt-segment" aria-label="Tipster type">
          <button v-for="t in types" :key="t.v" type="button" :class="{ active: type === t.v }" @click="type = t.v">{{ t.l }}</button>
        </div>
        <label class="tip-sort">
          <span>Sort by</span>
          <select v-model="sort"><option v-for="s in sorts" :key="s.v" :value="s.v">{{ s.l }}</option></select>
        </label>
      </div>

      <div v-if="loading" class="bt-tipster-grid"><div v-for="i in 6" :key="i" class="bt-tipster"><span class="bt-skel" style="width:60%;height:18px"></span><span class="bt-skel" style="height:40px"></span></div></div>
      <div v-else-if="error" class="bt-list bt-empty"><b>Couldn't load tipsters</b>{{ error }}</div>
      <template v-else>
        <div v-if="paged.items.value.length" class="bt-tipster-grid">
          <RouterLink v-for="t in paged.items.value" :key="t._id" :to="`/tipsters/${encodeURIComponent(t.username)}`" class="bt-tipster">
            <div class="bt-tipster-top">
              <span class="bt-tipster-avatar" :class="{ ai: t.isAi }"><img v-if="t.profilePhoto" :src="t.profilePhoto" :alt="''" />
                <template v-else>{{ t.username?.[0]?.toUpperCase() }}</template></span>
              <div style="min-width:0">
                <div class="bt-tipster-name">{{ t.username }} <span v-if="t.isAi" class="bt-chip ai">AI</span></div>
                <div class="bt-tipster-sub">{{ t.isAi ? 'AI tipster' : (t.country || 'Tipster') }}</div>
              </div>
            </div>
            <div class="bt-form" :aria-label="`${t.wins || 0} won, ${t.losses || 0} lost`"><i v-for="(s, i) in formBar(t)" :key="i" :class="s"></i></div>
            <div class="bt-tipster-stats">
              <div><b :class="Number(t.profit) >= 0 ? 'pos' : 'neg'">{{ Number(t.profit) >= 0 ? '+' : '' }}{{ Number(t.profit || 0).toFixed(1) }}</b><small>profit (units)</small></div>
              <div><b>{{ rate(t) }}%</b><small>win rate</small></div>
              <div><b>{{ Number(t.roi || 0).toFixed(1) }}%</b><small>ROI</small></div>
            </div>
          </RouterLink>
        </div>
        <div v-else class="bt-list bt-empty"><b>No tipsters match</b>Try a different name, or show all tipster types.</div>
        <Pagination :page="paged.page.value" :pages="paged.pages.value" :total="paged.total.value" :per-page="paged.perPage" @change="paged.setPage" />
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { api } from '../services/api';
import Pagination from '../components/Pagination.vue';
import { useClientPaging } from '../composables/pagination';

const items = ref<any[]>([]), loading = ref(true), error = ref('');
const search = ref(''), type = ref<'all' | 'human' | 'ai'>('all'), sort = ref('profit');
const types = [{ v: 'all', l: 'All' }, { v: 'human', l: 'Human' }, { v: 'ai', l: 'AI' }] as const;
const sorts = [{ v: 'profit', l: 'Most profitable' }, { v: 'roi', l: 'Best ROI' }, { v: 'winrate', l: 'Win rate' }, { v: 'streak', l: 'Current streak' }, { v: 'volume', l: 'Most picks' }];

const rate = (t: any) => { const s = Number(t.wins || 0) + Number(t.losses || 0); return s ? Math.round((Number(t.wins || 0) / s) * 1000) / 10 : 0; };
/** 12 bars split by the tipster's real win/loss ratio. */
const formBar = (t: any) => { const w = Number(t.wins || 0), l = Number(t.losses || 0), n = w + l; const g = n ? Math.round((w / n) * 12) : 0; return Array.from({ length: 12 }, (_, i) => (!n ? '' : i < g ? 'w' : 'l')); };

const aiCount = computed(() => items.value.filter((t) => t.isAi).length);
const totalTips = computed(() => items.value.reduce((s, t) => s + Number(t.wins || 0) + Number(t.losses || 0), 0));
const bestRoi = computed(() => items.value.reduce((m, t) => Math.max(m, Number(t.roi || 0)), items.value.length ? -Infinity : 0));
const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  const by: Record<string, (t: any) => number> = { profit: (t) => Number(t.profit || 0), roi: (t) => Number(t.roi || 0), winrate: rate, streak: (t) => Number(t.currentStreak || 0), volume: (t) => Number(t.totalTips || 0) };
  return items.value
    .filter((t) => (type.value === 'all' || (type.value === 'ai') === Boolean(t.isAi)) && (!q || `${t.username} ${t.country || ''}`.toLowerCase().includes(q)))
    .sort((a, b) => by[sort.value](b) - by[sort.value](a));
});
const paged = useClientPaging(filtered, 12);
const anchor = paged.anchor;
watch([search, type, sort], () => { if (paged.page.value !== 1) paged.setPage(1); });

onMounted(async () => {
  try { items.value = (await api.get('/tipsters')).data || []; }
  catch (e: any) { error.value = e?.message || 'Please check your connection and try again.'; }
  finally { loading.value = false; }
});
</script>

<style scoped>
.tip-summary { display: grid; grid-template-columns: repeat(4, 1fr); background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-panel); margin-bottom: 18px; }
.tip-summary > div { padding: 16px 20px; border-left: 1px solid var(--line-soft); display: flex; flex-direction: column; }
.tip-summary > div:first-child { border-left: 0; }
.tip-summary .num { font-size: 32px; line-height: 1; }
.tip-summary small { color: var(--muted); font-size: 13px; margin-top: 4px; }
.tip-toolbar { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; margin-bottom: 14px; }
.tip-search { flex: 1; min-width: 220px; display: flex; align-items: center; gap: 8px; height: 42px; padding: 0 12px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface); color: var(--muted); }
.tip-search input { flex: 1; border: 0 !important; background: none !important; padding: 0 !important; height: 40px; outline: none; min-width: 0; }
.tip-search:focus-within { border-color: var(--ink); }
.tip-sort { display: flex; align-items: center; gap: 8px; font-size: 13.5px; color: var(--muted); }
.tip-sort select { height: 42px; padding: 0 12px; }
@media (max-width: 720px) { .tip-summary { grid-template-columns: 1fr 1fr; } .tip-summary > div:nth-child(3) { border-left: 0; } .tip-summary > div:nth-child(n+3) { border-top: 1px solid var(--line-soft); } }
</style>
