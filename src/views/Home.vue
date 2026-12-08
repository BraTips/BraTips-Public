<template>
  <div class="home">
    <section class="wrap home-hero">
      <div class="board" aria-labelledby="board-title">
        <div class="board-head">
          <div>
            <h1 id="board-title">Today's board</h1>
            <p>{{ todayLabel }}. The strongest picks from our models and tipsters, ordered by kickoff.</p>
          </div>
          <span v-if="liveMatches.length" class="board-live"><i class="bt-live-dot"></i>{{ liveMatches.length }} live</span>
        </div>

        <ol v-if="loading.board" class="board-rows" aria-hidden="true">
          <li v-for="i in 5" :key="i" class="board-row"><span class="bt-skel" style="width:46px;height:22px"></span><span class="bt-skel" style="width:70%"></span><span class="bt-skel" style="width:60%"></span><span class="bt-skel" style="width:48px;height:28px"></span></li>
        </ol>
        <ol v-else-if="boardPicks.length" class="board-rows">
          <li v-for="(p, i) in boardPicks" :key="p._id" class="board-row" :style="{ '--i': i }">
            <RouterLink :to="pickLink(p)" class="board-link">
              <span class="board-time" :class="{ live: p.matchId?.status === 'live' }">{{ p.matchId?.status === 'live' ? 'Live' : clock(p.matchId?.kickoff) }}</span>
              <span class="board-fixture">
                <b>{{ p.matchId?.homeTeamId?.name || 'Home' }}</b>
                <b>{{ p.matchId?.awayTeamId?.name || 'Away' }}</b>
                <small>{{ p.league || p.matchId?.leagueId?.name }}</small>
              </span>
              <span class="board-pick">
                <small v-if="!p.locked">{{ p.isPremium ? 'Premium' : p.aiControlled ? 'AI pick' : 'Tipster pick' }}</small>
                <b :class="{ 'is-locked': p.locked }"><LockedPick v-if="p.locked" /><template v-else>{{ p.prediction }}</template></b>
              </span>
              <span class="board-odds" :class="{ 'is-locked': p.locked }">{{ p.locked ? '—' : formatOdds(p.odds) }}</span>
            </RouterLink>
          </li>
        </ol>
        <div v-else class="board-empty">No picks are published for today yet. New picks appear here as soon as the models publish them.</div>

        <div class="board-foot">
          <RouterLink to="/picks" class="btn">See all of today's tips</RouterLink>
          <RouterLink v-if="!premium" to="/subscription" class="board-ghost">Unlock Premium picks</RouterLink>
        </div>
      </div>

      <aside class="record" aria-labelledby="record-title">
        <h2 id="record-title">Our record</h2>
        <p class="record-sub">Every settled pick counts, wins and losses.</p>
        <div class="record-figure"><span class="num">{{ winRate }}<small>%</small></span><span>win rate across {{ settledTotal }} settled picks</span></div>
        <div class="record-ticks" :aria-label="`Last ${recent.length} results`">
          <i v-for="r in recent" :key="r._id" :class="r.status === 'won' ? 'w' : r.status === 'lost' ? 'l' : ''" :title="`${r.fixture}: ${r.status}`"></i>
        </div>
        <p class="record-note">Last {{ recent.length }} results, newest on the right.</p>
        <RouterLink to="/history" class="bt-link">Full results history</RouterLink>
        <hr />
        <ul class="record-sports">
          <li><RouterLink to="/picks"><b>Football</b><span>Top leagues worldwide</span></RouterLink></li>
          <li><RouterLink to="/sports/nba"><b>NBA</b><span>Spreads, totals, moneylines</span></RouterLink></li>
          <li><RouterLink to="/sports/nfl"><b>NFL</b><span>Elo and market lines</span></RouterLink></li>
          <li><RouterLink to="/sports/mlb"><b>MLB</b><span>Run lines and totals</span></RouterLink></li>
          <li><RouterLink to="/sports/nhl"><b>NHL</b><span>Puck lines and totals</span></RouterLink></li>
          <li><RouterLink to="/sports/tennis"><b>Tennis</b><span>ATP and WTA match winners</span></RouterLink></li>
          <li><RouterLink to="/sports/mma"><b>UFC</b><span>Fight winners</span></RouterLink></li>
        </ul>
      </aside>
    </section>

    <ForYou />
    <section v-if="bot.length" class="wrap bt-section">
      <div class="bt-section-head">
        <div><h2>Bet of the Day</h2><p>Two featured selections, picked by our AI and published every morning.</p></div>
        <RouterLink to="/bet-of-the-day" class="bt-link">Past picks and results</RouterLink>
      </div>
      <div class="bod-grid">
        <RouterLink v-for="b in bot" :key="b._id" :to="b.matchId?._id ? `/matches/${b.matchId._id}` : '/bet-of-the-day'" class="bod">
          <div class="bod-top">
            <span class="bod-league">{{ b.matchId?.leagueId?.name || 'Football' }}</span>
            <span class="bod-time">{{ dayClock(b.matchId?.kickoff) }}</span>
          </div>
          <div class="bod-teams"><span>{{ b.matchId?.homeTeamId?.name }}</span><span>{{ b.matchId?.awayTeamId?.name }}</span></div>
          <div class="bod-pick">
            <div><small>Selection</small><b>{{ b.prediction }}</b></div>
            <div class="bod-odds"><small>Odds</small><b class="num">{{ formatOdds(b.odds) }}</b></div>
          </div>
          <p v-if="b.analysis" class="bod-analysis">{{ b.analysis }}</p>
          <div class="bod-meta"><span v-if="b.confidence">{{ Math.round(b.confidence) }}% confidence</span><span v-if="b.status && b.status !== 'published'" :class="['bt-chip', b.status]">{{ b.status === 'won' ? 'Won' : b.status === 'lost' ? 'Lost' : b.status }}</span></div>
        </RouterLink>
      </div>
    </section>

    <section class="wrap bt-section">
      <div class="bt-section-head">
        <div><h2>Upcoming picks</h2><p>From our AI models and approved tipsters.</p></div>
        <div class="bt-segment" role="tablist" aria-label="Pick source">
          <button v-for="t in pickTabs" :key="t.key" type="button" role="tab" :aria-selected="pickTab === t.key" :class="{ active: pickTab === t.key }" @click="pickTab = t.key">{{ t.label }}</button>
        </div>
      </div>
      <div class="bt-list">
        <template v-if="loading.picks"><div v-for="i in 4" :key="i" class="bt-row"><span class="bt-skel" style="width:40px"></span><span class="bt-skel" style="width:60%"></span><span class="bt-skel" style="width:70%"></span><span class="bt-skel" style="width:40px"></span></div></template>
        <PickRow v-for="p in visiblePicks" v-else :key="p._id" :p="p" />
        <div v-if="!loading.picks && !visiblePicks.length" class="bt-empty"><b>No upcoming picks here yet</b>Check back closer to kickoff, or browse the full list.</div>
      </div>
      <div class="home-more"><RouterLink to="/picks" class="ghost">Browse all tips</RouterLink></div>
    </section>

    <section class="wrap bt-section home-split">
      <div>
        <div class="bt-section-head">
          <div><h2>Matches today</h2><p>Live scores and the latest 1X2 prices.</p></div>
          <RouterLink to="/matches" class="bt-link">All matches</RouterLink>
        </div>
        <div class="bt-list">
          <RouterLink v-for="mt in displayMatches" :key="mt._id" :to="`/matches/${mt._id}`" class="mrow">
            <span class="mrow-time" :class="{ live: mt.status === 'live' }"><template v-if="mt.status === 'live'"><i class="bt-live-dot"></i> Live</template><template v-else-if="mt.status === 'finished'">FT</template><template v-else>{{ clock(mt.kickoff) }}</template></span>
            <span class="mrow-teams">
              <span><TeamLogo :src="mt.homeTeamId?.logo" :name="mt.homeTeamId?.name" size="xs" />{{ mt.homeTeamId?.name }}</span>
              <span><TeamLogo :src="mt.awayTeamId?.logo" :name="mt.awayTeamId?.name" size="xs" />{{ mt.awayTeamId?.name }}</span>
            </span>
            <span v-if="mt.status !== 'scheduled'" class="mrow-score num"><b>{{ mt.homeScore }}</b><b>{{ mt.awayScore }}</b></span>
            <span v-else class="mrow-odds"><span v-for="o in (mt.odds || []).slice(0, 3)" :key="o.label"><small>{{ o.label }}</small>{{ formatOdds(o.value) }}</span></span>
          </RouterLink>
          <div v-if="!displayMatches.length" class="bt-empty"><b>No matches loaded</b>Fixtures for today appear here once they're published.</div>
        </div>
      </div>
      <div>
        <div class="bt-section-head">
          <div><h2>Leaderboard</h2><p>Human and AI tipsters, ranked by profit.</p></div>
          <RouterLink to="/tipster-rankings" class="bt-link">Monthly rankings</RouterLink>
        </div>
        <ol class="bt-list leaders">
          <li v-for="(t, i) in leaders" :key="t._id">
            <RouterLink :to="`/tipsters/${encodeURIComponent(t.username)}`">
              <span class="leader-rank num">{{ i + 1 }}</span>
              <span class="bt-tipster-avatar" :class="{ ai: t.isAi }">{{ t.username?.[0]?.toUpperCase() }}</span>
              <span class="leader-name"><b>{{ t.username }} <span v-if="t.isAi" class="bt-chip ai">AI</span></b><small>{{ t.wins }} won, {{ t.losses }} lost</small></span>
              <span class="leader-profit num" :class="Number(t.profit) >= 0 ? 'pos' : 'neg'">{{ Number(t.profit) >= 0 ? '+' : '' }}{{ Number(t.profit || 0).toFixed(1) }}</span>
            </RouterLink>
          </li>
          <li v-if="!leaders.length" class="bt-empty"><b>No tipsters yet</b>Rankings appear once picks settle.</li>
        </ol>
      </div>
    </section>
    <ChannelsStrip />
    <section class="wrap bt-section earn" aria-labelledby="earn-h">
      <div class="earn-card">
        <div class="earn-copy">
          <span class="earn-kicker">For tipsters</span>
          <h2 id="earn-h">Good at picking winners? Get paid every month.</h2>
          <p>30% of all Premium subscription revenue goes into a monthly pool that is shared between tipsters. The better your tracked record, the bigger your share. Every pick is settled automatically, so the results speak for themselves.</p>
          <div class="earn-cta">
            <RouterLink to="/tipster-signup" class="earn-btn">Become a tipster</RouterLink>
            <RouterLink to="/tipster-rankings" class="earn-link">See this month's rankings</RouterLink>
          </div>
          <small class="earn-fine">Rewards depend on performance and Premium revenue, and are not guaranteed.</small>
        </div>
        <ol class="earn-steps">
          <li><b>1</b><span><strong>Post your tips</strong>Share football picks with odds and reasoning. No fee to join.</span></li>
          <li><b>2</b><span><strong>Build a public record</strong>Settle 50 tips, with at least 5 in the month, to qualify for the pool.</span></li>
          <li><b>3</b><span><strong>Earn your share</strong>Your share is scored on win rate, volume, consistency, ROI and discipline.</span></li>
          <li><b>4</b><span><strong>Withdraw</strong>Cash out from $10 to mobile money or your bank account.</span></li>
        </ol>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { api } from '../services/api';
