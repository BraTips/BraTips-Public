<template>
  <section class="pt" :style="{ '--hc': colors.home, '--ac': colors.away }" aria-label="Live pitch tracker">
    <header class="pt-top">
      <div class="pt-side home"><i></i><b>{{ tracker.home.abbr || tracker.home.name }}</b><span class="num">{{ tracker.home.score }}</span></div>
      <div class="pt-zone" aria-live="polite">
        <template v-if="tracker.status.state === 'in'"><small>{{ attackingLabel }}</small><b>{{ zoneText }}</b></template>
        <template v-else-if="tracker.status.state === 'post'"><small>Full time</small><b>{{ tracker.home.score }} – {{ tracker.away.score }}</b></template>
        <template v-else><small>Kick-off</small><b>Waiting for the teams</b></template>
      </div>
      <div class="pt-side away"><span class="num">{{ tracker.away.score }}</span><b>{{ tracker.away.abbr || tracker.away.name }}</b><i></i></div>
    </header>

    <div class="pt-stage">
      <svg class="pt-svg" :viewBox="`0 0 ${PW} ${PH}`" role="img" :aria-label="`Estimated ball position: ${zoneText}`">
        <defs>
          <linearGradient id="pt-heat-r" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".22"/></linearGradient>
          <linearGradient id="pt-heat-l" x1="1" x2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".22"/></linearGradient>
          <radialGradient id="pt-shade" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient>
        </defs>
        <rect :width="PW" :height="PH" fill="#17803f"/>
        <rect v-for="n in 10" :key="n" :x="(n - 1) * 10.5" y="0" width="10.5" :height="PH" :fill="n % 2 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.05)'"/>
        <rect v-if="heat > 0.02" class="pt-heat" :x="PW / 2" y="0" :width="PW / 2" :height="PH" fill="url(#pt-heat-r)" :opacity="Math.min(1, heat * 2)"/>
        <rect v-if="heat < -0.02" class="pt-heat" x="0" y="0" :width="PW / 2" :height="PH" fill="url(#pt-heat-l)" :opacity="Math.min(1, -heat * 2)"/>
        <g class="pt-lines" fill="none" stroke="rgba(255,255,255,.85)" stroke-width=".35">
          <rect x="1" y="1" :width="PW - 2" :height="PH - 2"/>
          <line :x1="PW / 2" y1="1" :x2="PW / 2" :y2="PH - 1"/>
          <circle :cx="PW / 2" :cy="PH / 2" r="9.15"/>
          <rect x="1" y="13.85" width="16.5" height="40.3"/><rect :x="PW - 17.5" y="13.85" width="16.5" height="40.3"/>
          <rect x="1" y="24.85" width="5.5" height="18.3"/><rect :x="PW - 6.5" y="24.85" width="5.5" height="18.3"/>
          <path d="M17.5 27.3a9.15 9.15 0 0 1 0 13.4"/><path :d="`M${PW - 17.5} 27.3a9.15 9.15 0 0 0 0 13.4`"/>
          <rect x="-1.2" y="29.2" width="2.2" height="9.6" stroke-width=".5"/><rect :x="PW - 1" y="29.2" width="2.2" height="9.6" stroke-width=".5"/>
        </g>
        <g fill="rgba(255,255,255,.9)"><circle :cx="PW / 2" :cy="PH / 2" r=".5"/><circle cx="11" cy="34" r=".45"/><circle :cx="PW - 11" cy="34" r=".45"/></g>
        <rect :width="PW" :height="PH" fill="url(#pt-shade)" pointer-events="none"/>

        <!-- Players in the confirmed starting formation. They shift with the pressure and lean toward the ball. -->
        <g v-for="p in players" :key="p.key" class="pt-player" :class="[p.side, { hot: p.hot }]" :style="{ transform: `translate(${p.x}px, ${p.y}px)` }">
          <title>{{ p.name }}</title>
          <circle r="2" class="dot"/><text y=".55" text-anchor="middle" class="jn">{{ p.jersey }}</text>
          <template v-if="p.hot"><circle r="3.2" class="ring"/><g class="tag"><rect x="-9" y="-7.2" width="18" height="3.6" rx="1.8"/><text y="-4.7" text-anchor="middle">{{ p.short }}</text></g></template>
        </g>

        <polyline v-if="trailPts" :points="trailPts" class="pt-trail" fill="none"/>
        <g class="pt-ball" :style="{ transform: `translate(${ball.x}px, ${ball.y}px)` }">
          <circle r="3.2" class="pulse" :class="{ live: tracker.status.state === 'in' }"/>
          <ellipse cx=".5" cy="1.2" rx="1.2" ry=".5" fill="rgba(0,0,0,.35)"/>
          <circle r="1.25" fill="#fff" stroke="#111" stroke-width=".25"/>
          <path d="M0-.55 .52-.17.32.45h-.64l-.2-.62z" fill="#111"/>
        </g>
      </svg>

      <div v-if="caption" :key="caption.id" class="pt-caption" :class="caption.kind"><em>{{ caption.clock || '' }}</em><span>{{ caption.text }}</span></div>
      <Transition name="goal"><div v-if="flash" class="pt-goal" :class="flash.team"><b>GOAL</b><span>{{ flash.text }}</span></div></Transition>
      <span class="pt-tag">Estimated from live events</span>
    </div>

    <div class="pt-mom">
      <div class="pt-sub"><b>Attack momentum</b><span><i class="h"></i>{{ tracker.home.abbr || tracker.home.name }}<i class="a"></i>{{ tracker.away.abbr || tracker.away.name }}</span></div>
      <svg v-if="bins.length" :viewBox="`0 0 ${MW} ${MH}`" class="pt-mom-svg" preserveAspectRatio="none" role="img" aria-label="Which team attacked more, in 5 minute blocks">
        <line x1="0" :x2="MW" :y1="MH / 2" :y2="MH / 2" stroke="var(--line)"/>
        <line v-if="halfX !== null" :x1="halfX" :x2="halfX" y1="0" :y2="MH" stroke="var(--muted)" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>
        <g v-for="(b, i) in bins" :key="b.start">
          <rect :x="i * bw + 1.5" :y="MH / 2 - hgt(b.home)" :width="Math.max(2, bw - 3)" :height="hgt(b.home)" rx="2" class="mh"/>
          <rect :x="i * bw + 1.5" :y="MH / 2" :width="Math.max(2, bw - 3)" :height="hgt(b.away)" rx="2" class="ma"/>
        </g>
        <line v-if="nowX !== null" :x1="nowX" :x2="nowX" y1="0" :y2="MH" class="now"/>
      </svg>
      <div class="pt-axis"><span>0'</span><span>45'</span><span>90'</span></div>
      <div class="pt-press" :title="`Share of recent attacking: ${Math.round(press * 100)}% / ${Math.round((1 - press) * 100)}%`">
        <b class="num">{{ Math.round(press * 100) }}%</b><div><i :style="{ width: press * 100 + '%' }"></i></div><b class="num">{{ Math.round((1 - press) * 100) }}%</b>
      </div>
      <small class="pt-foot">Recent pressure from shots, corners, free kicks and fouls won, last 10 minutes.</small>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { PW, PH, ballFor, zoneLabel, momentum, pressure, formationPoints, type FeedItem, type Pt } from '../utils/pitch';

