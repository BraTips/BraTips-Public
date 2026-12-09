<template>
  <div class="tx-page">
    <TdHead eyebrow="Settled record" title="Results" text="How your published picks finished. Every settled pick counts toward your public record." />

    <section class="tx-hero">
      <div><span>Win rate</span><b>{{ rate }}%</b><small>{{ won }} won · {{ lost }} lost · {{ voided }} void</small></div>
      <div class="tx-dots" aria-label="Last 10 results"><span v-for="p in last10" :key="p._id" :class="p.status === 'won' ? 'w' : p.status === 'lost' ? 'l' : 'v'" :title="p.fixture">{{ p.status === 'won' ? 'W' : p.status === 'lost' ? 'L' : 'V' }}</span><small v-if="!last10.length">No settled picks yet</small></div>
    </section>

    <section class="tx-stats">
      <div class="tx-stat good"><span>Won</span><b>{{ won }}</b><small>winning picks</small></div>
      <div class="tx-stat bad"><span>Lost</span><b>{{ lost }}</b><small>losing picks</small></div>
      <div class="tx-stat"><span>Void</span><b>{{ voided }}</b><small>refunded</small></div>
      <div class="tx-stat"><span>Open</span><b>{{ open }}</b><small>not settled yet</small></div>
    </section>

    <div class="tx-filters" role="tablist" aria-label="Filter"><button v-for="f in ['all', 'won', 'lost', 'void']" :key="f" type="button" :class="{ on: filter === f }" @click="filter = f">{{ f === 'all' ? 'All settled' : f[0].toUpperCase() + f.slice(1) }}</button></div>

    <section class="tx-card">
      <div v-if="rows.length" class="tx-list">
        <RouterLink v-for="p in rows" :key="p._id" :to="pickLink(p)" class="tx-row">
          <div class="t-fix"><b><span class="tx-tag">{{ sportTag(p) }}</span>{{ p.fixture || 'Match' }}</b><small>{{ formatDate(p.resultAt || p.createdAt) }}</small></div>
          <span class="t-sel">{{ p.prediction }}</span>
          <strong class="t-odds">{{ Number(p.odds || 0).toFixed(2) }}</strong>
          <span class="t-pill"><em :class="['tx-pill', p.status]">{{ statusLabel(p.status) }}</em></span>
          <span class="t-go">›</span>
        </RouterLink>
      </div>
      <div v-else class="tx-empty"><div class="ico">✓</div><h3>No settled results yet</h3><p>Results appear here after your matches finish and picks are settled.</p></div>
    </section>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '../services/api'
import { formatDate } from '../utils/formatters'
import TdHead from '../components/TdHead.vue'
import { isSettled, pickLink, sportTag, statusLabel, winRate } from '../utils/tipsterPicks'
const predictions = ref<any[]>([]), filter = ref('all')
const settled = computed(() => predictions.value.filter(isSettled).sort((a, b) => +new Date(b.resultAt || b.createdAt) - +new Date(a.resultAt || a.createdAt)))
const count = (s: string) => predictions.value.filter((p) => p.status === s).length
const won = computed(() => count('won')), lost = computed(() => count('lost')), voided = computed(() => count('void'))
const open = computed(() => predictions.value.filter((p) => !isSettled(p)).length)
const rate = computed(() => winRate(won.value, lost.value))
const last10 = computed(() => settled.value.slice(0, 10).reverse())
const rows = computed(() => filter.value === 'all' ? settled.value : settled.value.filter((p) => p.status === filter.value))
onMounted(async () => { try { predictions.value = (await api.get('/me/tipster')).data.predictions || [] } catch { /* ignore */ } })
</script>
