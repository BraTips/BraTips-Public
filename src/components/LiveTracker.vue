<template>
  <section class="lt" :class="[`k-${tracker?.kind || 'football'}`, { live: tracker?.status.state === 'in' }]" aria-label="Live match tracker">
    <SkeletonCards v-if="!tracker && !failed" variant="detail" />
    <div v-else-if="!tracker" class="lt-empty"><b>Tracker unavailable</b>We could not load live data for this game right now. It retries automatically.</div>

    <template v-else>
      <header class="lt-bar">
        <span class="lt-state" :class="tracker.status.state"><i v-if="tracker.status.state === 'in'" class="bt-live-dot"></i>{{ stateText }}</span>
        <span v-if="tracker.status.clock && tracker.status.state === 'in'" class="lt-clock num">{{ clockText }}</span>
        <span class="lt-upd">{{ tracker.source === 'espn' ? 'Updated ' + ago : 'Basic score only' }}</span>
      </header>

      <!-- Progress through the game, with real events pinned on it. -->
      <div class="lt-progress" role="img" :aria-label="`Game is ${Math.round(tracker.progress * 100)}% complete`">
        <div class="lt-track"><i :style="{ width: tracker.progress * 100 + '%' }"></i></div>
        <template v-if="tracker.kind === 'football'">
          <span v-for="m in pins" :key="m.id" class="lt-pin" :class="[m.type, m.team]" :style="{ left: m.left + '%' }" :title="`${m.clock} ${m.text}`"></span>
        </template>
        <div class="lt-ticks"><span v-for="t in ticks" :key="t.label" :style="{ left: t.left + '%' }">{{ t.label }}</span></div>
      </div>

      <!-- Sport specific live situation. -->
      <div v-if="tracker.kind === 'mlb' && sit" class="lt-sit lt-mlb">
        <svg viewBox="0 0 120 120" width="120" height="120" role="img" aria-label="Runners on base">
          <path d="M60 14 106 60 60 106 14 60Z" fill="none" stroke="var(--line)" stroke-width="2"/>
          <rect v-for="(b, i) in bases" :key="i" :x="b.x - 9" :y="b.y - 9" width="18" height="18" :transform="`rotate(45 ${b.x} ${b.y})`" :class="{ on: sit.bases[i] }" class="lt-base"/>
          <circle cx="60" cy="106" r="6" fill="var(--muted)"/>
        </svg>
        <div class="lt-count">
          <div><small>Balls</small><span><i v-for="n in 4" :key="n" :class="{ on: n <= sit.balls }"></i></span></div>
          <div><small>Strikes</small><span><i v-for="n in 3" :key="n" :class="{ on: n <= sit.strikes, k: true }"></i></span></div>
          <div><small>Outs</small><span><i v-for="n in 3" :key="n" :class="{ on: n <= sit.outs, k: true }"></i></span></div>
        </div>
        <div class="lt-duel"><div v-if="sit.pitcher"><small>Pitching</small><b>{{ sit.pitcher }}</b></div><div v-if="sit.batter"><small>At bat</small><b>{{ sit.batter }}</b></div></div>
      </div>

      <div v-if="tracker.kind === 'nfl' && sit" class="lt-sit lt-nfl">
        <div class="lt-field" role="img" aria-label="Field position">
          <span class="lt-zone l">{{ tracker.home.abbr }}</span><span class="lt-zone r">{{ tracker.away.abbr }}</span>
          <i v-for="n in 9" :key="n" class="lt-yard" :style="{ left: n * 10 + '%' }"></i>
          <b v-if="ballPct !== null" class="lt-ball" :style="{ left: ballPct + '%' }" :class="sit.possession"></b>
        </div>
        <div class="lt-dd"><b>{{ sit.text || 'Drive in progress' }}</b><small v-if="sit.possessionText">{{ sit.possessionText }}</small><span v-if="sit.redZone" class="lt-rz">Red zone</span></div>
        <p v-if="sit.lastPlay" class="lt-last">{{ sit.lastPlay }}</p>
      </div>

      <!-- Lead over time (from real scoring plays). -->
      <div v-if="lead.length > 1" class="lt-lead">
        <div class="lt-sub"><b>Score flow</b><span><i class="h"></i>{{ tracker.home.abbr || tracker.home.name }} ahead<i class="a"></i>{{ tracker.away.abbr || tracker.away.name }} ahead</span></div>
        <svg :viewBox="`0 0 ${LW} ${LH}`" preserveAspectRatio="none" role="img" aria-label="Lead changes over the game">
          <line :x1="0" :x2="LW" :y1="LH / 2" :y2="LH / 2" stroke="var(--line)" stroke-width="1"/>
          <path :d="leadArea.home" class="h"/><path :d="leadArea.away" class="a"/>
          <polyline :points="leadLine" fill="none" stroke="var(--ink)" stroke-width="1.6" vector-effect="non-scaling-stroke"/>
        </svg>
      </div>

      <!-- Score by period. -->
      <div v-if="tracker.periods.length" class="lt-box" role="table" aria-label="Score by period">
        <div class="lt-row head" role="row"><span role="columnheader"></span><span v-for="p in tracker.periods" :key="p.label" role="columnheader">{{ p.label }}</span><b role="columnheader">{{ totalLabel }}</b></div>
        <div class="lt-row" role="row"><span class="nm" role="cell">{{ tracker.home.abbr || tracker.home.name }}</span><span v-for="p in tracker.periods" :key="p.label" role="cell">{{ p.home || '–' }}</span><b role="cell">{{ tracker.home.score }}</b></div>
        <div class="lt-row" role="row"><span class="nm" role="cell">{{ tracker.away.abbr || tracker.away.name }}</span><span v-for="p in tracker.periods" :key="p.label" role="cell">{{ p.away || '–' }}</span><b role="cell">{{ tracker.away.score }}</b></div>
      </div>

      <!-- Timeline. -->
      <div class="lt-tl">
        <div class="lt-sub"><b>{{ tracker.kind === 'football' ? 'Match events' : 'Play by play' }}</b>
          <label v-if="tracker.kind !== 'football'" class="lt-only"><input v-model="scoringOnly" type="checkbox" /> Scoring only</label>
        </div>
        <ol v-if="shownEvents.length" class="lt-events">
          <li v-for="e in shownEvents" :key="e.id" :class="[e.type, e.team, { scoring: e.scoring }]">
            <span class="lt-when num">{{ whenLabel(e) }}</span>
            <i class="lt-ico" aria-hidden="true">{{ icon(e) }}</i>
            <span class="lt-what"><b>{{ headline(e) }}</b><small v-if="detail(e)">{{ detail(e) }}</small></span>
            <span v-if="e.score" class="lt-sc num">{{ e.score.home }}–{{ e.score.away }}</span>
          </li>
        </ol>
        <div v-else class="lt-none">{{ tracker.status.state === 'pre' ? 'Events appear here once the game starts.' : 'No events reported yet.' }}</div>
      </div>

      <!-- Team stats. -->
      <div v-if="tracker.stats.length" class="lt-stats">
        <div class="lt-sub"><b>Team stats</b></div>
        <div v-for="s in tracker.stats" :key="s.label" class="lt-stat">
          <div><b class="num">{{ s.home }}</b><span>{{ s.label }}</span><b class="num">{{ s.away }}</b></div>
          <div v-if="s.bar" class="lt-sbar"><i :style="{ width: share(s) + '%' }"></i></div>
        </div>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { api } from '../services/api';