import TeamLogo from '../components/TeamLogo.vue';
import LockedPick from '../components/LockedPick.vue';
import ForYou from '../components/ForYou.vue';
import ChannelsStrip from '../components/ChannelsStrip.vue';
import PickRow from '../components/PickRow.vue';
import { formatOdds } from '../utils/formatters';

const matches = ref<any[]>([]), liveMatches = ref<any[]>([]), bot = ref<any[]>([]);
const daily = ref<any[]>([]), weekly = ref<any[]>([]), tipsterPicks = ref<any[]>([]);
const tipsters = ref<any[]>([]), recent = ref<any[]>([]), winRate = ref(0), settledTotal = ref(0), premium = ref(false);
const loading = ref({ board: true, picks: true });
const pickTabs = [{ key: 'today', label: 'Today' }, { key: 'week', label: 'This week' }, { key: 'tipsters', label: 'Tipsters' }] as const;
const pickTab = ref<'today' | 'week' | 'tipsters'>('today');

const todayLabel = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
const upcoming = (rows: any[]) => rows.filter((p) => ['scheduled', 'live'].includes(p.matchId?.status)).sort((a, b) => new Date(a.matchId?.kickoff).getTime() - new Date(b.matchId?.kickoff).getTime());
const boardPicks = computed(() => {
  const rows = upcoming(daily.value);
  const seen = new Set<string>();
  return rows.filter((p) => { const k = p.matchId?._id; if (!k || seen.has(k)) return false; seen.add(k); return true; }).slice(0, 6);
});
const visiblePicks = computed(() => (pickTab.value === 'today' ? upcoming(daily.value) : pickTab.value === 'week' ? upcoming(weekly.value) : upcoming(tipsterPicks.value)).slice(0, 8));
const displayMatches = computed(() => [...liveMatches.value, ...matches.value.filter((x) => x.status !== 'live')].slice(0, 8));
const leaders = computed(() => [...tipsters.value].sort((a, b) => Number(b.profit || 0) - Number(a.profit || 0)).slice(0, 6));