interface Lineup { formation: string; players: { name: string; jersey: string; pos: string; place: number }[] }
interface T {
  status: { state: 'pre' | 'in' | 'post'; minute: number | null; halftime: boolean; clock: string };
  home: { name: string; abbr: string; color: string | null; score: number }; away: { name: string; abbr: string; color: string | null; score: number };
  feed: FeedItem[]; lineups: { home: Lineup | null; away: Lineup | null };
}
const props = defineProps<{ tracker: T }>();

// Team colours: use the club colours, but never let both sides look alike.
function hexToRgb(h: string) { const m = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(m.slice(i, i + 2), 16) || 0); }
const colors = computed(() => {
  const h = props.tracker.home.color || '#e8245c'; let a = props.tracker.away.color || '#1f6fe5';
  const [r1, g1, b1] = hexToRgb(h), [r2, g2, b2] = hexToRgb(a);
  if (Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2) < 140) a = '#ffd23f';
  return { home: h, away: a };
});

const ball = ref<Pt>({ x: PW / 2, y: PH / 2 });
const trail = ref<Pt[]>([]);
const caption = ref<FeedItem | null>(null);
const flash = ref<{ text: string; team: string } | null>(null);
const seen = new Set<string>();
let queue: FeedItem[] = [], runner: number | undefined, flashTimer: number | undefined, primed = false;

