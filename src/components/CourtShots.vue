<template>
  <section class="cs" aria-label="Shot chart">
    <header class="cs-top">
      <div class="cs-seg" role="group" aria-label="Team filter">
        <button v-for="o in opts" :key="o.v" type="button" :class="{ on: team === o.v }" @click="team = o.v">{{ o.l }}</button>
      </div>
      <span class="cs-sum">{{ made }}/{{ shown.length }} shots made<template v-if="shown.length"> · {{ Math.round((made / shown.length) * 100) }}%</template></span>
    </header>
    <div class="cs-stage">
      <svg viewBox="-2 -2 54 51" class="cs-svg" role="img" aria-label="Where shots were taken">
        <rect x="-2" y="-2" width="54" height="51" fill="#c98f4e"/>
        <rect x="-2" y="-2" width="54" height="51" fill="url(#cs-wood)" opacity=".5"/>
        <defs><pattern id="cs-wood" width="6" height="51" patternUnits="userSpaceOnUse"><rect width="3" height="51" fill="rgba(255,255,255,.12)"/></pattern></defs>
        <g fill="none" stroke="rgba(255,255,255,.9)" stroke-width=".35">
          <rect x="0" y="0" width="50" height="47"/>
          <rect x="17" y="0" width="16" height="19" fill="rgba(180,60,40,.28)"/>
          <circle cx="25" cy="19" r="6"/>
          <path d="M3 0V14A22.15 22.15 0 0 0 47 14V0"/>
          <path d="M20 4.2a5 5 0 0 0 10 0" stroke-dasharray=".8 .8"/>
          <line x1="22" y1="4" x2="28" y2="4" stroke-width=".7"/>
          <circle cx="25" cy="5.25" r=".75" stroke="#ff7b3a"/>
          <path d="M0 47a6 6 0 0 0 0 0M19 47a6 6 0 0 1 12 0"/>
        </g>
        <g v-for="s in shown" :key="s.id" class="cs-shot" :class="[s.team, { made: s.made, last: s.id === lastId }]" :transform="`translate(${s.px} ${s.py})`">
          <title>{{ s.text }}</title>
          <circle v-if="s.made" r="1.15" class="m"/>
          <g v-else class="x"><line x1="-.9" y1="-.9" x2=".9" y2=".9"/><line x1="-.9" y1=".9" x2=".9" y2="-.9"/></g>
          <circle v-if="s.id === lastId" r="2.6" class="halo"/>
        </g>
      </svg>
      <span v-if="!shown.length" class="cs-none">No located shots yet</span>
    </div>
    <div class="cs-zones">
      <div v-for="z in zones" :key="z.label" class="cs-z"><span>{{ z.label }}</span><b class="num">{{ z.made }}/{{ z.att }}</b><div><i :style="{ width: z.att ? (z.made / z.att) * 100 + '%' : '0%' }"></i></div></div>
    </div>
    <small class="cs-foot">Real shot locations from the live feed. ● made &nbsp; ✕ missed. All shots shown on one half court.</small>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
interface Shot { id: string; x: number; y: number; made: boolean; team: 'home' | 'away' | null; points: number; text: string }
const props = defineProps<{ shots: Shot[]; home: string; away: string; homeColor?: string | null; awayColor?: string | null }>();
const team = ref<'all' | 'home' | 'away'>('all');
const opts = computed(() => [{ v: 'all' as const, l: 'Both' }, { v: 'home' as const, l: props.home }, { v: 'away' as const, l: props.away }]);

// Fold the whole court onto one half: shots at the far basket are mirrored.
const folded = computed(() => props.shots.map((s) => (s.y > 47 ? { ...s, px: 50 - s.x, py: 94 - s.y } : { ...s, px: s.x, py: s.y })));
const shown = computed(() => folded.value.filter((s) => team.value === 'all' || s.team === team.value));
const made = computed(() => shown.value.filter((s) => s.made).length);
const lastId = computed(() => (props.shots.length ? props.shots[props.shots.length - 1].id : ''));

const dist = (s: { px: number; py: number }) => Math.hypot(s.px - 25, s.py - 5.25);
const zones = computed(() => {
  const z = [{ label: 'At the rim', f: (d: number) => d < 5 }, { label: 'Paint', f: (d: number) => d >= 5 && d < 12 }, { label: 'Mid-range', f: (d: number) => d >= 12 && d < 22 }, { label: 'Three-pointers', f: (d: number) => d >= 22 }];
  return z.map((zz) => { const rows = shown.value.filter((s) => zz.f(dist(s))); return { label: zz.label, att: rows.length, made: rows.filter((s) => s.made).length }; });
});
</script>

<style scoped>
.cs { display: grid; gap: 12px; }
.cs-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.cs-seg { display: inline-flex; border: 1px solid var(--line); border-radius: 99px; overflow: hidden; }
.cs-seg button { border: 0; background: none; padding: 6px 12px; font: 600 12.5px var(--font-body); color: var(--muted); cursor: pointer; border-radius: 0; }
.cs-seg button.on { background: var(--ink); color: var(--surface); }
.cs-sum { font-size: 13px; color: var(--muted); }
.cs-stage { position: relative; border-radius: 14px; overflow: hidden; background: #c98f4e; box-shadow: 0 10px 30px -16px rgba(0, 0, 0, .5); }
.cs-svg { display: block; width: 100%; max-width: 560px; height: auto; margin: 0 auto; }
.cs-shot .m { stroke: #fff; stroke-width: .3; }
.cs-shot.home .m { fill: #1fa35c; } .cs-shot.away .m { fill: #1b2a4a; }
.cs-shot .x line { stroke-width: .6; stroke-linecap: round; }
.cs-shot.home .x line { stroke: #0d6b3a; } .cs-shot.away .x line { stroke: #1b2a4a; }
.cs-shot:not(.made) { opacity: .75; }
.cs-shot .halo { fill: none; stroke: #fff; stroke-width: .4; animation: ping 1.6s ease-out infinite; transform-origin: center; }
@keyframes ping { from { transform: scale(.4); opacity: 1; } to { transform: scale(1.4); opacity: 0; } }
.cs-none { position: absolute; inset: 0; display: grid; place-items: center; color: rgba(0, 0, 0, .55); font-weight: 600; }
.cs-zones { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; }
.cs-z { padding: 10px 12px; border-radius: 12px; background: var(--surface-2); display: grid; gap: 4px; }
.cs-z span { font-size: 12px; color: var(--muted); } .cs-z b { font: 800 19px var(--font-display); }
.cs-z div { height: 6px; border-radius: 99px; background: var(--line); overflow: hidden; } .cs-z i { display: block; height: 100%; background: var(--pitch); }
.cs-foot { color: var(--muted); font-size: 12px; }
@media (prefers-reduced-motion: reduce) { .cs-shot .halo { animation: none; } }
</style>
