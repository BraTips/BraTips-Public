<template>
  <div class="pro-page page-animate"><div class="wrap">
    <section class="sport-hero">
            <h1>{{ label }} predictions</h1>
      <p v-if="isDuel(sport)">Match winner picks from Elo ratings{{ sport === 'tennis' ? ' with court-surface adjustments' : '' }}, checked by our AI analyst before they publish.</p>
      <p v-else>Moneyline, spread and total picks from Elo ratings and scoring projections, checked by our AI analyst before they publish.</p>
      <div class="sport-tabs">
        <RouterLink v-for="s in sports" :key="s" :to="`/sports/${s}`" :class="{ active: s === sport }">{{ sportLabel(s) }}</RouterLink>
        <span class="spacer"></span>
        <button :class="{ active: horizon === 'daily' }" @click="setHorizon('daily')">Today</button>
        <button :class="{ active: horizon === 'weekly' }" @click="setHorizon('weekly')">This week</button>
      </div>
    </section>

    <section v-if="rec && rec.all.picks" class="rec-strip" aria-label="Track record">
      <div><b>{{ rec.all.winRate }}%</b><span>win rate, {{ rec.all.picks }} settled picks</span></div>
      <div v-if="rec.last30.picks"><b>{{ rec.last30.won }}-{{ rec.last30.lost }}</b><span>last 30 days</span></div>
      <div v-for="b in rec.byConfidence" :key="b.range" class="rec-b"><b>{{ b.winRate }}%</b><span>won at {{ b.range }} model confidence ({{ b.picks }})</span></div>
    </section>

    <div v-if="loading" class="sport-grid" aria-busy="true" :aria-label="`Loading ${label} games`"><SkeletonCards :count="6" /></div>
    <EmptyState v-else-if="!games.length" :title="`No ${label} games right now`" message="Check back on game days. Off-season sports show no games." icon="◷" />
    <div v-else ref="anchor" class="sport-grid">
      <article v-for="g in paged.items.value" :key="g._id" :class="['game-card', g.status]">
        <header class="gc-top">
          <time>{{ kickoffLabel(g.kickoff) }}</time>
          <span :class="['gc-status', g.status]">{{ statusLabel(g.status) }}</span>
        </header>

        <div class="gc-teams">
          <div v-for="side in sides(g)" :key="side.key" :class="['gc-team', { winner: side.winner }]">
            <TeamLogo :src="side.team?.logo" :name="side.team?.name" size="sm" />
            <span class="gc-name">{{ side.team?.name }}</span>
            <span class="gc-tag">{{ side.tag }}</span>
            <strong v-if="g.status !== 'scheduled'" class="gc-score">{{ side.score ?? '–' }}</strong>
          </div>
        </div>

        <RouterLink :to="`/sports/${sport}/games/${g._id}`" :class="['gc-track', { live: g.status === 'live' }]">
          <i v-if="g.status === 'live'" class="bt-live-dot"></i>{{ g.status === 'live' ? 'Live tracker' : g.status === 'finished' ? 'Game recap' : 'Game details' }}<span aria-hidden="true">→</span>
        </RouterLink>

        <div v-if="g.projection" class="gc-proj">
          <div class="gc-bar" :title="`Home win ${homePct(g)}%`"><span :style="{ width: homePct(g) + '%' }"></span></div>
          <small v-if="isDuel(g.sport)">{{ g.home?.name }} {{ homePct(g) }}% · {{ g.away?.name }} {{ 100 - homePct(g) }}%</small>
          <small v-else>Projected {{ g.projection.projAway?.toFixed?.(0) }}–{{ g.projection.projHome?.toFixed?.(0) }} · Home win {{ homePct(g) }}%</small>
        </div>

        <div v-if="g.predictions.length || g.status !== 'finished'" class="gc-picks">
          <section v-for="p in g.predictions" :key="p._id" class="gc-pick">
            <div class="gc-pick-head">
              <span v-if="p.isPremium && !p.locked" class="chip gold">PREMIUM</span>
              <span v-else-if="!p.isPremium" class="chip green">FREE PICK</span>
              <span v-if="p.status !== 'published'" :class="['chip', 'result', p.status]">{{ p.status.toUpperCase() }}</span>
            </div>
            <LockedPick v-if="p.locked" block />
            <template v-else>
              <div class="gc-pick-main">
                <b class="gc-market">{{ p.prediction }}</b>
                <span class="gc-odds">@ {{ formatOdds(p.odds) }}</span>
              </div>
              <div v-if="p.confidence" class="gc-conf">
                <div class="gc-bar slim"><span :style="{ width: Math.min(100, p.confidence) + '%' }"></span></div>
                <small>{{ p.confidence }}% model confidence</small>
              </div>
              <details v-if="p.analysis || p.aiControlled" class="gc-why">
                <summary>Why this pick</summary>
                <p v-if="p.analysis">{{ p.analysis }}</p>
                <AiInsight :prediction="p" />
              </details>
            </template>
          </section>
          <p v-if="!g.predictions.length" class="gc-empty">{{ g.status === 'scheduled' ? 'No pick published for this game yet.' : 'No pick was published for this game.' }}</p>
        </div>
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
import LockedPick from '../components/LockedPick.vue';
import { sportLabel, isDuel } from '../utils/sports';
import EmptyState from '../components/EmptyState.vue';
import AiInsight from '../components/AiInsight.vue';
import SkeletonCards from '../components/SkeletonCards.vue';
import { formatOdds } from '../utils/formatters';
import { useToast } from '../composables/feedback';
import Pagination from '../components/Pagination.vue';
import { useClientPaging } from '../composables/pagination';

