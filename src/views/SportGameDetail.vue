<template>
  <div class="sg-page">
    <section class="sg-hero">
      <div class="wrap">
        <RouterLink :to="`/sports/${sport}`" class="sg-back"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5 5.5 8 10 12.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>{{ sportLabel(sport) }} games</RouterLink>
        <div v-if="game" class="sg-score">
          <p class="sg-meta"><b>{{ game.league || sport.toUpperCase() }}</b><span>{{ kickoffText }}</span></p>
          <div class="sg-teams">
            <div class="sg-team"><TeamLogo :src="game.home?.logo" :name="game.home?.name" size="lg" /><strong>{{ game.home?.name }}</strong><small v-if="!duel">Home</small></div>
            <div class="sg-center" :class="stateClass">
              <span class="sg-status"><i v-if="stateClass === 'live'" class="bt-live-dot"></i>{{ statusText }}</span>
              <b v-if="played" class="sg-nums"><template v-if="sport === 'mma'"><span>{{ homeScore > awayScore ? 'WIN' : 'LOSS' }}</span><i>–</i><span>{{ awayScore > homeScore ? 'WIN' : 'LOSS' }}</span></template><template v-else><span>{{ homeScore }}</span><i>–</i><span>{{ awayScore }}</span></template></b>
              <b v-else class="sg-nums sg-clock">{{ timeOnly }}</b>
              <small v-if="game.venue">{{ game.venue }}</small>
            </div>
            <div class="sg-team"><TeamLogo :src="game.away?.logo" :name="game.away?.name" size="lg" /><strong>{{ game.away?.name }}</strong><small v-if="!duel">Away</small></div>
          </div>
        </div>
      </div>
    </section>

    <div v-if="loading" class="wrap sg-loading"><SkeletonCards variant="detail" /></div>
    <div v-else-if="!game" class="wrap"><div class="bt-list bt-empty"><b>Game not found</b>It may have been removed. <RouterLink :to="`/sports/${sport}`">Back to games</RouterLink></div></div>

    <main v-else class="wrap sg-layout">
      <div class="sg-main">
        <HighlightCard v-if="game.status === 'finished'" :h="game.highlight" placeholder />
        <section class="sg-panel">
          <header class="sg-head"><h2>{{ game.status === 'scheduled' ? 'Game tracker' : game.status === 'finished' ? 'Game recap' : 'Live tracker' }}</h2></header>
          <LiveTracker :url="`/sports/${sport}/games/${game._id}/tracker`" @update="onTracker" />
        </section>

        <section class="sg-panel">
          <header class="sg-head"><h2>Our picks</h2><span class="sg-sub">{{ game.predictions.length }} {{ game.predictions.length === 1 ? 'pick' : 'picks' }}</span></header>
          <template v-for="p in game.predictions" :key="p._id">
            <RouterLink v-if="p.locked" to="/subscription" class="sg-tip is-locked"><span class="bt-chip premium">Premium</span><span class="sg-tip-main"><b>Unlock with Premium</b><small>Subscribers see the selection and odds</small></span></RouterLink>
            <RouterLink v-else :to="`/predictions/${p._id}`" class="sg-tip">
              <span class="sg-tags"><span v-if="p.isPremium" class="bt-chip premium">Premium</span><span v-if="p.status === 'won'" class="bt-chip won">Won</span><span v-else-if="p.status === 'lost'" class="bt-chip lost">Lost</span></span>
              <span class="sg-tip-main"><b>{{ p.prediction }}</b><small>BraTipsters model<template v-if="p.confidence"> · {{ p.confidence }}% confidence</template></small></span>
              <b class="sg-odds num">{{ formatOdds(p.odds) }}</b>
            </RouterLink>
          </template>
          <div v-if="!game.predictions.length" class="sg-empty"><b>No pick for this game</b>{{ game.status === 'scheduled' ? 'Picks are published closer to the game.' : 'We did not publish a pick for this game.' }}</div>
        </section>
      </div>

      <aside class="sg-side">
        <section class="sg-panel">
          <h3>Game info</h3>
          <dl class="sg-info">
            <div><dt>Competition</dt><dd>{{ game.league || sport.toUpperCase() }}</dd></div>
            <div><dt>Start</dt><dd>{{ kickoffText }}</dd></div>
            <div v-if="venue"><dt>Venue</dt><dd>{{ venue }}</dd></div>
            <div><dt>Status</dt><dd>{{ statusText }}</dd></div>
          </dl>
        </section>
        <section v-if="game.projection && duel" class="sg-panel">
          <h3>Win probability</h3>
          <div class="sg-proj"><b class="num">{{ winPct }}%</b><div class="sg-bar"><i :style="{ width: winPct + '%' }"></i></div><b class="num">{{ 100 - winPct }}%</b></div>
          <p class="sg-note">{{ game.home?.name }} vs {{ game.away?.name }}. Model estimate from Elo ratings<template v-if="game.projection.surface && game.projection.surface !== 'all'"> on {{ game.projection.surface }}</template>. Not a guarantee.</p>
        </section>
        <section v-else-if="game.projection" class="sg-panel">
          <h3>Model projection</h3>
          <div class="sg-proj"><b class="num">{{ fmt(game.projection.projAway) }}</b><div class="sg-bar"><i :style="{ width: homeWidth + '%' }"></i></div><b class="num">{{ fmt(game.projection.projHome) }}</b></div>
          <p class="sg-note">{{ game.away?.abbr || 'Away' }} vs {{ game.home?.abbr || 'Home' }} projected score. Pre-game estimate, not live.</p>
        </section>
        <p class="sg-note">Odds and picks are information, not a guarantee. Bet only what you can afford to lose. 18+.</p>
      </aside>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { api } from '../services/api';
