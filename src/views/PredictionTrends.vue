<template>
  <main class="pro-page page-animate">
    <div class="wrap pt">
      <header class="pt-hero">
        <div>
          <span class="eyebrow">Prediction trends</span>
          <h1>How our predictions perform</h1>
          <p>Win rate, tracked profit and the markets that perform best. Every figure comes from settled tips, recorded in public.</p>
        </div>
        <div class="pt-seg" role="group" aria-label="Time range">
          <button v-for="r in ranges" :key="r.v" type="button" :class="{ active: days === r.v }" :aria-pressed="days === r.v" @click="setDays(r.v)">{{ r.l }}</button>
        </div>
      </header>

      <div v-if="error" class="pt-error">{{ error }} <button type="button" class="ghost" @click="load">Try again</button></div>
      <SkeletonCards v-else-if="loading && !daily.length" variant="detail" />
      <template v-else>
        <section class="pt-kpis" aria-label="Summary">
          <article><span>Tracked tips</span><strong>{{ fmt(summary.tips) }}</strong><small>Settled in this period</small></article>
          <article><span>Wins</span><strong>{{ fmt(summary.wins) }}</strong><small>{{ summary.tips ? pct(summary.wins / summary.tips * 100) : '0.0' }}% of settled tips</small></article>
          <article><span>Win rate</span><strong>{{ pct(summary.winRate) }}%</strong><small>Settled prediction rate</small></article>
          <article><span>Profit (1-unit stakes)</span><strong :class="summary.profit >= 0 ? 'pos' : 'neg'">{{ formatMoney(summary.profit, true) }}</strong><small>Tracked performance</small></article>
          <article><span>Average odds</span><strong>{{ summary.avgOdds ? summary.avgOdds.toFixed(2) : '—' }}</strong><small>Across settled tips</small></article>
        </section>

        <section class="pt-grid">
          <article class="pt-panel">
            <div class="pt-head">
              <div><h2>{{ trendTitle }}</h2><p>{{ trendDescription }}</p></div>
              <div class="pt-legend"><span><i class="bar"></i>{{ mode === 'activity' ? 'Tips per day' : 'Profit / loss (units)' }}</span><span v-if="mode !== 'activity'"><i class="line"></i>Win rate</span></div>
            </div>

            <template v-if="daily.length">
              <div v-if="active" class="pt-readout" aria-live="polite">
                <b>{{ shortDate(active.date) }}</b>
                <template v-if="mode === 'activity'"><span>{{ fmt(active.tips) }} tips</span></template>
                <template v-else>
                  <span>{{ fmt(active.tips) }} settled</span>
                  <span :class="active.profit >= 0 ? 'pos' : 'neg'">{{ formatMoney(active.profit, true) }}</span>
                  <span>{{ active.tips ? pct(active.winRate) + '% win rate' : 'No settled tips' }}</span>
                </template>
              </div>
              <div class="pt-chart-scroll">
                <svg :viewBox="`0 0 ${W} ${H}`" class="pt-chart" role="img" :aria-label="trendTitle" @mouseleave="hover = null">
                  <g class="grid">
                    <template v-for="t in yTicks" :key="t.y"><line :x1="L" :x2="W - R" :y1="t.y" :y2="t.y" /><text :x="L - 8" :y="t.y + 4" text-anchor="end">{{ t.label }}</text></template>
                  </g>
                  <g v-if="mode !== 'activity'" class="grid"><text v-for="t in rateTicks" :key="t.y" :x="W - R + 8" :y="t.y + 4">{{ t.label }}</text></g>
                  <line v-if="mode !== 'activity'" :x1="L" :x2="W - R" :y1="zeroY" :y2="zeroY" class="zero" />
                  <line v-if="activeIndex !== null" :x1="cx(activeIndex)" :x2="cx(activeIndex)" :y1="T" :y2="H - B" class="guide" />
                  <rect v-for="(d, i) in daily" :key="d.date" :x="cx(i) - bw / 2" :y="barY(d)" :width="bw" :height="barH(d)" :class="mode === 'activity' || d.profit >= 0 ? 'pos-bar' : 'neg-bar'" rx="1.5" />
                  <polyline v-if="mode !== 'activity'" :points="ratePoints" class="rate" />
                  <circle v-for="p in rateDots" :key="p.date" :cx="p.x" :cy="p.y" r="3" class="dot" />
                  <rect v-for="(d, i) in daily" :key="'h' + d.date" :x="cx(i) - step / 2" :y="T" :width="step" :height="H - T - B" class="hit" tabindex="-1" @mouseenter="hover = i" @touchstart.passive="hover = i" @click="hover = i" />
                  <text v-for="l in xLabels" :key="l.date" :x="l.x" :y="H - 10" text-anchor="middle" class="xl">{{ shortDate(l.date) }}</text>
                </svg>
              </div>
            </template>
            <EmptyState v-else title="No prediction activity yet" message="There are no predictions recorded in the selected period." icon="↗" />
          </article>

          <article class="pt-panel">
            <div class="pt-head"><div><h2>Mix of markets</h2><p>Share of tracked settled tips</p></div></div>
            <div v-if="distribution.length" class="pt-donut-wrap">
              <div class="pt-donut" :style="donutStyle" role="img" aria-label="Share of tips by market"><div><strong>{{ fmt(summary.tips) }}</strong><span>tips</span></div></div>
              <ul class="pt-legend-list">
                <li v-for="(m, i) in distribution.slice(0, 6)" :key="m.market"><i :style="{ background: palette[i] }"></i><span>{{ m.market }}</span><b>{{ pct(m.percentage) }}%</b></li>
              </ul>
            </div>
            <EmptyState v-else title="No settled tips yet" message="The market mix appears once tips are settled." icon="◎" compact />
          </article>
        </section>

        <section class="pt-panel">
          <div class="pt-head"><div><h2>Top performing markets</h2><p>Ranked by tracked profit, with win rate and average odds.</p></div></div>
          <div v-if="markets.length" class="pt-table" role="table" aria-label="Top performing markets">
            <div class="pt-tr pt-th" role="row"><span>Market</span><span>Tips</span><span>Wins</span><span>Win rate</span><span>Profit / loss</span><span>Avg. odds</span></div>
            <div v-for="(m, i) in markets.slice(0, 8)" :key="m.market" class="pt-tr" role="row">
              <span class="pt-name" data-label="Market"><i :style="{ background: palette[i % palette.length] }">{{ i + 1 }}</i><strong>{{ m.market }}</strong></span>
              <span data-label="Tips">{{ fmt(m.tips) }}</span>
              <span data-label="Wins">{{ fmt(m.wins) }}</span>
              <span data-label="Win rate" class="pt-rate"><b>{{ pct(m.winRate) }}%</b><em><u :style="{ width: Math.min(100, m.winRate) + '%' }"></u></em></span>
              <span data-label="Profit / loss" :class="['pt-profit', m.profit >= 0 ? 'pos' : 'neg']">{{ formatMoney(m.profit, true) }}</span>
              <span data-label="Avg. odds">{{ m.avgOdds.toFixed(2) }}</span>
            </div>
          </div>
          <EmptyState v-else title="Trends are waiting for results" message="Prediction trends appear after settled tips are recorded." icon="◎" compact />
        </section>

        <p class="pt-note">Profit assumes a flat 1-unit stake on every tip at the recorded odds. Past results do not guarantee future results.</p>
      </template>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '../services/api';
