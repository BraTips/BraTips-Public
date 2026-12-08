<template>
  <component :is="block ? RouterLink : 'span'" v-bind="block ? { to: '/subscription' } : {}" class="lk" :class="{ 'lk-block': block }" role="img" aria-label="Premium pick, locked. Unlock with Premium" @click.stop>
    <span class="lk-bars" aria-hidden="true"><i></i><i></i><i></i></span>
    <span class="lk-sweep" aria-hidden="true"></span>
    <span class="lk-core">
      <span class="lk-lock" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="16" height="16"><path d="M7 10V7.5a5 5 0 0 1 10 0V10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><rect x="4.5" y="10" width="15" height="11" rx="3" fill="currentColor"/><circle cx="12" cy="15.2" r="1.6" fill="#e8245c"/></svg>
      </span>
      <span class="lk-text"><b>{{ block ? 'Premium pick' : 'Premium' }}</b><small v-if="block">Tap to reveal the selection, odds and analysis</small></span>
      <span v-if="block" class="lk-cta">Unlock</span>
    </span>
    <span v-if="block" class="lk-tape" aria-hidden="true"><em>PREMIUM · PREMIUM · PREMIUM · PREMIUM · PREMIUM · PREMIUM ·</em></span>
  </component>
</template>
<script setup lang="ts">
import { RouterLink } from 'vue-router'
defineProps<{ block?: boolean }>()
</script>
<style scoped>
.lk { position: relative; display: inline-flex; align-items: center; overflow: hidden; vertical-align: middle; max-width: 100%; box-sizing: border-box; border-radius: 10px; text-decoration: none; color: #fff;
  background: radial-gradient(120% 140% at 0% 0%, #1d3358 0%, #0e1a30 55%, #08111f 100%); border: 1px solid rgba(232, 36, 92, .65); box-shadow: 0 0 0 1px rgba(0,0,0,.25) inset, 0 6px 18px -8px rgba(232, 36, 92, .7); padding: 5px 12px 5px 6px; min-height: 30px; }
.lk-bars { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; gap: 5px; padding: 0 10px 0 44px; filter: blur(2.5px); opacity: .55; }
.lk-bars i { height: 6px; border-radius: 6px; background: linear-gradient(90deg, #ff3d74, #5b7bb5); }
.lk-bars i:nth-child(1) { width: 78%; } .lk-bars i:nth-child(2) { width: 52%; } .lk-bars i:nth-child(3) { width: 66%; display: none; }
.lk-sweep { position: absolute; inset: 0; background: linear-gradient(105deg, transparent 35%, rgba(255,255,255,.38) 50%, transparent 65%); transform: translateX(-120%); animation: lk-sweep 3.2s ease-in-out infinite; pointer-events: none; }
.lk-core { position: relative; display: inline-flex; align-items: center; gap: 8px; z-index: 1; }
.lk-lock { flex: none; display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; color: #fff; background: linear-gradient(145deg, #ff3d74, #e8245c); animation: lk-pulse 2.2s ease-in-out infinite; }
.lk-text { display: grid; line-height: 1.15; text-align: left; } .lk-text b { font-size: 12.5px; letter-spacing: .08em; text-transform: uppercase; background: linear-gradient(90deg, #ffffff, #ffb3c9, #ffffff); -webkit-background-clip: text; background-clip: text; color: transparent; }
.lk-text small { font-size: 11.5px; color: rgba(255,255,255,.72); font-weight: 500; text-transform: none; letter-spacing: 0; }
.lk:hover .lk-lock { transform: rotate(-12deg) scale(1.08); }
.lk-block { display: flex; width: 100%; padding: 18px 16px; min-height: 84px; border-radius: 14px; }
.lk-block .lk-bars { gap: 9px; padding: 0 16px; filter: blur(4px); opacity: .45; } .lk-block .lk-bars i { height: 12px; } .lk-block .lk-bars i:nth-child(3) { display: block; }
.lk-block .lk-core { width: 100%; gap: 12px; } .lk-block .lk-lock { width: 40px; height: 40px; } .lk-block .lk-lock svg { width: 22px; height: 22px; } .lk-block .lk-text { flex: 1; } .lk-block .lk-text b { font-size: 14px; }
.lk-cta { flex: none; font-weight: 800; font-size: 12.5px; padding: 8px 14px; border-radius: 999px; color: #fff; background: linear-gradient(145deg, #ff3d74, #e8245c); box-shadow: 0 4px 14px -4px rgba(232, 36, 92, .85); }
.lk-tape { position: absolute; left: -10%; right: -10%; top: 6px; transform: rotate(-3deg); background: rgba(232, 36, 92, .9); color: #fff; overflow: hidden; white-space: nowrap; font-size: 9px; font-weight: 900; letter-spacing: .2em; height: 14px; line-height: 14px; z-index: 0; opacity: .0; }
.lk-block:hover .lk-tape { opacity: .0; }
@keyframes lk-sweep { 0%, 55% { transform: translateX(-120%); } 100% { transform: translateX(120%); } }
@keyframes lk-pulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(255, 61, 116, .55); } 50% { box-shadow: 0 0 0 7px rgba(255, 61, 116, 0); } }
@media (prefers-reduced-motion: reduce) { .lk-sweep, .lk-lock { animation: none; } }
</style>
