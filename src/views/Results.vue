<template>
  <div class="pro-page">
    <div class="wrap">
      <header class="bt-page-head rs-head">
        <div>
          <h1>Results</h1>
          <p>Every settled pick from our AI model, counted at 1 unit per pick. Picks lock at kick-off, so nothing here can be edited after the result.</p>
        </div>
      </header>

      <div class="rs-filters">
        <div class="bt-segment" role="tablist" aria-label="Sport">
          <button v-for="s in sports" :key="s.v" type="button" role="tab" :aria-selected="sport === s.v" :class="{ active: sport === s.v }" @click="sport = s.v">{{ s.l }}</button>
        </div>
        <div class="bt-segment" role="tablist" aria-label="Period">
          <button v-for="m in [3, 6, 12]" :key="m" type="button" role="tab" :aria-selected="months === m" :class="{ active: months === m }" @click="months = m">{{ m }} months</button>
        </div>
      </div>

      <div v-if="loading && !data" class="rs-hero"><span class="bt-skel" style="height:150px"></span></div>
      <div v-else-if="error" class="bt-list bt-empty"><b>Results could not be loaded</b>{{ error }} <button class="ghost" type="button" @click="load">Try again</button></div>
      <div v-else-if="data && !data.overall.picks" class="bt-list bt-empty"><b>No settled picks in this period yet</b>Results appear here as soon as matches finish.</div>

      <template v-else-if="data">
        <section class="rs-hero" :class="{ dim: loading }">
          <div class="rs-profit" :class="data.overall.profit >= 0 ? 'up' : 'down'">
            <span>Profit</span>
            <b class="num">{{ signed(data.overall.profit) }}<small>units</small></b>
            <em>from {{ data.overall.picks }} picks in the last {{ months }} months</em>
          </div>
          <dl class="rs-stats">
            <div><dt>Win rate</dt><dd class="num">{{ pct(data.overall.winRate) }}</dd></div>
            <div><dt>Return</dt><dd class="num">{{ data.overall.roi == null ? '–' : signed(data.overall.roi) + '%' }}</dd></div>
            <div><dt>Won – lost</dt><dd class="num">{{ data.overall.won }}–{{ data.overall.lost }}</dd></div>
            <div><dt>Average odds</dt><dd class="num">{{ data.overall.avgOdds?.toFixed(2) ?? '–' }}</dd></div>
          </dl>
        </section>

        <section class="rs-panel">
          <header class="rs-panel-head"><h2>Profit by month</h2><span>Units, 1 per pick</span></header>
          <div class="rs-chart" role="img" :aria-label="chartLabel" @mouseleave="hover = null">
            <div class="rs-zero" :style="{ top: zeroTop + '%' }"></div>
            <div v-for="(m, i) in monthsAsc" :key="m.name" class="rs-col" tabindex="0" @mouseenter="hover = i" @focus="hover = i" @blur="hover = null">
              <div class="rs-bar" :class="m.profit >= 0 ? 'up' : 'down'" :style="barStyle(m)"></div>
              <span class="rs-col-label">{{ monthShort(m.name) }}</span>
              <div v-if="hover === i" class="rs-tip" role="tooltip"><b>{{ monthLong(m.name) }}</b><span>{{ signed(m.profit) }} units</span><span>{{ m.won }}–{{ m.lost }} · {{ pct(m.winRate) }} won</span></div>
            </div>
          </div>
          <table class="rs-table">
            <caption class="sr-only">Results by month</caption>
            <thead><tr><th scope="col">Month</th><th scope="col">Picks</th><th scope="col">Won – lost</th><th scope="col">Win rate</th><th scope="col">Profit</th><th scope="col">Return</th></tr></thead>
            <tbody><tr v-for="m in data.byMonth" :key="m.name"><th scope="row">{{ monthLong(m.name) }}</th><td>{{ m.picks }}</td><td>{{ m.won }}–{{ m.lost }}</td><td>{{ pct(m.winRate) }}</td><td :class="m.profit >= 0 ? 'up' : 'down'">{{ signed(m.profit) }}</td><td>{{ m.roi == null ? '–' : signed(m.roi) + '%' }}</td></tr></tbody>
          </table>
        </section>

        <div class="rs-two">
          <section class="rs-panel">
            <header class="rs-panel-head"><h2>By market</h2></header>
            <table class="rs-table">
              <thead><tr><th scope="col">Market</th><th scope="col">Picks</th><th scope="col">Win rate</th><th scope="col">Profit</th></tr></thead>
              <tbody><tr v-for="m in data.byMarket" :key="m.name"><th scope="row">{{ m.name }}</th><td>{{ m.picks }}</td><td>{{ pct(m.winRate) }}</td><td :class="m.profit >= 0 ? 'up' : 'down'">{{ signed(m.profit) }}</td></tr></tbody>
            </table>
          </section>
          <section class="rs-panel">
            <header class="rs-panel-head"><h2>By competition</h2><span>5+ picks</span></header>
            <table class="rs-table">
              <thead><tr><th scope="col">Competition</th><th scope="col">Picks</th><th scope="col">Win rate</th><th scope="col">Profit</th></tr></thead>
              <tbody><tr v-for="m in data.byLeague" :key="m.name"><th scope="row">{{ m.name }}</th><td>{{ m.picks }}</td><td>{{ pct(m.winRate) }}</td><td :class="m.profit >= 0 ? 'up' : 'down'">{{ signed(m.profit) }}</td></tr></tbody>
            </table>
          </section>
        </div>

        <section class="rs-panel">
          <header class="rs-panel-head"><h2>Latest settled picks</h2><RouterLink to="/history" class="rs-link">Full history</RouterLink></header>
          <p class="rs-note">Each pick shows when it was published. All picks lock when the match kicks off.</p>
          <div class="rs-latest">
            <div v-for="p in data.latest" :key="p._id" class="rs-pick">
              <span :class="['rs-res', p.status]">{{ p.status === 'won' ? 'W' : p.status === 'lost' ? 'L' : 'V' }}</span>
              <span class="rs-pick-main"><b>{{ p.fixture }} <em v-if="p.score" class="num">{{ p.score }}</em></b><small>{{ p.prediction || 'Premium pick' }}<template v-if="p.league"> · {{ p.league }}</template></small></span>
              <span class="rs-times"><small>Published {{ stamp(p.publishedAt) }}</small><small v-if="p.kickoff">Locked {{ stamp(p.kickoff) }}</small></span>
              <b class="num rs-odds">{{ p.odds ? Number(p.odds).toFixed(2) : '–' }}</b>
            </div>
          </div>
        </section>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { api } from '../services/api';