import TeamLogo from '../components/TeamLogo.vue';
import LiveTracker from '../components/LiveTracker.vue';
import { isDuel, sportLabel } from '../utils/sports';
import HighlightCard from '../components/HighlightCard.vue';
import SkeletonCards from '../components/SkeletonCards.vue';
import { formatOdds } from '../utils/formatters';

const route = useRoute();
const sport = computed(() => String(route.params.sport || 'nba'));
const duel = computed(() => isDuel(sport.value));
const winPct = computed(() => Math.round(Number(game.value?.projection?.homeWinProb ?? 0.5) * 100));
const game = ref<any>(null);
const loading = ref(true);
const live = ref<any>(null);

async function load() {
  loading.value = true; live.value = null;
  try { game.value = (await api.get(`/sports/${sport.value}/games/${String(route.params.id)}`)).data; } catch { game.value = null; } finally { loading.value = false; }
}
watch(() => route.fullPath, load, { immediate: true });
function onTracker(t: any) { live.value = t; }

const state = computed(() => live.value?.status.state || (game.value?.status === 'live' ? 'in' : game.value?.status === 'finished' ? 'post' : 'pre'));
const stateClass = computed(() => (state.value === 'in' ? 'live' : state.value === 'post' ? 'finished' : 'scheduled'));
const played = computed(() => state.value !== 'pre');
const homeScore = computed(() => live.value?.home.score ?? game.value?.homeScore ?? 0);
const awayScore = computed(() => live.value?.away.score ?? game.value?.awayScore ?? 0);
const statusText = computed(() => {
  if (live.value?.status.state === 'in') return live.value.status.short || 'Live';
  if (game.value?.status === 'live') return 'Live';
  return ({ finished: 'Final', postponed: 'Postponed', cancelled: 'Cancelled' } as Record<string, string>)[game.value?.status] || 'Scheduled';
});
const venue = computed(() => game.value?.venue || live.value?.venue || '');
const kickoffText = computed(() => { const d = new Date(game.value?.kickoff); return Number.isNaN(d.getTime()) ? '' : d.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); });
const timeOnly = computed(() => { const d = new Date(game.value?.kickoff); return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }); });
const homeWidth = computed(() => { const a = Number(game.value?.projection?.projAway || 0), b = Number(game.value?.projection?.projHome || 0); return a + b ? Math.max(8, Math.min(92, (b / (a + b)) * 100)) : 50; });
const fmt = (v: any) => (v == null ? '–' : Number(v).toFixed(0));
</script>

