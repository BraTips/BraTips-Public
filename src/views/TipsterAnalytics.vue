<template>
  <div class="tx-page">
    <TdHead eyebrow="Performance" title="Analytics" text="Your record, consistency and returns, calculated from your settled picks." />

    <section class="tx-stats">
      <div class="tx-stat accent"><span>Win rate</span><b>{{ rate }}%</b><small>{{ wins }} wins · {{ losses }} losses</small></div>
      <div class="tx-stat"><span>Total picks</span><b>{{ tipster?.totalTips || predictions.length }}</b><small>submitted</small></div>
      <div class="tx-stat good"><span>ROI</span><b>{{ formatPercent(tipster?.roi) }}</b><small>recorded return</small></div>
      <div class="tx-stat"><span>Profit</span><b>{{ formatProfit(tipster?.profit) }}</b><small>flat-stake units</small></div>
    </section>

    <div class="tx-two">
      <div class="tx-page">
        <section class="tx-card">
          <h2>Form guide</h2><p class="tx-sub">Your last 15 settled picks, oldest to newest.</p>
          <div v-if="last.length" class="tx-dots"><span v-for="p in last" :key="p._id" :class="p.status === 'won' ? 'w' : p.status === 'lost' ? 'l' : 'v'" :title="p.fixture + ' · ' + p.prediction">{{ p.status === 'won' ? 'W' : p.status === 'lost' ? 'L' : 'V' }}</span></div>
          <p v-else class="tx-sub">No settled picks yet.</p>
          <div v-if="settled.length" style="margin-top:16px"><div class="tx-bar"><i :style="{ width: pct(wins) + '%', background: 'var(--pitch)' }"></i><i :style="{ width: pct(losses) + '%', background: '#e0364f' }"></i><i :style="{ width: pct(voids) + '%', background: '#8a94a4' }"></i></div><small class="tx-sub" style="display:block;margin:8px 0 0">{{ wins }} won · {{ losses }} lost · {{ voids }} void</small></div>
        </section>

        <section class="tx-card">
          <h2>By sport</h2><p class="tx-sub">Where your picks perform best.</p>
          <div v-if="bySport.length" class="tx-list">
            <div v-for="s in bySport" :key="s.k" class="bysport"><b>{{ s.k }}</b><div class="tx-bar"><i :style="{ width: s.rate + '%', background: 'var(--signal)' }"></i></div><span>{{ s.rate }}% <small>({{ s.w }}-{{ s.l }})</small></span></div>
          </div>
          <p v-else class="tx-sub">Settle a few picks to see this.</p>
        </section>
      </div>

      <section class="tx-card">
        <h2>Streaks</h2>
        <div class="streaks"><div><span>Current</span><b>{{ tipster?.currentStreak || 0 }}</b></div><div><span>Longest</span><b>{{ tipster?.longestStreak || 0 }}</b></div></div>
        <h2 style="margin-top:18px">Recent results</h2>
        <div v-if="settled.length" class="tx-list"><RouterLink v-for="p in settled.slice(0, 6)" :key="p._id" :to="pickLink(p)" class="mini"><div><b>{{ p.fixture }}</b><small>{{ p.prediction }}</small></div><em :class="['tx-pill', p.status]">{{ statusLabel(p.status) }}</em></RouterLink></div>
        <p v-else class="tx-sub">Nothing settled yet.</p>
        <RouterLink to="/tipster-dashboard/results" class="tx-link">View all results →</RouterLink>
      </section>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '../services/api'
import { formatPercent, formatProfit } from '../utils/formatters'
import TdHead from '../components/TdHead.vue'
import { isSettled, pickLink, sportTag, statusLabel, winRate } from '../utils/tipsterPicks'
const tipster = ref<any>(null), predictions = ref<any[]>([])
const settled = computed(() => predictions.value.filter(isSettled).sort((a, b) => +new Date(b.resultAt || b.createdAt) - +new Date(a.resultAt || a.createdAt)))
const wins = computed(() => settled.value.filter((p) => p.status === 'won').length), losses = computed(() => settled.value.filter((p) => p.status === 'lost').length), voids = computed(() => settled.value.filter((p) => p.status === 'void').length)
const rate = computed(() => winRate(Number(tipster.value?.wins ?? wins.value), Number(tipster.value?.losses ?? losses.value)))
const pct = (n: number) => (settled.value.length ? Math.round((n / settled.value.length) * 100) : 0)
const last = computed(() => settled.value.slice(0, 15).reverse())
const bySport = computed(() => {
  const m = new Map<string, { w: number; l: number }>()
  for (const p of settled.value) { if (p.status === 'void') continue; const k = sportTag(p); const e = m.get(k) || m.set(k, { w: 0, l: 0 }).get(k)!; p.status === 'won' ? e.w++ : e.l++ }
  return [...m.entries()].map(([k, v]) => ({ k, ...v, rate: winRate(v.w, v.l) })).sort((a, b) => b.w + b.l - (a.w + a.l))
})
onMounted(async () => { try { const d = await api.get('/me/tipster'); tipster.value = d.data.profile; predictions.value = d.data.predictions || [] } catch { /* ignore */ } })
</script>
<style scoped>
.bysport{display:grid;grid-template-columns:90px 1fr 110px;gap:12px;align-items:center;padding:9px 0;border-top:1px solid var(--line-soft)}.bysport:first-child{border-top:0}.bysport b{font-size:14px}.bysport span{font-weight:800;font-size:14px;text-align:right}.bysport small{color:var(--muted);font-weight:500}
.streaks{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}.streaks div{background:var(--surface-2);border-radius:14px;padding:12px 14px}.streaks span{font-size:12px;color:var(--muted);font-weight:700;text-transform:uppercase;letter-spacing:.06em}.streaks b{display:block;font-size:30px}
.mini{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:10px 0;border-top:1px solid var(--line-soft);color:var(--ink)}.mini b{display:block;font-size:14px}.mini small{color:var(--muted);font-size:12.5px}
.tx-link{display:inline-block;margin-top:12px;font-weight:800;font-size:14px;color:var(--signal-ink)}
</style>