import { formatMoney, formatNumber, formatShortDate } from '../utils/formatters';
import EmptyState from '../components/EmptyState.vue';
import SkeletonCards from '../components/SkeletonCards.vue';

const ranges = [{ v: 7, l: '7D' }, { v: 30, l: '30D' }, { v: 90, l: '90D' }, { v: 365, l: '12M' }];
const days = ref(365), loading = ref(true), error = ref('');
const summary = ref<any>({ tips: 0, wins: 0, winRate: 0, profit: 0, avgOdds: 0 });
const markets = ref<any[]>([]), distribution = ref<any[]>([]), daily = ref<any[]>([]), mode = ref<'settled' | 'activity'>('settled');
const palette = ['#ed275f', '#7757e8', '#2397ee', '#18c99a', '#ffbd62', '#9da8bb'];
const fmt = (n: number) => formatNumber(n), pct = (n: number) => Number(n || 0).toFixed(1), shortDate = (v: string) => formatShortDate(v);
const trendTitle = computed(() => (mode.value === 'activity' ? 'Prediction activity' : 'Profit and win rate'));
const trendDescription = computed(() => (mode.value === 'activity' ? 'Predictions published each day. Results appear once tips settle.' : 'Daily settled profit (bars) and win rate (line). Tap or hover a day for details.'));

async function load() {
  loading.value = true; error.value = '';
  try {
    const d = (await api.get(`/prediction-trends?days=${days.value}`)).data || {};
    summary.value = d.summary || summary.value; markets.value = d.markets || []; distribution.value = d.distribution || []; daily.value = d.daily || []; mode.value = d.mode || 'settled';
  } catch (e: any) { error.value = e?.message || 'Unable to load prediction trends.'; }
  finally { loading.value = false; }
}
function setDays(v: number) { if (days.value !== v) { days.value = v; hover.value = null; load(); } }