import SkeletonCards from './SkeletonCards.vue';

interface Ev { id: string; clock: string; period: number | null; type: string; team: 'home' | 'away' | null; text: string; player?: string; scoring: boolean; score?: { home: number; away: number } }
interface Stat { label: string; home: string; away: string; homeValue: number | null; awayValue: number | null; bar: boolean }
interface Tracker {
  kind: 'football' | 'basketball' | 'nfl' | 'mlb';
  status: { state: 'pre' | 'in' | 'post'; detail: string; short: string; period: number; clock: string; minute: number | null; halftime: boolean };
  progress: number;
  home: { name: string; abbr: string; logo: string; color: string | null; score: number };
  away: { name: string; abbr: string; logo: string; color: string | null; score: number };
  periods: { label: string; home: string; away: string }[];
  events: Ev[]; stats: Stat[]; situation: any; venue?: string; source: 'espn' | 'database'; updatedAt: string;
}

const props = defineProps<{ url: string }>();
const emit = defineEmits<{ (e: 'update', t: Tracker): void }>();

const tracker = ref<Tracker | null>(null);
const failed = ref(false);
const scoringOnly = ref(false);
const now = ref(Date.now());
let timer: number | undefined, tick: number | undefined, stopped = false;

async function load() {
  try {
    const r: any = await api.get(`${props.url}${props.url.includes('?') ? '&' : '?'}_=${Date.now()}`);
    if (r?.data) { tracker.value = r.data; failed.value = false; emit('update', r.data); } else failed.value = true;
  } catch { if (!tracker.value) failed.value = true; }
}
function schedule() {
  if (stopped) return;
  const live = tracker.value?.status.state === 'in';
  const wait = document.hidden ? 60000 : live ? 10000 : tracker.value?.status.state === 'post' ? 300000 : 30000;
  timer = window.setTimeout(async () => { await load(); schedule(); }, wait);
}
onMounted(async () => { await load(); schedule(); tick = window.setInterval(() => { now.value = Date.now(); }, 5000); });
onUnmounted(() => { stopped = true; if (timer) clearTimeout(timer); if (tick) clearInterval(tick); });
watch(() => props.url, async () => { tracker.value = null; failed.value = false; await load(); });