<style scoped>
.sg-hero { background: #0e1a30; color: #fff; padding: 18px 0 28px; position: relative; overflow: hidden; }
.sg-hero::before { content: ''; position: absolute; inset: 0; background: radial-gradient(60% 120% at 50% 0%, color-mix(in srgb, var(--pitch) 30%, transparent), transparent 70%); pointer-events: none; }
.sg-hero .wrap { position: relative; }
.sg-back { display: inline-flex; align-items: center; gap: 4px; color: rgba(255,255,255,.7); text-decoration: none; font-size: 13.5px; }
.sg-back:hover { color: #fff; }
.sg-meta { max-width: none; display: flex; justify-content: center; gap: 10px; margin: 6px 0 18px; font-size: 13.5px; color: rgba(255,255,255,.7); flex-wrap: wrap; }
.sg-meta b { color: #fff; font-weight: 600; }
.sg-teams { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 20px; max-width: 820px; margin: 0 auto; }
.sg-team { display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; min-width: 0; }
.sg-team strong { font: 800 clamp(18px, 2.6vw, 28px)/1.05 var(--font-display); text-transform: uppercase; }
.sg-team small { color: rgba(255,255,255,.55); font-size: 12px; }
.sg-team :deep(.team-logo) { width: 72px; height: 72px; background: rgba(255,255,255,.95); border-radius: 50%; padding: 8px; }
.sg-center { display: flex; flex-direction: column; align-items: center; gap: 6px; min-width: 150px; }
.sg-status { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: rgba(255,255,255,.1); }
.sg-center.live .sg-status { background: var(--signal); }
.sg-nums { display: flex; align-items: center; gap: 14px; font: 900 clamp(48px, 8vw, 84px)/.9 var(--font-display); font-variant-numeric: tabular-nums; }
.sg-nums i { font-style: normal; opacity: .4; font-weight: 400; }
.sg-clock { font-size: clamp(36px, 6vw, 56px); }
.sg-center small { color: rgba(255,255,255,.6); font-size: 12.5px; text-align: center; }
.sg-loading { padding-top: 20px; }
.sg-layout { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 20px; padding-top: 20px; padding-bottom: 40px; align-items: start; }
.sg-main, .sg-side { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
.sg-side { position: sticky; top: calc(var(--header-h, 64px) + 16px); }
.sg-panel { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-panel); padding: 18px; min-width: 0; }
.sg-panel h3 { font: 800 19px/1.1 var(--font-display); margin: 0 0 12px; text-transform: uppercase; }
.sg-head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 14px; }
.sg-head h2 { font: 800 22px/1.1 var(--font-display); margin: 0; text-transform: uppercase; }
.sg-sub { font-size: 12.5px; color: var(--muted); }
.sg-tip { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 12px 0; border-top: 1px solid var(--line-soft); color: var(--ink); text-decoration: none; }
.sg-tip:first-of-type { border-top: 0; }
.sg-tags { display: flex; gap: 5px; min-width: 64px; }
.sg-tip-main { display: flex; flex-direction: column; min-width: 0; }
.sg-tip-main small { font-size: 12.5px; color: var(--muted); }
.sg-tip.is-locked b { color: var(--gold); }
.sg-odds { font: 800 22px var(--font-display); }
.sg-empty { display: flex; flex-direction: column; gap: 4px; padding: 18px; border-radius: 12px; background: var(--surface-2); color: var(--muted); font-size: 14px; }
.sg-empty b { color: var(--ink); }
.sg-info { margin: 0; display: grid; gap: 10px; }
.sg-info div { display: flex; justify-content: space-between; gap: 12px; font-size: 13.5px; }
.sg-info dt { color: var(--muted); } .sg-info dd { margin: 0; font-weight: 600; text-align: right; }
.sg-proj { display: grid; grid-template-columns: auto 1fr auto; gap: 12px; align-items: center; }
.sg-proj b { font: 800 26px var(--font-display); }
.sg-bar { height: 8px; border-radius: 99px; background: color-mix(in srgb, var(--signal) 30%, var(--surface-2)); overflow: hidden; }
.sg-bar i { display: block; height: 100%; background: var(--ink); }
.sg-note { font-size: 12.5px; color: var(--muted); margin: 10px 0 0; }
@media (max-width: 980px) { .sg-layout { grid-template-columns: 1fr; } .sg-side { position: static; } }
@media (max-width: 640px) { .sg-teams { gap: 8px; } .sg-team :deep(.team-logo) { width: 52px; height: 52px; padding: 6px; } .sg-center { min-width: 100px; } .sg-panel { padding: 14px; } }
</style>