/* ---- chart geometry (everything is computed in SVG units, so nothing distorts) ---- */
const W = 760, H = 300, L = 62, R = 46, T = 14, B = 34;
const plotH = H - T - B, plotW = W - L - R;
const hover = ref<number | null>(null);
const n = computed(() => daily.value.length);
const step = computed(() => plotW / Math.max(1, n.value));
const bw = computed(() => Math.max(1.5, Math.min(22, step.value * 0.62)));
const cx = (i: number) => L + step.value * (i + 0.5);
const scaleMax = computed(() => {
  const vals = daily.value.map((d) => (mode.value === 'activity' ? Number(d.tips || 0) : Math.abs(Number(d.profit || 0))));
  return Math.max(mode.value === 'activity' ? 4 : 100, ...vals);
});
const zeroY = computed(() => (mode.value === 'activity' ? H - B : T + plotH / 2));
const unit = computed(() => (mode.value === 'activity' ? plotH : plotH / 2) / scaleMax.value);
const barH = (d: any) => Math.max(1.5, Math.abs(mode.value === 'activity' ? Number(d.tips || 0) : Number(d.profit || 0)) * unit.value);
const barY = (d: any) => (mode.value === 'activity' || Number(d.profit) >= 0 ? zeroY.value - barH(d) : zeroY.value);
const rateY = (v: number) => T + plotH - (Math.min(100, Math.max(0, v)) / 100) * plotH;
const ratePoints = computed(() => daily.value.filter((d) => d.tips).map((d) => `${cx(daily.value.indexOf(d))},${rateY(Number(d.winRate || 0))}`).join(' '));
const rateDots = computed(() => (n.value > 45 || mode.value === 'activity' ? [] : daily.value.map((d, i) => ({ date: d.date, tips: d.tips, x: cx(i), y: rateY(Number(d.winRate || 0)) })).filter((p) => p.tips)));
const yTicks = computed(() => {
  const m = scaleMax.value;
  if (mode.value === 'activity') return [0, 0.5, 1].map((f) => ({ y: zeroY.value - f * plotH, label: String(Math.round(m * f)) }));
  return [1, 0.5, 0, -0.5, -1].map((f) => ({ y: zeroY.value - f * (plotH / 2), label: axisMoney(m * f) }));
});
const axisMoney = (v: number) => (Math.abs(v) < 0.5 ? '0' : `${v > 0 ? '+' : '−'}${Math.abs(Math.round(v)).toLocaleString()}`);
const rateTicks = computed(() => [100, 50, 0].map((v) => ({ y: rateY(v), label: v + '%' })));
const xLabels = computed(() => { const every = Math.max(1, Math.floor(n.value / 6)); return daily.value.map((d, i) => ({ date: d.date, x: cx(i), i })).filter((l) => l.i % every === 0 || l.i === n.value - 1).filter((l, idx, a) => idx === 0 || l.x - a[idx - 1].x > 56); });
const activeIndex = computed(() => (hover.value !== null ? hover.value : n.value ? n.value - 1 : null));
const active = computed(() => (activeIndex.value !== null ? daily.value[activeIndex.value] : null));
const donutStyle = computed(() => { let a = 0; const parts = distribution.value.slice(0, 6).map((m, i) => { const s = a; a += Number(m.percentage || 0); return `${palette[i]} ${s}% ${a}%`; }); return { background: `conic-gradient(${parts.join(',') || 'var(--line) 0 100%'})` }; });
onMounted(load);
</script>

<style scoped>
.pt{max-width:1180px;padding-bottom:40px}
.pt-hero{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;flex-wrap:wrap;padding:28px 0 20px}
.pt-hero h1{margin:6px 0 8px}.pt-hero p{margin:0;max-width:640px;color:var(--muted);font-size:14px;line-height:1.6}
.pt-seg{display:inline-flex;gap:4px;padding:3px;border-radius:12px;background:var(--surface);border:1px solid var(--line)}
.pt-seg button{border:0;background:transparent;color:var(--ink);font-weight:700;font-size:13px;padding:8px 14px;border-radius:9px;cursor:pointer}
.pt-seg button.active{background:var(--ink);color:var(--surface)}
.pt-error{padding:16px;border:1px solid var(--line);border-radius:14px;background:var(--surface);color:var(--loss)}

.pt-kpis{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;margin-bottom:16px}
.pt-kpis article{display:grid;gap:4px;padding:16px;border:1px solid var(--line);border-radius:14px;background:var(--surface);box-shadow:var(--shadow-panel)}
.pt-kpis span{font-size:11.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--muted)}
.pt-kpis strong{font-size:26px;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap}
.pt-kpis small{font-size:12px;color:var(--muted)}
.pos{color:var(--pitch)!important}.neg{color:var(--loss)!important}