const trailPts = computed(() => (trail.value.length > 1 ? trail.value.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') : ''));

function apply(item: FeedItem, animateFlash: boolean) {
  const next = ballFor(item, trail.value.length ? trail.value[trail.value.length - 1] : null);
  ball.value = next; trail.value = [...trail.value, next].slice(-4); caption.value = item;
  if (animateFlash && item.kind === 'goal') {
    flash.value = { text: item.text.replace(/^goal!\s*/i, '').slice(0, 90), team: item.team || '' };
    window.clearTimeout(flashTimer); flashTimer = window.setTimeout(() => { flash.value = null; }, 6000);
  }
}
function pump() {
  if (runner) return;
  runner = window.setInterval(() => {
    const it = queue.shift();
    if (!it) { window.clearInterval(runner); runner = undefined; return; }
    apply(it, true);
  }, 1700);
}

watch(() => props.tracker.feed, (feed) => {
  if (props.tracker.status.state !== 'in') { ball.value = { x: PW / 2, y: PH / 2 }; if (!primed) { trail.value = []; caption.value = feed[feed.length - 1] || null; primed = true; } return; }
  if (!primed) {
    // First load while live: jump straight to where the game is now, with a short trail of the latest moves.
    primed = true; feed.forEach((f) => seen.add(f.id));
    trail.value = []; feed.slice(-5, -1).forEach((f) => apply(f, false)); const last = feed[feed.length - 1]; if (last) apply(last, false);
    return;
  }
  const fresh = feed.filter((f) => !seen.has(f.id)); fresh.forEach((f) => seen.add(f.id));
  if (!fresh.length) return;
  queue = [...queue, ...fresh].slice(-8); pump();
}, { immediate: true });
onBeforeUnmount(() => { window.clearInterval(runner); window.clearTimeout(flashTimer); });

const nowMin = computed(() => props.tracker.status.minute ?? (props.tracker.status.state === 'post' ? 90 : 0));
const press = computed(() => pressure(props.tracker.feed, nowMin.value));
const heat = computed(() => (press.value - 0.5) * 2);
const attacking = computed<'home' | 'away' | null>(() => {
  const c = caption.value; if (!c || !c.team || props.tracker.status.state !== 'in') return null;
  if (['foul', 'card'].includes(c.kind)) return c.team === 'home' ? 'away' : 'home';
  if (['kickoff', 'halftime', 'fulltime', 'sub'].includes(c.kind)) return null;
  return c.team;
});
const attackingLabel = computed(() => (attacking.value ? `${attacking.value === 'home' ? props.tracker.home.name : props.tracker.away.name} attacking` : props.tracker.status.halftime ? 'Half time' : 'Play'));
const zoneText = computed(() => zoneLabel(ball.value, attacking.value));

const involved = computed(() => {
  const c = caption.value; if (!c) return '';
  const text = c.text.toLowerCase(); const all = [...(props.tracker.lineups.home?.players || []), ...(props.tracker.lineups.away?.players || [])];
  const hit = all.find((p) => { const last = p.name.split(' ').slice(-1)[0]?.toLowerCase(); return last && last.length > 2 && text.includes(last); });
  return hit?.name || '';
});

const players = computed(() => {
  const out: { key: string; side: 'home' | 'away'; x: number; y: number; jersey: string; name: string; short: string; hot: boolean }[] = [];
  (['home', 'away'] as const).forEach((side) => {
    const lu = props.tracker.lineups[side]; if (!lu) return;
    const pts = formationPoints(lu.formation, lu.players.length);
    const own = side === 'home' ? heat.value : -heat.value; // positive = this team is pushing forward
    lu.players.forEach((p, i) => {
      let x = pts[i].x, y = pts[i].y;
      if (side === 'away') { x = PW - x; y = PH - y; }
      const forward = side === 'home' ? 1 : -1;
      if (i > 0) x += forward * own * 8; // outfield players push up when the team has the pressure
      // Gentle pull toward the ball for players in the same third.
      const dx = ball.value.x - x, dy = ball.value.y - y, d = Math.hypot(dx, dy);
      if (i > 0 && d < 30) { const k = 0.28 * (1 - d / 30); x += dx * k; y += dy * k; }
      const hot = !!involved.value && p.name === involved.value;
      if (hot) { x += (ball.value.x - x) * 0.7; y += (ball.value.y - y) * 0.7; }
      out.push({ key: `${side}-${p.place}`, side, x: Math.max(2.5, Math.min(PW - 2.5, x)), y: Math.max(3, Math.min(PH - 3, y)), jersey: p.jersey, name: p.name, short: p.name.split(' ').slice(-1)[0], hot });
    });
  });
  return out;
});

// Momentum bars (5-minute blocks), from reported events only.
const MW = 360, MH = 76;
const bins = computed(() => (props.tracker.status.state === 'pre' ? [] : momentum(props.tracker.feed, nowMin.value)));
const bw = computed(() => MW / Math.max(1, bins.value.length));
const maxBin = computed(() => Math.max(4, ...bins.value.flatMap((b) => [b.home, b.away])));
const hgt = (v: number) => (v / maxBin.value) * (MH / 2 - 4);
const halfX = computed(() => (bins.value.length * 5 >= 50 ? (45 / (bins.value.length * 5)) * MW : null));
const nowX = computed(() => (props.tracker.status.state === 'in' && bins.value.length ? Math.min(MW, (nowMin.value / (bins.value.length * 5)) * MW) : null));
</script>

<style scoped>
.pt { display: grid; gap: 12px; }
.pt-top { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 12px; }
.pt-side { display: flex; align-items: center; gap: 8px; font: 800 16px var(--font-display); text-transform: uppercase; }
.pt-side.away { justify-content: flex-end; }
.pt-side i { width: 14px; height: 14px; border-radius: 50%; background: var(--hc); box-shadow: 0 0 0 2px var(--surface), 0 0 0 3px var(--line); }
.pt-side.away i { background: var(--ac); }
.pt-side .num { font-size: 22px; }
.pt-zone { text-align: center; display: grid; line-height: 1.15; }
.pt-zone small { color: var(--muted); font-size: 12px; }
.pt-zone b { font: 800 15px var(--font-display); text-transform: uppercase; }

.pt-stage { position: relative; border-radius: 14px; overflow: hidden; background: #17803f; box-shadow: 0 10px 30px -14px rgba(0, 0, 0, .55); }
.pt-svg { display: block; width: 100%; height: auto; aspect-ratio: 105 / 68; }
.pt-heat { transition: opacity 1s ease; }
.pt-player { transition: transform 1.4s cubic-bezier(.3, .7, .2, 1); will-change: transform; }
.pt-player .dot { fill: var(--hc); stroke: #fff; stroke-width: .35; }
.pt-player.away .dot { fill: var(--ac); }
.pt-player .jn { font: 700 1.9px var(--font-body); fill: #fff; paint-order: stroke; stroke: rgba(0,0,0,.45); stroke-width: .25px; pointer-events: none; }
.pt-player.away .jn { fill: #111; stroke: rgba(255,255,255,.4); }
.pt-player .ring { fill: none; stroke: #fff; stroke-width: .4; stroke-dasharray: 1.2 .8; animation: spin 6s linear infinite; transform-origin: center; }
.pt-player .tag rect { fill: rgba(10, 18, 34, .88); }
.pt-player .tag text { font: 700 2px var(--font-body); fill: #fff; }
.pt-trail { stroke: rgba(255, 255, 255, .55); stroke-width: .5; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1.4 1.1; transition: opacity .4s; }
.pt-ball { transition: transform 1.1s cubic-bezier(.45, 0, .2, 1); will-change: transform; }
.pt-ball .pulse { fill: rgba(255, 255, 255, .25); }
.pt-ball .pulse.live { animation: pulse 1.8s ease-out infinite; transform-origin: center; }
@keyframes pulse { 0% { transform: scale(.5); opacity: .9; } 100% { transform: scale(1.9); opacity: 0; } }
@keyframes spin { to { transform: rotate(360deg); } }

.pt-caption { position: absolute; left: 10px; right: 10px; bottom: 10px; display: flex; align-items: center; gap: 10px; padding: 9px 12px; border-radius: 10px; background: rgba(8, 16, 32, .86); backdrop-filter: blur(6px); color: #fff; font-size: 13.5px; animation: up .35s ease both; max-width: max-content; }
.pt-caption em { font: normal 800 15px var(--font-display); color: #ffd23f; }
.pt-caption span { overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.pt-caption.goal { background: var(--pitch); }
.pt-caption.card { background: #8a1c2b; }
@keyframes up { from { transform: translateY(8px); opacity: 0; } }
.pt-tag { position: absolute; top: 8px; right: 10px; font-size: 10.5px; color: rgba(255, 255, 255, .8); background: rgba(0, 0, 0, .35); padding: 2px 8px; border-radius: 99px; }
.pt-goal { position: absolute; inset: 0; display: grid; place-content: center; text-align: center; gap: 6px; background: radial-gradient(closest-side, rgba(8, 16, 32, .8), rgba(8, 16, 32, .35)); color: #fff; padding: 20px; }
.pt-goal b { font: 900 clamp(48px, 10vw, 96px)/.9 var(--font-display); letter-spacing: .04em; color: #ffd23f; text-shadow: 0 4px 24px rgba(0, 0, 0, .5); }
.pt-goal span { font-size: 15px; max-width: 44ch; margin: 0 auto; }
.goal-enter-active { animation: pop .5s cubic-bezier(.2, 1.3, .4, 1); } .goal-leave-active { transition: opacity .6s; } .goal-leave-to { opacity: 0; }
@keyframes pop { from { transform: scale(.6); opacity: 0; } }

.pt-sub { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
.pt-sub b { font: 800 16px var(--font-display); text-transform: uppercase; }
.pt-sub span { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--muted); }
.pt-sub i { width: 10px; height: 10px; border-radius: 2px; margin-left: 8px; background: var(--hc); } .pt-sub i.a { background: var(--ac); }
.pt-mom-svg { width: 100%; height: 76px; display: block; background: var(--surface-2); border-radius: 10px; }
.mh { fill: var(--hc); } .ma { fill: var(--ac); }
.now { stroke: var(--signal); stroke-width: 1.5; vector-effect: non-scaling-stroke; }
.pt-axis { display: flex; justify-content: space-between; font-size: 11px; color: var(--muted); padding: 2px 2px 0; }
.pt-press { display: grid; grid-template-columns: auto 1fr auto; gap: 10px; align-items: center; margin-top: 8px; }
.pt-press b { font: 800 16px var(--font-display); }
.pt-press div { height: 9px; border-radius: 99px; background: var(--ac); overflow: hidden; }
.pt-press i { display: block; height: 100%; background: var(--hc); transition: width 1s ease; }
.pt-foot { display: block; margin-top: 6px; color: var(--muted); font-size: 12px; }
@media (max-width: 560px) { .pt-caption { font-size: 12.5px; padding: 7px 10px; left: 6px; right: 6px; bottom: 6px; } .pt-side { font-size: 14px; } .pt-tag { display: none; } }
@media (prefers-reduced-motion: reduce) { .pt-ball, .pt-player { transition: none; } .pt-ball .pulse.live, .pt-player .ring { animation: none; } }
</style>
