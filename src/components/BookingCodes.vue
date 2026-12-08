<template>
  <section v-if="codes.length" class="bk" aria-label="Booking codes">
    <header><b>Play it on your bookmaker</b><span>Copy the code, open the app, paste it in the bet slip.</span></header>
    <div class="bk-list">
      <article v-for="c in codes" :key="c._id || c.code" class="bk-card">
        <div class="bk-top"><em>{{ c.bookmaker }}</em><span v-if="c.label">{{ c.label }}</span></div>
        <div class="bk-code"><code>{{ c.code }}</code><button type="button" @click="copy(c)">{{ copied === c.code ? 'Copied' : 'Copy code' }}</button></div>
        <a v-if="c.url" :href="c.url" target="_blank" rel="noopener noreferrer" class="bk-open">Open on {{ c.bookmaker }} ↗</a>
        <small v-if="c.note">{{ c.note }}</small>
      </article>
    </div>
    <p class="bk-fine">Odds on the bookmaker can differ slightly from ours. 18+ only. Bet responsibly.</p>
  </section>
</template>
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { api } from '../services/api'
import { useToast } from '../composables/feedback'
const codes = ref<any[]>([]), copied = ref(''), { show: toast } = useToast()
onMounted(async () => { try { codes.value = (await api.get('/booking-codes')).data || [] } catch { /* optional */ } })
async function copy(c: any) {
  try { await navigator.clipboard.writeText(c.code) } catch { const t = document.createElement('textarea'); t.value = c.code; document.body.appendChild(t); t.select(); try { document.execCommand('copy') } finally { t.remove() } }
  copied.value = c.code; toast(`Code ${c.code} copied.`, 'success', 'Booking code'); setTimeout(() => { if (copied.value === c.code) copied.value = '' }, 2500)
}
</script>
<style scoped>
.bk { border-radius: 18px; padding: 16px; margin-bottom: 18px; color: #fff; background: radial-gradient(120% 160% at 0% 0%, #1d3358 0%, #0e1a30 60%); border: 1px solid rgba(232, 36, 92, .45); display: grid; gap: 12px; }
.bk header { display: grid; gap: 2px; } .bk header span { color: rgba(255,255,255,.72); font-size: 13.5px; }
.bk-list { display: grid; gap: 10px; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); }
.bk-card { background: rgba(255,255,255,.07); border: 1px solid rgba(255,255,255,.14); border-radius: 14px; padding: 12px; display: grid; gap: 8px; }
.bk-top { display: flex; justify-content: space-between; gap: 8px; font-size: 12.5px; } .bk-top em { font-style: normal; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; color: #ff9db9; } .bk-top span { color: rgba(255,255,255,.7); }
.bk-code { display: flex; align-items: center; justify-content: space-between; gap: 10px; } .bk-code code { font: 800 26px var(--font-mono, ui-monospace, monospace); letter-spacing: .12em; }
.bk-code button { border: 0; border-radius: 999px; padding: 9px 14px; font: 800 13px var(--font-body); color: #fff; background: linear-gradient(145deg, #ff3d74, #e8245c); cursor: pointer; }
.bk-open { color: #9fd4ff; font-weight: 700; font-size: 13px; text-decoration: none; } .bk-card small { color: rgba(255,255,255,.7); }
.bk-fine { margin: 0; font-size: 12px; color: rgba(255,255,255,.6); }
</style>