const clock = (v: any) => { const d = new Date(v); return Number.isNaN(d.getTime()) ? '—' : d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false }); };
const dayClock = (v: any) => { const d = new Date(v); return Number.isNaN(d.getTime()) ? '' : `${d.toLocaleDateString(undefined, { weekday: 'short' })} ${clock(v)}`; };
const pickLink = (p: any) => (p.tipsterId ? `/tipster-predictions/${p._id}` : `/predictions/${p._id}`);

let liveTimer: number | undefined;
async function loadLive() { try { liveMatches.value = (await api.get('/matches/live')).data || []; } catch { /* keep last */ } }

onMounted(() => {
  api.getSWR('/predictions?limit=50&horizon=daily&refresh=1', (f: any) => { daily.value = f.data || []; premium.value = Boolean(f.premium); }).then((r: any) => { daily.value = r.data || []; premium.value = Boolean(r.premium); }).catch(() => {}).finally(() => { loading.value.board = false; loading.value.picks = false; });
  api.getSWR('/predictions?limit=50&horizon=weekly&refresh=1', (f: any) => { weekly.value = f.data || []; }).then((r: any) => { weekly.value = r.data || []; }).catch(() => {});
  api.getSWR('/predictions?limit=50&tipster=true&refresh=1', (f: any) => { tipsterPicks.value = f.data || []; }).then((r: any) => { tipsterPicks.value = r.data || []; }).catch(() => {});
  api.getSWR('/bet-of-day', (f: any) => { bot.value = f.data || []; }).then((r: any) => { bot.value = r.data || []; }).catch(() => {});
  api.getSWR('/matches/today', (f: any) => { matches.value = f.data || []; }).then((r: any) => { matches.value = r.data || []; }).catch(() => {});
  api.getSWR('/tipsters', (f: any) => { tipsters.value = f.data || []; }).then((r: any) => { tipsters.value = r.data || []; }).catch(() => {});
  api.get('/prediction-history?limit=20').then((r: any) => {
    recent.value = (r.data || []).slice(0, 20).reverse();
    winRate.value = Math.round(Number(r.stats?.winRate || 0));
    settledTotal.value = Number(r.stats?.total || 0);
  }).catch(() => {});
  loadLive();
  liveTimer = window.setInterval(loadLive, 60_000);
});
onUnmounted(() => { if (liveTimer !== undefined) window.clearInterval(liveTimer); });
</script>

