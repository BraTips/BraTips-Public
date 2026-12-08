<template>
  <section v-if="!(h && h.embedUrl) && placeholder" class="hl md-panel">
    <header class="md-head"><h2>Match highlights</h2><span class="md-sub">Coming soon</span></header>
    <div class="hl-soon"><span class="hl-play" aria-hidden="true">▶</span><p><b>Highlights are on the way</b>Clips from the official channels usually appear within a few hours of full time.</p></div>
  </section>
  <section v-else-if="h && h.embedUrl" class="hl md-panel">
    <header class="md-head"><h2>Match highlights</h2><span class="md-sub">{{ h.channel || 'Official clip' }}</span></header>
    <div v-if="!play" class="hl-poster" role="button" tabindex="0" :aria-label="`Play highlights: ${h.title || ''}`" @click="play = true" @keydown.enter="play = true">
      <img v-if="thumb" :src="thumb" alt="" loading="lazy" />
      <span class="hl-play" aria-hidden="true">▶</span>
    </div>
    <div v-else class="hl-frame"><iframe :src="src" :title="h.title || 'Match highlights'" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
    <p class="hl-title">{{ h.title }}</p>
    <a class="hl-link" :href="h.url" target="_blank" rel="noopener noreferrer">Watch on {{ h.source === 'youtube' ? 'YouTube' : 'the source site' }} ↗</a>
  </section>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue'
const props = defineProps<{ h: any; placeholder?: boolean }>()
const play = ref(false)
const ytId = computed(() => (String(props.h?.embedUrl || '').match(/embed\/([\w-]{11})/) || [])[1] || '')
const thumb = computed(() => (ytId.value ? `https://i.ytimg.com/vi/${ytId.value}/hqdefault.jpg` : ''))
const src = computed(() => { const u = String(props.h?.embedUrl || ''); return /^https:\/\//.test(u) ? u + (u.includes('?') ? '&' : '?') + 'autoplay=1&rel=0' : '' })
</script>
<style scoped>
.hl-poster, .hl-frame { position: relative; aspect-ratio: 16/9; border-radius: 12px; overflow: hidden; background: #000; } .hl-poster { cursor: pointer; } .hl-poster img { width: 100%; height: 100%; object-fit: cover; opacity: .85; }
.hl-play { position: absolute; inset: 0; margin: auto; width: 64px; height: 64px; border-radius: 50%; background: rgba(255,255,255,.95); color: #0e1a30; display: grid; place-items: center; font-size: 24px; padding-left: 4px; box-shadow: 0 8px 24px rgba(0,0,0,.4); }
.hl-frame iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
.hl-title { margin: 10px 0 2px; font-weight: 600; font-size: 14px; } .hl-link { font-size: 13px; color: var(--signal); text-decoration: none; font-weight: 600; }

.md-panel { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-panel); padding: 18px; min-width: 0; }
.md-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 12px; }
.md-head h2 { font: 800 22px/1.1 var(--font-display); margin: 0; text-transform: uppercase; }
.md-sub { font-size: 12.5px; color: var(--muted); }
.hl-soon { position: relative; aspect-ratio: 16/9; border-radius: 12px; overflow: hidden; display: grid; place-items: center; text-align: center; color: #fff; background: radial-gradient(120% 140% at 0% 0%, #1d3358 0%, #0e1a30 60%, #08111f 100%); border: 1px solid rgba(232, 36, 92, .4); }
.hl-soon .hl-play { position: static; margin: 0 auto 10px; background: linear-gradient(145deg, #ff3d74, #e8245c); color: #fff; opacity: .9; }
.hl-soon p { margin: 0; padding: 0 20px; font-size: 14px; color: rgba(255,255,255,.75); } .hl-soon b { display: block; font-size: 16px; color: #fff; margin-bottom: 2px; }
</style>