.pt-grid{display:grid;grid-template-columns:minmax(0,1.9fr) minmax(0,1fr);gap:16px;margin-bottom:16px}
.pt-panel{padding:18px;border:1px solid var(--line);border-radius:16px;background:var(--surface);box-shadow:var(--shadow-panel);min-width:0;margin-bottom:0}
section.pt-panel{margin-bottom:16px}
.pt-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.pt-head h2{margin:0;font-size:19px}.pt-head p{margin:4px 0 0;font-size:13px;color:var(--muted);line-height:1.5}
.pt-legend{display:flex;gap:14px;font-size:12px;color:var(--muted)}.pt-legend i{display:inline-block;vertical-align:middle;margin-right:6px}
.pt-legend .bar{width:10px;height:10px;border-radius:3px;background:var(--pitch)}.pt-legend .line{width:16px;height:3px;border-radius:3px;background:var(--signal)}

.pt-readout{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center;padding:9px 12px;margin-bottom:10px;border-radius:10px;background:var(--surface-2);font-size:13px;color:var(--muted)}
.pt-readout b{color:var(--ink)}
.pt-chart-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch}
.pt-chart{display:block;width:100%;min-width:560px;height:auto}
.pt-chart text{font-size:11px;fill:var(--muted);font-family:var(--font-body)}
.pt-chart .grid line{stroke:var(--line-soft)}.pt-chart .zero{stroke:var(--line);stroke-width:1.2}.pt-chart .guide{stroke:var(--ink);stroke-opacity:.25;stroke-dasharray:3 3}
.pt-chart .pos-bar{fill:var(--pitch);opacity:.85}.pt-chart .neg-bar{fill:var(--loss);opacity:.85}
.pt-chart .rate{fill:none;stroke:var(--signal);stroke-width:2.2;stroke-linejoin:round;stroke-linecap:round}.pt-chart .dot{fill:var(--surface);stroke:var(--signal);stroke-width:2}
.pt-chart .hit{fill:transparent;cursor:crosshair}

.pt-donut-wrap{display:grid;gap:18px;justify-items:center}
.pt-donut{position:relative;width:176px;height:176px;border-radius:50%;display:grid;place-items:center}
.pt-donut::after{content:'';position:absolute;inset:26px;border-radius:50%;background:var(--surface)}
.pt-donut>div{position:relative;z-index:1;display:grid;text-align:center}.pt-donut strong{font-size:26px;color:var(--ink)}.pt-donut span{font-size:12px;color:var(--muted)}
.pt-legend-list{list-style:none;margin:0;padding:0;display:grid;gap:8px;width:100%}
.pt-legend-list li{display:grid;grid-template-columns:12px minmax(0,1fr) auto;gap:10px;align-items:center;font-size:13px}
.pt-legend-list i{width:10px;height:10px;border-radius:3px}.pt-legend-list span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ink)}

.pt-table{display:grid;gap:2px}
.pt-tr{display:grid;grid-template-columns:minmax(0,2.2fr) .7fr .7fr 1.5fr 1.1fr .9fr;gap:12px;align-items:center;padding:11px 10px;border-radius:10px;font-size:14px;color:var(--ink)}
.pt-tr:not(.pt-th):nth-child(odd){background:var(--surface-2)}
.pt-th{font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--muted)}
.pt-name{display:flex;align-items:center;gap:10px;min-width:0}.pt-name strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pt-name i{flex:none;width:24px;height:24px;border-radius:8px;display:grid;place-items:center;color:#fff;font-size:12px;font-style:normal;font-weight:800}
.pt-rate{display:grid;gap:5px}.pt-rate em{display:block;height:5px;border-radius:99px;background:var(--line-soft);overflow:hidden}.pt-rate u{display:block;height:100%;background:var(--pitch);border-radius:inherit}
.pt-profit{font-weight:800}
.pt-note{margin:4px 0 0;font-size:12px;color:var(--muted);line-height:1.5}

@media (max-width:1000px){.pt-kpis{grid-template-columns:repeat(3,minmax(0,1fr))}.pt-grid{grid-template-columns:1fr}.pt-donut-wrap{grid-template-columns:auto 1fr;align-items:center;justify-items:stretch}.pt-donut{justify-self:center}}
@media (max-width:700px){
  .pt-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.pt-kpis strong{font-size:20px}.pt-kpis article:last-child{grid-column:1 / -1}
  .pt-seg{width:100%}.pt-seg button{flex:1}
  .pt-donut-wrap{grid-template-columns:1fr;justify-items:center}
  .pt-th{display:none}
  .pt-tr{grid-template-columns:1fr 1fr;gap:8px 12px;padding:14px;border:1px solid var(--line);border-radius:12px;background:var(--surface)!important;margin-bottom:8px}
  .pt-table{gap:0}
  .pt-name{grid-column:1 / -1}
  .pt-tr>span[data-label]:not(.pt-name)::before{content:attr(data-label);display:block;font-size:10.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--muted);margin-bottom:2px}
}
</style>