const route = useRoute(), { show: toast } = useToast();
const sports = ['nba', 'nfl', 'mlb', 'nhl', 'tennis', 'mma'];
const sport = computed(() => String(route.params.sport || 'nba').toLowerCase());
const label = computed(() => sportLabel(sport.value));
const horizon = ref<'daily' | 'weekly'>('daily');
const games = ref<any[]>([]), loading = ref(true);
const paged = useClientPaging(games, 12);
const anchor = paged.anchor;

const kickoffLabel = (d: string) => new Date(d).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const statusLabel = (s: string) => (s === 'finished' ? 'Final' : s === 'scheduled' ? 'Upcoming' : s === 'live' ? 'Live' : s.charAt(0).toUpperCase() + s.slice(1));
const homePct = (g: any) => Math.round((g.projection?.homeWinProb || 0) * 100);
function sides(g: any) {
  const done = g.status === 'finished' && g.homeScore != null && g.awayScore != null;
  if (isDuel(g.sport)) return [
    { key: 'home', team: g.home, score: g.homeScore, tag: '', winner: done && g.homeScore > g.awayScore },
    { key: 'away', team: g.away, score: g.awayScore, tag: '', winner: done && g.awayScore > g.homeScore }
  ];
  return [
    { key: 'away', team: g.away, score: g.awayScore, tag: isDuel(g.sport) ? '' : 'Away', winner: done && g.awayScore > g.homeScore },
    { key: 'home', team: g.home, score: g.homeScore, tag: isDuel(g.sport) ? '' : 'Home', winner: done && g.homeScore > g.awayScore }
  ];
}

const rec = ref<any>(null);
async function loadRecord() { try { rec.value = ((await api.get('/sports/record')).data || []).find((r: any) => r.sport === sport.value) || null } catch { rec.value = null } }
async function load() {
  void loadRecord();
  loading.value = true;
  try { games.value = (await api.get(`/sports/${sport.value}/games?horizon=${horizon.value}`)).data || []; }
  catch { games.value = []; toast(`${label.value} predictions could not be loaded.`, 'error', label.value); }
  finally { loading.value = false; }
}
function setHorizon(h: 'daily' | 'weekly') { horizon.value = h; if (paged.page.value !== 1) paged.setPage(1); load(); }
watch(sport, load, { immediate: true });
</script>

<style scoped>
.rec-strip{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 16px}.rec-strip div{background:var(--surface);border:1px solid var(--line-soft);border-radius:12px;padding:9px 14px;display:flex;flex-direction:column}.rec-strip b{font-size:18px;color:var(--ink)}.rec-strip span{font-size:12px;color:var(--muted)}
.sport-hero{padding:28px 0 18px}.sport-hero h1{margin:6px 0}
.sport-tabs{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;align-items:center}
.sport-tabs a,.sport-tabs button{border:1px solid var(--line);border-radius:10px;padding:8px 14px;font-weight:600;font-size:13.5px;background:var(--surface);color:var(--ink);cursor:pointer;text-decoration:none}
.sport-tabs .active{background:var(--ink);color:var(--surface);border-color:var(--ink)}.spacer{flex:1}

