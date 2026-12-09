<template>
  <div class="tx-page">
    <TdHead eyebrow="Publishing pipeline" title="My predictions" text="Follow every pick from review to result. Pending picks stay private until an admin approves them.">
      <RouterLink to="/tipster-dashboard/matches" class="btn">+ New prediction</RouterLink>
    </TdHead>

    <section class="tx-stats">
      <div class="tx-stat"><span>Total</span><b>{{ predictions.length }}</b><small>all submissions</small></div>
      <div class="tx-stat"><span>In review</span><b>{{ count('pending') }}</b><small>waiting for approval</small></div>
      <div class="tx-stat"><span>Live</span><b>{{ count('live') }}</b><small>published, not settled</small></div>
      <div class="tx-stat good"><span>Settled</span><b>{{ count('settled') }}</b><small>{{ count('won') }} won · {{ count('lost') }} lost</small></div>
    </section>

    <div class="tx-filters" role="tablist" aria-label="Filter">
      <button v-for="f in filters" :key="f.k" type="button" role="tab" :aria-selected="filter === f.k" :class="{ on: filter === f.k }" @click="filter = f.k">{{ f.l }}<i>{{ count(f.k) }}</i></button>
    </div>

    <section class="tx-card">
      <div v-if="loading" class="tx-empty"><span class="bt-skel" style="width:60%"></span></div>
      <div v-else-if="rows.length" class="tx-list">
        <RouterLink v-for="p in rows" :key="p._id" :to="pickLink(p)" class="tx-row">
          <div class="t-fix"><b><span class="tx-tag">{{ sportTag(p) }}</span>{{ p.fixture || 'Match' }}</b><small>{{ formatDate(p.publishedAt || p.createdAt) }}</small></div>
          <span class="t-sel">{{ p.prediction }}</span>
          <strong class="t-odds">{{ Number(p.odds || 0).toFixed(2) }}</strong>
          <span class="t-pill"><em :class="['tx-pill', p.status]">{{ statusLabel(p.status) }}</em></span>
          <span class="t-go">›</span>
        </RouterLink>
      </div>
      <div v-else class="tx-empty"><div class="ico">＋</div><h3>{{ predictions.length ? 'Nothing in this filter' : 'No predictions yet' }}</h3><p>{{ predictions.length ? 'Try another filter.' : 'Open the match desk, study a game and submit your first pick.' }}</p><RouterLink v-if="!predictions.length" to="/tipster-dashboard/matches" class="btn">Open match desk</RouterLink></div>
    </section>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '../services/api'
import { formatDate } from '../utils/formatters'
import TdHead from '../components/TdHead.vue'
import { isLive, isPending, isSettled, pickLink, sportTag, statusLabel } from '../utils/tipsterPicks'
const predictions = ref<any[]>([]), loading = ref(true), filter = ref('all')
const filters = [{ k: 'all', l: 'All' }, { k: 'pending', l: 'In review' }, { k: 'live', l: 'Live' }, { k: 'won', l: 'Won' }, { k: 'lost', l: 'Lost' }]
const match = (p: any, k: string) => k === 'all' ? true : k === 'pending' ? isPending(p) : k === 'live' ? isLive(p) : k === 'settled' ? isSettled(p) : p.status === k
const count = (k: string) => predictions.value.filter((p) => match(p, k)).length
const rows = computed(() => predictions.value.filter((p) => match(p, filter.value)))
onMounted(async () => { try { predictions.value = (await api.get('/me/tipster')).data.predictions || [] } catch { /* ignore */ } finally { loading.value = false } })
</script>