const sports = [{ v: '', l: 'All sports' }, { v: 'football', l: 'Football' }, { v: 'nba', l: 'NBA' }, { v: 'nfl', l: 'NFL' }, { v: 'mlb', l: 'MLB' }, { v: 'nhl', l: 'NHL' }, { v: 'tennis', l: 'Tennis' }, { v: 'mma', l: 'UFC' }];
const sport = ref(''), months = ref(6), data = ref<any>(null), loading = ref(true), error = ref(''), hover = ref<number | null>(null);
const signed = (n: any) => { const v = Number(n || 0); return `${v > 0 ? '+' : ''}${v.toFixed(2)}`; };
const pct = (n: any) => (n == null ? '–' : `${Number(n).toFixed(1)}%`);
const monthShort = (k: string) => new Date(`${k}-01T00:00:00Z`).toLocaleDateString(undefined, { month: 'short', timeZone: 'UTC' });
const monthLong = (k: string) => new Date(`${k}-01T00:00:00Z`).toLocaleDateString(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' });
const stamp = (v: any) => new Date(v).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const monthsAsc = computed(() => [...(data.value?.byMonth || [])].reverse());
const extent = computed(() => { const v = monthsAsc.value.map((m: any) => m.profit); return { max: Math.max(0, ...v), min: Math.min(0, ...v) }; });
const span = computed(() => extent.value.max - extent.value.min || 1);
const zeroTop = computed(() => (extent.value.max / span.value) * 100);
function barStyle(m: any) {
  const h = (Math.abs(m.profit) / span.value) * 100;
  return m.profit >= 0 ? { top: `${zeroTop.value - h}%`, height: `${Math.max(h, 0.8)}%` } : { top: `${zeroTop.value}%`, height: `${Math.max(h, 0.8)}%` };
}
const chartLabel = computed(() => `Monthly profit: ${monthsAsc.value.map((m: any) => `${monthLong(m.name)} ${signed(m.profit)} units`).join(', ')}`);

async function load() {
  loading.value = true; error.value = '';
  try { data.value = (await api.get(`/results/summary?months=${months.value}${sport.value ? `&sport=${sport.value}` : ''}`)).data; }
  catch (e: any) { error.value = e?.message || 'Please check your connection.'; }
  finally { loading.value = false; }
}
watch([sport, months], load, { immediate: true });
</script>

<style scoped>
.rs-filters { display: flex; gap: 10px; flex-wrap: wrap; justify-content: space-between; margin-bottom: 16px; }
.rs-hero { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 0; border-radius: var(--r-panel); overflow: hidden; background: #0e1a30; color: #fff; margin-bottom: 16px; transition: opacity .2s; }
.rs-hero.dim { opacity: .6; }
.rs-profit { padding: 26px 28px; display: flex; flex-direction: column; gap: 4px; }
.rs-profit span { font-size: 13px; color: rgba(255,255,255,.65); }
.rs-profit b { font: 900 clamp(64px, 9vw, 104px)/.9 var(--font-display); display: flex; align-items: baseline; gap: 10px; }
.rs-profit b small { font: 600 16px var(--font-body); color: rgba(255,255,255,.65); }
.rs-profit.up b { color: #4fd6a0; } .rs-profit.down b { color: #ff7d8e; }
.rs-profit em { font-style: normal; font-size: 13.5px; color: rgba(255,255,255,.7); }
.rs-stats { display: grid; grid-template-columns: 1fr 1fr; margin: 0; border-left: 1px solid rgba(255,255,255,.1); }
.rs-stats div { padding: 18px 22px; border-bottom: 1px solid rgba(255,255,255,.1); }
.rs-stats div:nth-child(odd) { border-right: 1px solid rgba(255,255,255,.1); }
.rs-stats div:nth-last-child(-n+2) { border-bottom: 0; }
.rs-stats dt { font-size: 12.5px; color: rgba(255,255,255,.65); }
.rs-stats dd { margin: 4px 0 0; font: 800 32px/1 var(--font-display); }
.rs-panel { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-panel); padding: 18px; margin-bottom: 16px; min-width: 0; }
.rs-panel-head { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; margin-bottom: 12px; }
.rs-panel-head h2 { font: 800 22px var(--font-display); text-transform: uppercase; margin: 0; }
.rs-panel-head span { font-size: 12.5px; color: var(--muted); }
.rs-link { font-size: 13.5px; font-weight: 600; color: var(--signal-ink); text-decoration: none; }
.rs-chart { position: relative; height: 220px; display: flex; gap: 2px; padding-bottom: 24px; margin-bottom: 14px; }
.rs-zero { position: absolute; left: 0; right: 0; height: 1px; background: var(--muted); opacity: .6; }
.rs-col { position: relative; flex: 1; height: calc(100% - 0px); outline: none; cursor: default; }
.rs-col:hover, .rs-col:focus-visible { background: var(--surface-2); border-radius: 6px; }
.rs-bar { position: absolute; left: 22%; right: 22%; }
.rs-bar.up { background: var(--pitch); border-radius: 4px 4px 0 0; }
.rs-bar.down { background: var(--loss); border-radius: 0 0 4px 4px; }
.rs-col-label { position: absolute; bottom: -22px; left: 0; right: 0; text-align: center; font-size: 12px; color: var(--muted); }
.rs-tip { position: absolute; bottom: calc(100% + 6px); left: 50%; transform: translateX(-50%); z-index: 3; background: var(--ink); color: var(--surface); padding: 8px 10px; border-radius: 8px; font-size: 12.5px; white-space: nowrap; display: flex; flex-direction: column; gap: 1px; pointer-events: none; }
.rs-table { width: 100%; border-collapse: collapse; font-size: 14px; font-variant-numeric: tabular-nums; }
.rs-table th, .rs-table td { padding: 9px 8px; text-align: right; border-top: 1px solid var(--line-soft); }
.rs-table thead th { border-top: 0; font-size: 12px; font-weight: 500; color: var(--muted); }
.rs-table th[scope="row"], .rs-table thead th:first-child { text-align: left; font-weight: 600; }
.rs-table td.up { color: var(--pitch); font-weight: 700; } .rs-table td.down { color: var(--loss); font-weight: 700; }
.rs-two { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.rs-two .rs-panel { margin-bottom: 16px; overflow-x: auto; }
.rs-note { font-size: 13px; color: var(--muted); margin: -4px 0 10px; }
.rs-pick { display: grid; grid-template-columns: 32px minmax(0, 1fr) auto 56px; gap: 12px; align-items: center; padding: 10px 0; border-top: 1px solid var(--line-soft); }
.rs-res { width: 30px; height: 30px; border-radius: 8px; display: grid; place-items: center; font: 800 15px var(--font-display); background: var(--surface-2); color: var(--muted); }
.rs-res.won { background: color-mix(in srgb, var(--pitch) 16%, transparent); color: var(--pitch); }
.rs-res.lost { background: color-mix(in srgb, var(--loss) 14%, transparent); color: var(--loss); }
.rs-pick-main { display: flex; flex-direction: column; min-width: 0; }
.rs-pick-main b { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rs-pick-main em { font-style: normal; font-weight: 800; margin-left: 4px; }
.rs-pick-main small, .rs-times small { font-size: 12.5px; color: var(--muted); }
.rs-times { display: flex; flex-direction: column; text-align: right; }
.rs-odds { font: 800 20px var(--font-display); text-align: right; }
@media (max-width: 860px) { .rs-hero, .rs-two { grid-template-columns: 1fr; } .rs-stats { border-left: 0; border-top: 1px solid rgba(255,255,255,.1); } }
@media (max-width: 640px) {
  .rs-table th:nth-child(3), .rs-table td:nth-child(3) { display: none; }
  .rs-pick { grid-template-columns: 32px minmax(0, 1fr) 50px; }
  .rs-times { display: none; }
  .rs-chart { height: 180px; }
}
</style>