const stateText = computed(() => {
  const s = tracker.value!.status;
  if (s.state === 'in') return s.halftime ? 'Half time' : s.short || 'Live';
  return s.state === 'post' ? (tracker.value!.kind === 'football' ? 'Full time' : 'Final') : 'Not started';
});
const clockText = computed(() => {
  const t = tracker.value!;
  if (t.status.halftime) return '';
  if (t.kind === 'football') return t.status.clock;
  if (t.kind === 'mlb') return '';
  return `Q${t.status.period > 4 ? 'OT' : t.status.period} ${t.status.clock}`;
});
const ago = computed(() => { const s = Math.max(0, Math.round((now.value - new Date(tracker.value!.updatedAt).getTime()) / 1000)); return s < 8 ? 'just now' : s < 90 ? `${s}s ago` : `${Math.round(s / 60)} min ago`; });
const totalLabel = computed(() => (tracker.value?.kind === 'mlb' ? 'R' : 'T'));

const pins = computed(() => (tracker.value?.events || []).filter((e) => ['goal', 'own-goal', 'penalty', 'red', 'yellow'].includes(e.type) && e.team).map((e) => {
  const m = String(e.clock).match(/^(\d+)'?(?:\+(\d+))?/); const min = m ? Number(m[1]) + (m[2] ? Number(m[2]) : 0) : 0;
  return { ...e, left: Math.max(1, Math.min(99, (Math.min(min, 90) / 90) * 100)) };
}));
const ticks = computed(() => {
  const k = tracker.value?.kind;
  if (k === 'football') return [{ label: '0', left: 0 }, { label: 'HT', left: 50 }, { label: '90', left: 100 }];
  if (k === 'basketball') return [1, 2, 3, 4].map((n, i) => ({ label: `Q${n}`, left: i * 25 + 12.5 }));
  if (k === 'nfl') return [1, 2, 3, 4].map((n, i) => ({ label: `Q${n}`, left: i * 25 + 12.5 }));
  return [1, 3, 5, 7, 9].map((n) => ({ label: String(n), left: ((n - 0.5) / 9) * 100 }));
});

const sit = computed(() => tracker.value?.situation || null);
// Diamond: first base on the right, second at the top, third on the left (order matches situation.bases).
const bases = [{ x: 106, y: 60 }, { x: 60, y: 14 }, { x: 14, y: 60 }];
const ballPct = computed<number | null>(() => {
  const t = tracker.value; const s = sit.value; if (!t || !s?.possessionText) return null;
  const m = String(s.possessionText).match(/([A-Za-z]{2,4})\s+(\d{1,2})$/); if (!m) return null;
  const yd = Math.min(50, Number(m[2]));
  // Home defends the left end zone: a ball on the home team's own N yard line sits N yards from the left goal line.
  const fromLeft = m[1].toUpperCase() === (t.home.abbr || '').toUpperCase() ? yd : 100 - yd;
  return 8 + (fromLeft / 100) * 84;
});

// Score-flow chart from scoring plays that carry a running score.
const LW = 400, LH = 90;
const lead = computed(() => {
  const t = tracker.value; if (!t || t.kind === 'football') return [] as number[];
  const pts = [0]; for (const e of t.events) if (e.scoring && e.score) pts.push(e.score.home - e.score.away);
  return pts;
});
const leadMax = computed(() => Math.max(3, ...lead.value.map((v) => Math.abs(v))));
const leadXY = computed(() => lead.value.map((v, i) => [(i / Math.max(1, lead.value.length - 1)) * LW, LH / 2 - (v / leadMax.value) * (LH / 2 - 4)] as const));
const leadLine = computed(() => leadXY.value.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '));
const leadArea = computed(() => {
  const mid = LH / 2, pts = leadXY.value; if (pts.length < 2) return { home: '', away: '' };
  const build = (sign: 1 | -1) => {
    let d = `M0 ${mid}`;
    for (const [x, y] of pts) { const above = (mid - y) * sign; d += ` L${x.toFixed(1)} ${(above > 0 ? y : mid).toFixed(1)}`; }
    return `${d} L${LW} ${mid}Z`;
  };
  return { home: build(1), away: build(-1) };
});

const shownEvents = computed(() => {
  const list = (tracker.value?.events || []).filter((e) => (scoringOnly.value ? e.scoring : e.type !== 'play' || tracker.value!.kind !== 'football'));
  return [...list].reverse().slice(0, 60);
});
function whenLabel(e: Ev) {
  const k = tracker.value!.kind;
  if (k === 'football') return e.clock ? (/'|\+/.test(e.clock) ? e.clock : `${e.clock}'`) : '–';
  if (k === 'mlb') return e.clock || '';
  return e.period ? `${e.period > 4 ? 'OT' : 'Q' + e.period} ${e.clock}` : e.clock;
}
function icon(e: Ev) {
  return ({ goal: '⚽', 'own-goal': '⚽', penalty: '⚽', 'missed-penalty': '✕', yellow: '▮', red: '▮', sub: '⇄', var: 'V', period: '⏱', score: '●', play: '·' } as Record<string, string>)[e.type] || '·';
}
function headline(e: Ev) {
  const k = tracker.value!.kind;
  if (k !== 'football') return e.text;
  const name = e.team === 'home' ? tracker.value!.home.name : e.team === 'away' ? tracker.value!.away.name : '';
  const label = ({ goal: 'Goal', 'own-goal': 'Own goal', penalty: 'Penalty scored', 'missed-penalty': 'Penalty missed', yellow: 'Yellow card', red: 'Red card', sub: 'Substitution', var: 'VAR check' } as Record<string, string>)[e.type];
  return label ? `${label}${name ? ' · ' + name : ''}` : e.text;
}
function detail(e: Ev) {
  if (tracker.value!.kind !== 'football') return '';
  if (e.type === 'period' || e.type === 'play') return '';
  return e.player || e.text;
}
function share(s: Stat) { const a = s.homeValue ?? 0, b = s.awayValue ?? 0; return a + b > 0 ? Math.round((a / (a + b)) * 100) : 50; }
</script>

<style scoped>
.lt { display: grid; gap: 18px; }
.lt-empty { padding: 18px; border-radius: 12px; background: var(--surface-2); color: var(--muted); display: grid; gap: 4px; font-size: 14px; }
.lt-empty b { color: var(--ink); }
.lt-bar { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.lt-state { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: 999px; font: 700 12.5px var(--font-body); background: var(--surface-2); color: var(--ink); }
.lt-state.in { background: var(--signal); color: #fff; }
.lt-clock { font: 800 22px/1 var(--font-display); }
.lt-upd { margin-left: auto; font-size: 12px; color: var(--muted); }

.lt-progress { position: relative; padding-bottom: 20px; }
.lt-track { height: 8px; border-radius: 99px; background: var(--line); overflow: hidden; }
.lt-track i { display: block; height: 100%; background: var(--pitch); border-radius: 99px; transition: width .6s ease; }
.lt.live .lt-track i { background: linear-gradient(90deg, var(--pitch), var(--signal)); }
.lt-pin { position: absolute; top: -3px; width: 14px; height: 14px; margin-left: -7px; border-radius: 50%; border: 2px solid var(--surface); background: var(--pitch); box-shadow: 0 0 0 1px var(--line); }
.lt-pin.away { top: 4px; background: var(--ink); }
.lt-pin.yellow { background: #e9b824; border-radius: 3px; }
.lt-pin.red { background: var(--loss); border-radius: 3px; }
.lt-ticks { position: absolute; left: 0; right: 0; bottom: 0; height: 14px; font-size: 11px; color: var(--muted); }
.lt-ticks span { position: absolute; transform: translateX(-50%); }
.lt-ticks span:first-child { transform: none; }
.lt-ticks span:last-child { transform: translateX(-100%); }
.lt.k-basketball .lt-ticks span:first-child, .lt.k-basketball .lt-ticks span:last-child, .lt.k-nfl .lt-ticks span:first-child, .lt.k-nfl .lt-ticks span:last-child, .lt.k-mlb .lt-ticks span:first-child, .lt.k-mlb .lt-ticks span:last-child { transform: translateX(-50%); }

.lt-sit { display: grid; gap: 12px; padding: 16px; border-radius: 14px; background: var(--surface-2); }
.lt-mlb { grid-template-columns: auto auto minmax(0, 1fr); align-items: center; gap: 22px; }
.lt-base { fill: var(--line); stroke: var(--muted); stroke-width: 1; }
.lt-base.on { fill: var(--gold); stroke: var(--gold); }
.lt-count { display: grid; gap: 8px; }
.lt-count div { display: grid; grid-template-columns: 56px auto; align-items: center; gap: 8px; }
.lt-count small, .lt-duel small, .lt-dd small { color: var(--muted); font-size: 12px; }
.lt-count span { display: flex; gap: 5px; }
.lt-count i { width: 12px; height: 12px; border-radius: 50%; background: var(--line); }
.lt-count i.on { background: var(--pitch); }
.lt-count i.on.k { background: var(--loss); }
.lt-duel { display: grid; gap: 8px; min-width: 0; }
.lt-duel b { display: block; font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.lt-field { position: relative; height: 64px; border-radius: 10px; background: color-mix(in srgb, var(--pitch) 85%, #000); overflow: hidden; }
.lt-zone { position: absolute; top: 0; bottom: 0; width: 8%; display: grid; place-items: center; font: 800 11px var(--font-display); color: #fff; background: rgba(0,0,0,.28); letter-spacing: .04em; }
.lt-zone.l { left: 0; } .lt-zone.r { right: 0; }
.lt-yard { position: absolute; top: 0; bottom: 0; width: 1px; background: rgba(255,255,255,.28); margin-left: 0; }
.lt-ball { position: absolute; top: 50%; width: 18px; height: 12px; margin: -6px 0 0 -9px; border-radius: 50%; background: #8a5a2b; box-shadow: 0 0 0 2px #fff; }
.lt-dd { display: flex; align-items: baseline; flex-wrap: wrap; gap: 8px 12px; }
.lt-dd b { font: 800 20px/1.1 var(--font-display); }
.lt-rz { padding: 2px 8px; border-radius: 99px; background: var(--loss); color: #fff; font-size: 11.5px; font-weight: 700; }
.lt-last { margin: 0; font-size: 13.5px; color: var(--muted); }

.lt-sub { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 8px; }
.lt-sub b { font: 800 16px var(--font-display); text-transform: uppercase; }
.lt-sub span { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--muted); }
.lt-sub span i { width: 10px; height: 10px; border-radius: 2px; margin-left: 8px; }
.lt-sub span i.h { background: var(--pitch); } .lt-sub span i.a { background: var(--ink); }
.lt-lead svg { width: 100%; height: 90px; display: block; border-radius: 10px; background: var(--surface-2); }
.lt-lead path.h { fill: color-mix(in srgb, var(--pitch) 55%, transparent); }
.lt-lead path.a { fill: color-mix(in srgb, var(--ink) 40%, transparent); }
.lt-only { font-size: 12.5px; color: var(--muted); display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }

.lt-box { border: 1px solid var(--line); border-radius: 12px; overflow-x: auto; }
.lt-row { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(34px, 1fr); grid-template-columns: 64px; align-items: center; gap: 0; padding: 9px 12px; font-variant-numeric: tabular-nums; text-align: center; min-width: max-content; width: 100%; }
.lt-row + .lt-row { border-top: 1px solid var(--line-soft); }
.lt-row.head { color: var(--muted); font-size: 12px; background: var(--surface-2); }
.lt-row .nm { text-align: left; font-weight: 700; }
.lt-row b { font: 800 17px var(--font-display); }

.lt-events { list-style: none; margin: 0; padding: 0 6px 0 0; max-height: 520px; overflow-y: auto; overscroll-behavior: contain; }
.lt-events li { display: grid; grid-template-columns: 62px 26px minmax(0, 1fr) auto; gap: 8px; align-items: start; padding: 10px 0; border-top: 1px solid var(--line-soft); }
.lt-events li:first-child { border-top: 0; }
.lt-when { font: 700 14px var(--font-display); color: var(--muted); text-align: right; padding-top: 2px; }
.lt-ico { width: 24px; height: 24px; display: grid; place-items: center; font-style: normal; font-size: 13px; border-radius: 50%; background: var(--surface-2); color: var(--muted); }
.lt-events li.goal .lt-ico, .lt-events li.penalty .lt-ico, .lt-events li.own-goal .lt-ico, .lt-events li.scoring .lt-ico { background: var(--pitch); color: #fff; }
.lt-events li.yellow .lt-ico { background: #e9b824; color: #e9b824; border-radius: 4px; }
.lt-events li.red .lt-ico { background: var(--loss); color: var(--loss); border-radius: 4px; }
.lt-events li.missed-penalty .lt-ico { background: var(--loss); color: #fff; }
.lt-what { display: flex; flex-direction: column; min-width: 0; }
.lt-what b { font-weight: 600; font-size: 14px; line-height: 1.35; overflow-wrap: anywhere; }
.lt-what small { color: var(--muted); font-size: 12.5px; }
.lt-events li.play:not(.scoring) .lt-what b { font-weight: 400; color: var(--muted); }
.lt-events li.scoring .lt-what b { color: var(--ink); }
.lt-events li.away.goal .lt-what b, .lt-events li.away.penalty .lt-what b { text-align: left; }
.lt-sc { font: 800 16px var(--font-display); }
.lt-none { padding: 16px; border-radius: 12px; background: var(--surface-2); color: var(--muted); font-size: 14px; }

.lt-stat { margin-bottom: 11px; }
.lt-stat > div:first-child { display: grid; grid-template-columns: 70px 1fr 70px; align-items: center; font-size: 13.5px; }
.lt-stat > div:first-child span { text-align: center; color: var(--muted); }
.lt-stat > div:first-child b:last-child { text-align: right; }
.lt-stat b { font: 800 17px var(--font-display); }
.lt-sbar { height: 7px; border-radius: 99px; background: var(--ink); overflow: hidden; margin-top: 4px; }
.lt-sbar i { display: block; height: 100%; background: var(--pitch); }

@media (max-width: 560px) {
  .lt-mlb { grid-template-columns: auto 1fr; }
  .lt-duel { grid-column: 1 / -1; grid-template-columns: 1fr 1fr; }
  .lt-events li { grid-template-columns: 52px 24px minmax(0, 1fr) auto; gap: 6px; }
  .lt-upd { margin-left: 0; width: 100%; }
}
@media (prefers-reduced-motion: reduce) { .lt-track i { transition: none; } }
</style>