/* Cards keep their natural height, so a short card never has an empty gap inside it. */
.sport-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:16px;margin-bottom:30px;align-items:start}
.game-card{display:flex;flex-direction:column;gap:14px;background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:16px;box-shadow:var(--shadow-panel);min-width:0}
.gc-top{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;color:var(--muted)}
.gc-top time{font-weight:600}
.gc-status{font-size:10px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;padding:3px 8px;border-radius:99px;background:var(--surface-2);color:var(--muted)}
.gc-status.live{background:#fde8ee;color:var(--signal-ink)}
.gc-status.scheduled{background:#eaf1ff;color:#2556b8}

.gc-teams{display:grid;gap:8px}
.gc-team{display:grid;grid-template-columns:36px minmax(0,1fr) auto auto;align-items:center;gap:10px;padding:8px 10px;border-radius:12px;background:var(--surface-2)}
.gc-name{font-weight:700;font-size:14px;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gc-tag{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--muted)}
.gc-score{font-size:20px;min-width:34px;text-align:right;color:var(--muted);font-variant-numeric:tabular-nums}
.gc-team.winner{background:#eaf7ef}.gc-team.winner .gc-score{color:var(--ink)}
.game-card.finished .gc-team:not(.winner) .gc-name{font-weight:600;color:var(--muted)}

.gc-proj{display:grid;gap:6px}.gc-proj small{font-size:12px;color:var(--muted)}
.gc-bar{height:6px;border-radius:99px;background:var(--line-soft);overflow:hidden}
.gc-bar span{display:block;height:100%;border-radius:inherit;background:var(--ink)}
.gc-bar.slim{height:4px}.gc-bar.slim span{background:var(--pitch)}

.gc-picks{display:grid;gap:10px;padding-top:12px;border-top:1px solid var(--line-soft)}
.gc-pick{display:grid;gap:8px}
.gc-pick-head{display:flex;gap:6px;flex-wrap:wrap}
.chip{font-size:10px;font-weight:800;letter-spacing:.05em;border-radius:6px;padding:3px 7px}
.chip.green{color:#1d6b3a;background:#eaf7ef}.chip.gold{color:var(--gold);background:var(--gold-soft)}
.chip.result.won{background:#eaf7ef;color:#1d6b3a}.chip.result.lost{background:#fde8ee;color:var(--loss)}.chip.result.void,.chip.result.pending{background:var(--surface-2);color:var(--muted)}
.gc-pick-main{display:flex;justify-content:space-between;align-items:baseline;gap:10px}
.gc-market{font-size:17px;line-height:1.25;color:var(--ink);overflow-wrap:anywhere}
.gc-odds{font-weight:800;font-size:14px;color:var(--ink);background:var(--surface-2);border-radius:8px;padding:4px 9px;white-space:nowrap}
.gc-conf{display:grid;gap:5px}.gc-conf small{font-size:11.5px;color:var(--muted)}
.gc-why{font-size:13px}
.gc-why summary{cursor:pointer;font-weight:700;color:var(--signal-ink);list-style:none;display:inline-flex;align-items:center;gap:6px}
.gc-why summary::-webkit-details-marker{display:none}
.gc-why summary::after{content:'+';font-weight:900}.gc-why[open] summary::after{content:'\2212'}
.gc-why p{margin:8px 0 0;color:var(--muted);line-height:1.55}
.gc-locked{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px;border-radius:12px;background:var(--gold-soft);border:1px dashed #e3cf9a}
.gc-locked div{display:grid;gap:2px}.gc-locked b{font-size:14px;color:var(--ink)}.gc-locked small{font-size:11.5px;color:var(--muted)}
.gc-track{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:10px;padding:9px 12px;border-radius:10px;border:1px solid var(--line);background:var(--surface-2);color:var(--ink);font-size:13px;font-weight:700;text-decoration:none}.gc-track:hover{border-color:var(--ink)}.gc-track.live{background:var(--signal);border-color:var(--signal);color:#fff}
.gc-btn{white-space:nowrap;border:1px solid var(--ink);background:var(--ink);color:var(--surface);border-radius:10px;padding:8px 12px;font-size:12.5px;font-weight:700;text-decoration:none}
.gc-empty{margin:0;font-size:12.5px;color:var(--muted);text-align:center;padding:10px 0}
@media (max-width:420px){.sport-grid{grid-template-columns:1fr}.gc-locked{flex-direction:column;align-items:stretch;text-align:center}}
</style>