<style scoped>
.home-hero { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 20px; padding-top: 28px; align-items: start; }

/* The board: the one bold element on the page */
.board { background: #0b1527; color: #e9eef7; border-radius: 20px; padding: 26px 26px 22px; position: relative; overflow: hidden; }
[data-theme="dark"] .board { background: #0d1a30; border: 1px solid var(--line); }
.board::before { content: ''; position: absolute; inset: 0; background: repeating-linear-gradient(0deg, transparent 0 47px, rgba(255, 255, 255, .025) 47px 48px); pointer-events: none; }
.board-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; position: relative; }
.board h1 { color: #fff; font-size: clamp(40px, 6vw, 64px); margin: 0 0 4px; }
.board-head p { color: #93a1b8; margin: 0; font-size: 14.5px; }
.board-live { display: inline-flex; align-items: center; gap: 7px; padding: 6px 12px; border-radius: 999px; background: rgba(232, 36, 92, .14); color: #ff7aa0; font-weight: 600; font-size: 13px; white-space: nowrap; }
.board-rows { list-style: none; margin: 22px 0 0; padding: 0; position: relative; }
.board-row { border-top: 1px solid rgba(255, 255, 255, .08); }
.board-row:first-child { border-top: 0; }
li.board-row:has(.bt-skel) { display: grid; grid-template-columns: 64px 1fr 1fr 70px; gap: 16px; align-items: center; padding: 16px 0; }
.board-link { display: grid; grid-template-columns: 64px minmax(0, 1.2fr) minmax(0, 1fr) 84px; gap: 16px; align-items: center; padding: 14px 6px; color: inherit; text-decoration: none; border-radius: 10px; }
.board-link:hover { background: rgba(255, 255, 255, .04); }
.board-time { font: 800 22px/1 var(--font-display); font-variant-numeric: tabular-nums; color: #c3cddd; }
.board-time.live { color: #ff5a87; }
.board-fixture { display: flex; flex-direction: column; min-width: 0; }
.board-fixture b { font-weight: 600; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.board-fixture small, .board-pick small { color: #7f8ca3; font-size: 12px; margin-top: 2px; }
.board-pick { display: flex; flex-direction: column-reverse; min-width: 0; }
.board-pick b { font-weight: 600; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #fff; }
.board-pick b.is-locked { color: #e3b54b; }
.board-odds { justify-self: end; min-width: 76px; text-align: center; padding: 8px 6px 6px; border-radius: 8px; background: rgba(255, 255, 255, .06); font: 800 30px/1 var(--font-display); font-variant-numeric: tabular-nums; color: #fff; }
.board-odds.is-locked { color: #7f8ca3; }
.board-empty { position: relative; margin-top: 22px; padding: 22px; border-radius: 12px; background: rgba(255, 255, 255, .04); color: #c3cddd; }
.board-foot { position: relative; display: flex; gap: 10px; flex-wrap: wrap; margin-top: 18px; }
.board-ghost { display: inline-flex; align-items: center; min-height: 42px; padding: 0 16px; border-radius: 10px; border: 1px solid rgba(255, 255, 255, .2); color: #fff; text-decoration: none; font-weight: 600; font-size: 14px; }
.board-ghost:hover { border-color: #fff; }
@media (prefers-reduced-motion: no-preference) {
  .board-rows .board-row { animation: boardIn .5s cubic-bezier(.2, .7, .2, 1) both; animation-delay: calc(var(--i, 0) * 70ms + 80ms); }
  @keyframes boardIn { from { opacity: 0; transform: translateY(6px); } }
}

.record { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-panel); padding: 22px; }
.record h2 { font-size: 26px; margin: 0; }
.record-sub { color: var(--muted); font-size: 13.5px; margin: 2px 0 16px; }
.record-figure { display: flex; align-items: baseline; gap: 10px; }
.record-figure .num { font-size: 64px; line-height: .9; }
.record-figure .num small { font-size: 32px; }
.record-figure > span:last-child { font-size: 13px; color: var(--muted); max-width: 12ch; line-height: 1.3; }
.record-ticks { display: grid; grid-template-columns: repeat(20, 1fr); gap: 3px; margin: 18px 0 6px; }
.record-ticks i { height: 22px; border-radius: 2px; background: var(--line); }
.record-ticks i.w { background: var(--pitch); } .record-ticks i.l { background: var(--loss); }
.record-note { font-size: 12px; color: var(--muted); margin: 0 0 12px; }
.record hr { border: 0; border-top: 1px solid var(--line-soft); margin: 18px 0 8px; }
.record-sports { list-style: none; padding: 0; margin: 0; }
.record-sports a { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; padding: 9px 0; text-decoration: none; color: var(--ink); border-bottom: 1px solid var(--line-soft); }
.record-sports li:last-child a { border-bottom: 0; }
.record-sports b { font: 800 19px var(--font-display); }
.record-sports span { font-size: 12.5px; color: var(--muted); }
.record-sports a:hover b { color: var(--signal-ink); }

.bod-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 14px; }
.bod { display: flex; flex-direction: column; gap: 14px; padding: 20px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-panel); text-decoration: none; color: var(--ink); }
.bod:hover { border-color: var(--ink); }
.bod-top { display: flex; justify-content: space-between; font-size: 13px; color: var(--muted); }
.bod-teams { display: flex; flex-direction: column; font: 800 26px/1.05 var(--font-display); }
.bod-pick { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; padding: 14px; border-radius: 12px; background: var(--surface-2); }
.bod-pick small { display: block; font-size: 12px; color: var(--muted); }
.bod-pick b { font-size: 16px; font-weight: 700; }
.bod-odds { text-align: right; } .bod-odds b.num { font-size: 34px; line-height: 1; }
.bod-analysis { margin: 0; font-size: 14px; color: var(--muted); line-height: 1.55; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.bod-meta { display: flex; gap: 10px; align-items: center; font-size: 13px; color: var(--muted); }

.home-more { display: flex; justify-content: center; margin-top: 16px; }
.home-split { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 24px; }
.mrow { display: grid; grid-template-columns: 60px minmax(0, 1fr) auto; gap: 14px; align-items: center; padding: 12px 16px; border-top: 1px solid var(--line-soft); text-decoration: none; color: var(--ink); }
.mrow:first-child { border-top: 0; }
.mrow:hover { background: var(--surface-2); }
.mrow-time { font: 800 17px var(--font-display); font-variant-numeric: tabular-nums; color: var(--muted); display: inline-flex; align-items: center; gap: 5px; }
.mrow-time.live { color: var(--signal); }
.mrow-teams { display: flex; flex-direction: column; gap: 4px; min-width: 0; font-size: 14px; font-weight: 500; }
.mrow-teams > span { display: flex; align-items: center; gap: 8px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mrow-score { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; font-size: 19px; }
.mrow-odds { display: flex; gap: 4px; }
.mrow-odds > span { display: flex; flex-direction: column; align-items: center; min-width: 48px; padding: 5px 4px; border-radius: 8px; background: var(--surface-2); font-weight: 600; font-size: 13px; font-variant-numeric: tabular-nums; }
.mrow-odds small { font-size: 10.5px; color: var(--muted); font-weight: 500; }
.leaders { list-style: none; margin: 0; padding: 0; }
.leaders li a { display: grid; grid-template-columns: 26px 40px minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 12px 16px; border-top: 1px solid var(--line-soft); text-decoration: none; color: var(--ink); }
.leaders li:first-child a { border-top: 0; }
.leaders li a:hover { background: var(--surface-2); }
.leaders .bt-tipster-avatar { width: 40px; height: 40px; font-size: 16px; }
.leader-rank { font-size: 20px; color: var(--muted); }
.leader-name { min-width: 0; display: flex; flex-direction: column; }
.leader-name b { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.leader-name small { font-size: 12.5px; color: var(--muted); }
.leader-profit { font-size: 22px; }

@media (max-width: 1020px) { .home-hero { grid-template-columns: 1fr; } .record { display: grid; grid-template-columns: 1fr 1fr; column-gap: 28px; } .record hr { display: none; } .record-sports { grid-column: 2; grid-row: 1 / span 6; } }
@media (max-width: 860px) { .home-split { grid-template-columns: 1fr; } }
@media (max-width: 640px) {
  .home-hero { padding-top: 14px; }
  .board { padding: 20px 16px 18px; border-radius: 16px; }
  .board-link { grid-template-columns: 48px minmax(0, 1fr) 66px; gap: 10px; padding: 12px 2px; }
  .board-pick { grid-column: 2; grid-row: 2; flex-direction: row; gap: 6px; align-items: baseline; }
  .board-pick small { display: none; }
  .board-pick b { font-size: 13.5px; color: #ff9fbb; }
  .board-fixture { grid-column: 2; } .board-fixture small { display: none; }
  .board-fixture b { font-size: 14px; }
  .board-odds { grid-column: 3; grid-row: 1 / span 2; font-size: 24px; min-width: 60px; }
  .board-time { font-size: 18px; grid-row: 1 / span 2; }
  .record { display: block; }
  .record-figure .num { font-size: 52px; }
}
.earn-card { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 28px; padding: 32px; border-radius: 20px; background: #0b1527; color: #e9eef7; }
.earn-kicker { display: inline-block; padding: 4px 10px; border-radius: 999px; background: rgba(232, 36, 92, .16); color: #ff7aa0; font-weight: 600; font-size: 12.5px; }
.earn-copy h2 { color: #fff; font-size: clamp(26px, 3.4vw, 38px); line-height: 1.1; margin: 12px 0 10px; }
.earn-copy p { color: #aab6ca; margin: 0 0 18px; line-height: 1.55; }
.earn-cta { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; }
.earn-btn { display: inline-flex; align-items: center; min-height: 46px; padding: 0 22px; border-radius: 10px; background: #e8245c; color: #fff; font-weight: 700; text-decoration: none; }
.earn-btn:hover { background: #ff3d73; }
.earn-link { color: #fff; font-weight: 600; font-size: 14px; }
.earn-fine { display: block; margin-top: 14px; color: #7f8ca3; font-size: 12px; }
.earn-steps { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; align-content: center; }
.earn-steps li { display: grid; grid-template-columns: 38px minmax(0, 1fr); gap: 14px; align-items: start; padding: 14px; border-radius: 12px; background: rgba(255, 255, 255, .05); }
.earn-steps b { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%; background: rgba(232, 36, 92, .18); color: #ff7aa0; font-variant-numeric: tabular-nums; }
.earn-steps strong { display: block; color: #fff; font-size: 15px; margin-bottom: 2px; }
.earn-steps span { color: #aab6ca; font-size: 13.5px; line-height: 1.45; }
@media (max-width: 800px) { .earn-card { grid-template-columns: 1fr; padding: 22px 18px; gap: 20px; } }
</style>
