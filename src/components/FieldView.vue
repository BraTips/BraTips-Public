<template>
  <section class="fv" aria-label="Field position">
    <svg viewBox="0 0 120 53.3" class="fv-svg" role="img" :aria-label="label">
      <rect width="120" height="53.3" fill="#1b7a3c"/>
      <rect v-for="n in 10" :key="n" :x="10 + (n - 1) * 10" y="0" width="10" height="53.3" :fill="n % 2 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.05)'"/>
      <rect width="10" height="53.3" :fill="homeColor"/><rect x="110" width="10" height="53.3" :fill="awayColor"/>
      <text x="5" y="27" class="ez" transform="rotate(-90 5 26.65)" text-anchor="middle">{{ home }}</text>
      <text x="115" y="27" class="ez" transform="rotate(90 115 26.65)" text-anchor="middle">{{ away }}</text>
      <g stroke="rgba(255,255,255,.8)" stroke-width=".3">
        <line v-for="n in 21" :key="n" :x1="10 + (n - 1) * 5" :x2="10 + (n - 1) * 5" y1="0" y2="53.3" :stroke-width="(n - 1) % 2 === 0 ? .35 : .15"/>
        <template v-for="n in 99" :key="'h' + n"><line :x1="10 + n" :x2="10 + n" y1="22.9" y2="23.9" stroke-width=".12"/><line :x1="10 + n" :x2="10 + n" y1="29.4" y2="30.4" stroke-width=".12"/></template>
      </g>
      <g class="yn"><template v-for="(n, i) in [10, 20, 30, 40, 50, 40, 30, 20, 10]" :key="i"><text :x="20 + i * 10" y="9" text-anchor="middle">{{ n }}</text><text :x="20 + i * 10" y="48" text-anchor="middle">{{ n }}</text></template></g>

      <template v-if="x !== null">
        <rect v-if="fdX !== null" :x="Math.min(x, fdX)" y="0" :width="Math.abs(fdX - x)" height="53.3" class="drive"/>
        <line :x1="x" :x2="x" y1="0" y2="53.3" class="los"/>
        <line v-if="fdX !== null" :x1="fdX" :x2="fdX" y1="0" y2="53.3" class="fd"/>
        <g class="ball" :style="{ transform: `translate(${x}px, 26.65px)` }"><ellipse rx="2.2" ry="1.4"/><path d="M-.9 0h1.8M-.4-.5v1M0-.5v1M.4-.5v1" stroke="#fff" stroke-width=".18"/></g>
        <g class="arrow" :transform="`translate(${x} 8)`"><path :d="dir > 0 ? 'M0 0h8m-2.4-2.4L8 0 5.6 2.4' : 'M0 0h-8m2.4-2.4L-8 0l2.4 2.4'"/></g>
      </template>
    </svg>
    <div class="fv-info">
      <b>{{ text || 'Drive in progress' }}</b>
      <span v-if="possessionText">{{ possessionText }}</span>
      <em v-if="redZone">Red zone</em>
    </div>
    <p v-if="lastPlay" class="fv-last">{{ lastPlay }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
const props = defineProps<{ home: string; away: string; homeColor?: string | null; awayColor?: string | null; situation: any }>();
const homeColor = computed(() => props.homeColor || '#1f3d8a');
const awayColor = computed(() => props.awayColor || '#8a1f2d');
const text = computed(() => props.situation?.text || '');
const possessionText = computed(() => props.situation?.possessionText || '');
const redZone = computed(() => Boolean(props.situation?.redZone));
const lastPlay = computed(() => props.situation?.lastPlay || '');
const possession = computed<'home' | 'away' | null>(() => props.situation?.possession || null);
// Home defends the left end zone. "BUF 42" = on BUF's own 42, measured from the end zone that team defends.
const x = computed<number | null>(() => {
  const m = String(possessionText.value).match(/([A-Za-z]{2,4})\s+(\d{1,2})$/); if (!m) return null;
  const yd = Math.min(50, Number(m[2])); const fromLeft = m[1].toUpperCase() === props.home.toUpperCase() ? yd : 100 - yd;
  return 10 + fromLeft;
});
const dir = computed(() => (possession.value === 'away' ? -1 : 1)); // home attacks right
const fdX = computed<number | null>(() => {
  const d = Number(props.situation?.distance); if (x.value === null || !Number.isFinite(d) || d <= 0) return null;
  return Math.max(10, Math.min(110, x.value + dir.value * d));
});
const label = computed(() => `Ball at ${possessionText.value || 'unknown position'}`);
</script>

<style scoped>
.fv { display: grid; gap: 8px; }
.fv-svg { display: block; width: 100%; height: auto; border-radius: 12px; box-shadow: 0 10px 30px -16px rgba(0, 0, 0, .5); }
.ez { font: 800 5px var(--font-display); fill: rgba(255, 255, 255, .9); letter-spacing: .2em; }
.yn text { font: 700 3px var(--font-display); fill: rgba(255, 255, 255, .55); }
.drive { fill: rgba(255, 210, 63, .14); }
.los { stroke: #3b82f6; stroke-width: .6; }
.fd { stroke: #ffd23f; stroke-width: .6; }
.ball { transition: transform 1.2s cubic-bezier(.45, 0, .2, 1); }
.ball ellipse { fill: #8a4b1f; stroke: #fff; stroke-width: .35; }
.arrow path { fill: none; stroke: #fff; stroke-width: .7; stroke-linecap: round; stroke-linejoin: round; }
.fv-info { display: flex; align-items: baseline; flex-wrap: wrap; gap: 6px 12px; }
.fv-info b { font: 800 20px/1.1 var(--font-display); }
.fv-info span { color: var(--muted); font-size: 13px; }
.fv-info em { font-style: normal; background: var(--loss); color: #fff; font-size: 11.5px; font-weight: 700; padding: 2px 8px; border-radius: 99px; }
.fv-last { margin: 0; font-size: 13.5px; color: var(--muted); }
@media (prefers-reduced-motion: reduce) { .ball { transition: none; } }
</style>
