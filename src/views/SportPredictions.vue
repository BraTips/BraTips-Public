<template>
  <div class="pro-page page-animate"><div class="wrap">
    <section class="sport-hero">
            <h1>{{ label }} predictions</h1>
      <p>Moneyline, spread and total picks from Elo ratings and scoring projections, checked by our AI analyst before they publish.</p>
      <div class="sport-tabs">
        <RouterLink v-for="s in sports" :key="s" :to="`/sports/${s}`" :class="{ active: s === sport }">{{ s.toUpperCase() }}</RouterLink>
        <span class="spacer"></span>
        <button :class="{ active: horizon === 'daily' }" @click="setHorizon('daily')">Today</button>
        <button :class="{ active: horizon === 'weekly' }" @click="setHorizon('weekly')">This week</button>
      </div>
    </section>

    <div v-if="loading" class="pro-panel">Loading {{ label }} games…</div>
    <EmptyState v-else-if="!games.length" :title="`No ${label} games right now`" message="Check back on game days. Off-season sports show no games." icon="◷" />
    <div v-else ref="anchor" class="sport-grid">
      <article v-for="g in paged.items.value" :key="g._id" class="pro-panel sport-game">
        <header>
          <small>{{ new Date(g.kickoff).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' }) }}</small>
          <span :class="['status', g.status]">{{ g.status === 'finished' ? 'FINAL' : g.status.toUpperCase() }}</span>
        </header>
        <div class="teams">
          <div><TeamLogo :src="g.away?.logo" :name="g.away?.name" /><b>{{ g.away?.name }}</b><strong v-if="g.status !== 'scheduled'">{{ g.awayScore ?? '' }}</strong></div>
          <span class="at">@</span>
          <div><TeamLogo :src="g.home?.logo" :name="g.home?.name" /><b>{{ g.home?.name }}</b><strong v-if="g.status !== 'scheduled'">{{ g.homeScore ?? '' }}</strong></div>
        </div>
        <div v-if="g.projection" class="projection">Projected {{ g.projection.projAway?.toFixed?.(0) }}–{{ g.projection.projHome?.toFixed?.(0) }} · Home win {{ Math.round((g.projection.homeWinProb || 0) * 100) }}%</div>
        <div v-for="p in g.predictions" :key="p._id" class="pick">
          <div class="pick-head">
            <span v-if="p.isPremium" class="premium-badge">PREMIUM</span><span v-else class="free-badge">FREE PICK</span>
            <span v-if="p.status !== 'published'" :class="['result-badge', p.status]">{{ p.status.toUpperCase() }}</span>
          </div>
          <template v-if="p.locked"><b>Selection locked</b><RouterLink to="/subscription" class="ghost">View plans</RouterLink></template>
          <template v-else>
            <div class="pick-line"><b>{{ p.prediction }}</b><span>@ {{ formatOdds(p.odds) }}</span><span v-if="p.confidence" class="muted">{{ p.confidence }}%</span></div>
            <p class="muted">{{ p.analysis }}</p>
            <AiInsight :prediction="p" />
          </template>
        </div>
        <p v-if="!g.predictions.length && g.status === 'scheduled'" class="muted small">No pick published for this game.</p>
      </article>
    </div>
    <Pagination v-if="!loading && games.length" :page="paged.page.value" :pages="paged.pages.value" :total="paged.total.value" :per-page="paged.perPage" @change="paged.setPage" />
  </div></div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { api } from '../services/api';
import TeamLogo from '../components/TeamLogo.vue';
import EmptyState from '../components/EmptyState.vue';
import AiInsight from '../components/AiInsight.vue';
import { formatOdds } from '../utils/formatters';
import { useToast } from '../composables/feedback';
import Pagination from '../components/Pagination.vue';
import { useClientPaging } from '../composables/pagination';

const route = useRoute(), { show: toast } = useToast();
const sports = ['nba', 'nfl', 'mlb'];
const sport = computed(() => String(route.params.sport || 'nba').toLowerCase());
const label = computed(() => sport.value.toUpperCase());
const horizon = ref<'daily' | 'weekly'>('daily');
const games = ref<any[]>([]), loading = ref(true);
const paged = useClientPaging(games, 12);
const anchor = paged.anchor;

async function load() {
  loading.value = true;
  try { games.value = (await api.get(`/sports/${sport.value}/games?horizon=${horizon.value}`)).data || []; }
  catch { games.value = []; toast(`${label.value} predictions could not be loaded.`, 'error', label.value); }
  finally { loading.value = false; }
}
function setHorizon(h: 'daily' | 'weekly') { horizon.value = h; if (paged.page.value !== 1) paged.setPage(1); load(); }
watch(sport, load, { immediate: true });
</script>

<style scoped>
.sport-hero{padding:28px 0 18px}.sport-hero h1{margin:6px 0}
.sport-tabs{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;align-items:center}
.sport-tabs a,.sport-tabs button{border:1px solid var(--line);border-radius:10px;padding:8px 14px;font-weight:600;font-size:13.5px;background:var(--surface);color:var(--ink);cursor:pointer;text-decoration:none}
.sport-tabs .active{background:var(--ink);color:var(--surface);border-color:var(--ink)}.spacer{flex:1}
.sport-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px;margin-bottom:30px}
.sport-game header{display:flex;justify-content:space-between;align-items:center;font-size:12px}
.status{font-weight:900;font-size:10px;color:#6b778c}.status.live{color:#ed275f}
.teams{display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:center;margin:12px 0}
.teams>div{display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;font-size:13px}.teams strong{font-size:20px}.at{color:#6b778c;font-weight:900}
.projection{font-size:12px;color:#4f5d73;text-align:center;margin-bottom:8px}
.pick{border-top:1px solid #eef1f5;padding-top:10px;margin-top:10px}.pick-head{display:flex;gap:6px;margin-bottom:6px}
.pick-line{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}.pick p{font-size:13px;margin:6px 0 0}
.free-badge{font-size:10px;font-weight:900;color:#1d6b3a;background:#eaf7ef;border-radius:6px;padding:3px 7px}
</style>
