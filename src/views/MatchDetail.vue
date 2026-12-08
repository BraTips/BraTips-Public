<template>
  <div class="md-page">
    <section class="md-board">
      <div class="wrap">
        <RouterLink to="/matches" class="md-back"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5 5.5 8 10 12.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>Matches</RouterLink>
        <div v-if="match" class="md-score">
          <p class="md-meta"><img v-if="match.leagueId?.logo" :src="match.leagueId.logo" alt="" /><b>{{ leagueName }}</b><span>{{ kickoffDay }}</span></p>
          <div class="md-teams">
            <div class="md-team"><TeamLogo :src="home.logo" :name="home.name" size="lg" /><strong>{{ home.name }}</strong><ul v-if="scorers.home.length" class="md-scorers"><li v-for="g in scorers.home" :key="g.id">{{ g.name }} <em>{{ g.min }}</em></li></ul><button v-if="auth.isLoggedIn && home._id" type="button" class="md-follow" :class="{ on: favs.isTeam(home._id) }" :aria-pressed="favs.isTeam(home._id)" @click="followTeam(home)">{{ favs.isTeam(home._id) ? 'Following' : 'Follow' }}</button></div>
            <div class="md-center" :class="match.status">
              <span class="md-status"><i v-if="match.status === 'live'" class="bt-live-dot"></i>{{ statusText }}<template v-if="match.status === 'live' && liveClock"> · {{ liveClock }}</template></span>
              <b v-if="isPlayed" class="md-nums"><span>{{ liveHome }}</span><i>–</i><span>{{ liveAway }}</span></b>
              <b v-else class="md-nums md-clock">{{ time(match.kickoff) }}</b>
              <small v-if="match.venue?.name">{{ match.venue.name }}</small>
              <div v-if="match.status === 'live'" class="md-mini" aria-hidden="true"><i :style="{ width: (live?.progress || 0) * 100 + '%' }"></i></div>
            </div>
            <div class="md-team"><TeamLogo :src="away.logo" :name="away.name" size="lg" /><strong>{{ away.name }}</strong><ul v-if="scorers.away.length" class="md-scorers"><li v-for="g in scorers.away" :key="g.id">{{ g.name }} <em>{{ g.min }}</em></li></ul><button v-if="auth.isLoggedIn && away._id" type="button" class="md-follow" :class="{ on: favs.isTeam(away._id) }" :aria-pressed="favs.isTeam(away._id)" @click="followTeam(away)">{{ favs.isTeam(away._id) ? 'Following' : 'Follow' }}</button></div>
          </div>
          <div v-if="oneXTwo.length" class="md-prices">
            <div v-for="(x, i) in oneXTwo" :key="x.k" class="md-price"><span>{{ x.k }} <em>{{ x.l }}</em></span><b class="num">{{ x.o ? price(x.o.value) : '–' }}</b><small v-if="implied[i]">{{ implied[i] }}% implied</small></div>
          </div>
        </div>
      </div>
    </section>

    <div v-if="loading" class="wrap md-loading"><span class="bt-skel" style="height:160px"></span><span class="bt-skel" style="height:220px"></span></div>
    <div v-else-if="!match" class="wrap"><div class="bt-list bt-empty"><b>Match not found</b>It may have been removed. <RouterLink to="/matches">Back to matches</RouterLink></div></div>

    <main v-else class="wrap md-layout">
      <div class="md-main">
        <nav class="md-tabs" role="tablist" aria-label="Match sections">
          <button v-for="tab in tabs" :key="tab.id" type="button" role="tab" :aria-selected="activeTab === tab.id" :class="{ active: activeTab === tab.id }" @click="activeTab = tab.id; tabChosen = true">{{ tab.label }}</button>
        </nav>
        <template v-if="activeTab === 'highlights'">
          <HighlightCard :h="match.highlight" placeholder />
          <button type="button" class="md-recap-link" @click="activeTab = 'tracker'; tabChosen = true">See the full match recap →</button>
        </template>

        <template v-if="activeTab === 'chat'">
          <MatchChat :match-id="match._id" :live="match.status === 'live'" />
        </template>

        <template v-if="activeTab === 'overview'">
          <GameWidget v-if="match.status === 'scheduled'" :match="match" />
          <section v-if="selectedPrediction" class="md-panel md-feature">
            <header class="md-head"><h2>{{ selectedPrediction.tipsterId?.name || 'Tipster pick' }}</h2><span v-if="selectedPrediction.isPremium" class="bt-chip premium">Premium</span></header>
            <div class="md-pick-big">
              <div><small>Selection</small><b>{{ selectedPrediction.locked ? 'Unlock with Premium' : selectedPrediction.prediction }}</b></div>
              <div class="md-pick-odds"><small>Odds</small><b class="num">{{ selectedPrediction.locked ? '–' : price(selectedPrediction.odds) }}</b></div>
            </div>
            <template v-if="!selectedPrediction.locked">
              <p class="md-analysis">{{ selectedPrediction.analysis || 'The tipster did not publish reasoning for this pick.' }}</p>
              <AiInsight :prediction="selectedPrediction" />
              <RouterLink :to="`/predictions/${selectedPrediction._id}`" class="md-link">Full prediction details</RouterLink>
            </template>
            <RouterLink v-else to="/subscription" class="btn">See Premium plans</RouterLink>
          </section>

          <section class="md-panel">
            <header class="md-head"><h2>Our picks</h2><span class="md-sub">{{ predictions.length }} {{ predictions.length === 1 ? 'pick' : 'picks' }}</span></header>
            <RouterLink v-for="p in predictions" :key="p._id" :to="p.locked ? '/subscription' : predictionPath(p._id)" class="md-tip" :class="{ 'is-locked': p.locked }">
              <span class="md-tip-tags">
                <span v-if="p.isPremium" class="bt-chip premium">Premium</span>
                <span v-else-if="p.aiControlled" class="bt-chip ai">AI pick</span>
                <span v-if="p.status === 'won'" class="bt-chip won">Won</span><span v-else-if="p.status === 'lost'" class="bt-chip lost">Lost</span>
              </span>
              <span class="md-tip-main"><b>{{ p.locked ? 'Unlock with Premium' : p.prediction }}</b><small>{{ p.locked ? 'Subscribers see the selection and odds' : (p.systemGenerated ? 'BraTipsters model' : (p.tipsterId?.name || 'Tipster')) }}<template v-if="!p.locked && p.confidence"> · {{ p.confidence }}% confidence</template></small></span>
              <b class="md-tip-odds num">{{ p.locked ? '' : price(p.odds) }}</b>
            </RouterLink>
            <div v-if="!predictions.length" class="md-empty"><b>{{ emptyPickTitle }}</b>{{ emptyPickText }}</div>
          </section>

          <div class="md-two">
            <section class="md-panel">
              <header class="md-head"><h2>Form</h2><span class="md-sub">Last 5</span></header>
              <div class="md-form"><FormList :team="home.name" :rows="research.recent?.home || []" /><FormList :team="away.name" :rows="research.recent?.away || []" /></div>
            </section>
            <section class="md-panel">
              <header class="md-head"><h2>Expected goals</h2></header>
              <div class="md-xg"><b class="num">{{ xg.home ?? '–' }}</b><div class="md-bar"><i :style="{ width: xgWidth + '%' }"></i></div><b class="num">{{ xg.away ?? '–' }}</b></div>
              <p class="md-note">Shown when the data source reports xG for this game.</p>
            </section>
          </div>

          <section v-if="odds.length" class="md-panel">
            <header class="md-head"><h2>Markets</h2><RouterLink to="/dropping-odds" class="md-link">Dropping odds</RouterLink></header>
            <div class="md-markets">
              <div v-for="group in topMarkets" :key="group.name" class="md-market">
                <b>{{ group.name }}</b>
                <div v-for="o in group.items.slice(0, 4)" :key="oddKey(o)" class="md-market-line"><span>{{ o.label }}</span><strong class="num">{{ price(o.value) }}</strong><em :class="movementClass(o.movementPct)">{{ movement(o.movementPct) }}</em></div>
              </div>
            </div>
          </section>
        </template>

        <section v-else-if="activeTab === 'stats'" class="md-panel">
          <header class="md-head"><h2>Statistics</h2><span class="md-sub">Updates during the game</span></header>
          <div v-if="statRows.length" class="md-stats">
            <div class="md-stat-teams"><b>{{ home.shortName || home.name }}</b><b>{{ away.shortName || away.name }}</b></div>
            <div v-for="s in statRows" :key="s.name" class="md-stat">
              <div class="md-stat-row"><b class="num">{{ s.home }}</b><span>{{ s.name }}</span><b class="num">{{ s.away }}</b></div>
              <div class="md-stat-bar"><i :style="{ width: statPct(s) + '%' }"></i></div>
            </div>
          </div>
          <div v-else class="md-empty"><b>No statistics yet</b>{{ match.status === 'scheduled' ? 'Statistics appear once the match kicks off.' : 'The data source has no statistics for this game.' }}</div>
        </section>

        <section v-else-if="activeTab === 'h2h'" class="md-panel">
          <header class="md-head"><h2>Head to head</h2></header>
          <div v-if="research.h2h?.length">
            <div v-for="row in research.h2h" :key="row.id" class="md-h2h"><span class="md-h2h-date">{{ formatDate(row.starting_at) }}</span><b>{{ row.name }}</b><strong class="num">{{ row.result_info || '–' }}</strong></div>
          </div>
          <div v-else class="md-empty"><b>No previous meetings found</b>These teams have not met in the past year of results we hold.</div>
        </section>

        <section v-else-if="activeTab === 'tracker'" class="md-panel">
          <header class="md-head"><h2>{{ match.status === 'finished' ? 'Match recap' : 'Match tracker' }}</h2><span class="md-sub">{{ match.status === 'finished' ? 'Final events and stats' : 'Goals, cards and stats, live' }}</span></header>
          <LiveTracker :url="`/matches/${match._id}/tracker`" @update="onTracker" />
        </section>

        <section v-else-if="activeTab === 'table'" class="md-panel">
          <header class="md-head"><h2>Standings</h2><span class="md-sub">{{ leagueName }}</span></header>
          <div v-if="research.standings?.length" class="md-table">
            <div class="md-trow md-thead"><span>#</span><span>Team</span><span>Pts</span></div>
            <div v-for="row in research.standings" :key="row.participantId" class="md-trow" :class="{ mine: [home.externalId, away.externalId].includes(row.participantId) || [home.name, away.name].includes(row.participant) }"><span class="num">{{ row.position }}</span><b>{{ row.participant || standingName(row.participantId) }}</b><strong class="num">{{ row.points }}</strong></div>
          </div>
          <div v-else class="md-empty"><b>No table for this competition</b>Cups and friendlies have no league table.</div>
        </section>
      </div>

      <aside class="md-side">
        <section class="md-panel">
          <h3>Match info</h3>
          <dl class="md-info">
            <div><dt>Competition</dt><dd>{{ leagueName }}</dd></div>
            <div><dt>Kick-off</dt><dd>{{ formatDate(match.kickoff) }}, {{ time(match.kickoff) }}</dd></div>
            <div><dt>Venue</dt><dd>{{ match.venue?.name || 'To be confirmed' }}</dd></div>
            <div><dt>Status</dt><dd>{{ statusText }}</dd></div>
          </dl>
        </section>
        <section class="md-panel md-cta">
          <h3>Every pick, every day</h3>
          <p>Premium unlocks all model picks with odds of 1.45 and above.</p>
          <RouterLink to="/subscription" class="btn btn-wide">See Premium plans</RouterLink>
        </section>
        <p class="md-note">Odds and picks are information, not a guarantee. Bet only what you can afford to lose. 18+.</p>
      </aside>
    </main>
  </div>
</template>

<script setup lang="ts">
import MatchChat from '../components/MatchChat.vue';
import HighlightCard from '../components/HighlightCard.vue';
import GameWidget from '../components/GameWidget.vue';
import AiInsight from '../components/AiInsight.vue';
import LiveTracker from '../components/LiveTracker.vue';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { api } from '../services/api';
import TeamLogo from '../components/TeamLogo.vue';
import FormList from '../components/FormList.vue';
import EmptyState from '../components/EmptyState.vue';
import { formatDate, formatOdds, formatTime } from '../utils/formatters';
import { useAuth } from '../stores/auth';
import { useFavorites } from '../stores/favorites';
import { useToast } from '../composables/feedback';

const route = useRoute();
const auth = useAuth(), favs = useFavorites(), { show: toast } = useToast();
if (auth.isLoggedIn) favs.load();
async function followTeam(t: any) {
  try { const on = await favs.toggle('team', { _id: t._id, name: t.name, logo: t.logo }); toast(on ? `Following ${t.name}. We'll alert you when picks are published.` : `Stopped following ${t.name}.`, 'success', 'Following'); }
  catch (e: any) { toast(e?.message || 'Could not update.', 'error', 'Following'); }
}
const match = ref<any>(null);
const odds = ref<any[]>([]);
const predictions = ref<any[]>([]);
const selectedPrediction = ref<any>(null);
const research = ref<any>({});
const loading = ref(true);
const activeTab = ref('overview');
let tabChosen = false, loadedId = '';
let refreshTimer:any=null;
const baseTabs = [{id:'overview',label:'Picks & odds'},{id:'chat',label:'Chat'},{id:'stats',label:'Stats'},{id:'h2h',label:'H2H'},{id:'table',label:'Standings'}];
const tabs = computed(() => match.value?.status === 'finished' ? [{id:'highlights',label:'Highlights'},{id:'tracker',label:'Recap'},...baseTabs] : [{id:'tracker',label:'Tracker'},...baseTabs]);
const live = ref<any>(null);
function onTracker(t:any){ live.value=t; }
const liveHome = computed(() => live.value?.source==='espn' ? live.value.home.score : (match.value?.homeScore ?? 0));
const liveAway = computed(() => live.value?.source==='espn' ? live.value.away.score : (match.value?.awayScore ?? 0));
const liveClock = computed(() => live.value?.status?.halftime ? 'HT' : (live.value?.status?.clock || ''));
const scorers = computed(() => { const out:any={home:[],away:[]}; for(const e of (live.value?.events||[])){ if(!['goal','penalty','own-goal'].includes(e.type)||!e.team) continue; out[e.team].push({id:e.id,name:(e.player||'Goal')+(e.type==='own-goal'?' (OG)':e.type==='penalty'?' (P)':''),min:/['+]/.test(e.clock)?e.clock:`${e.clock}'`}); } return out; });

const home = computed(() => match.value?.homeTeamId || {});
const away = computed(() => match.value?.awayTeamId || {});
const leagueName = computed(() => match.value?.leagueId?.name || 'Football');
const statusLabel = computed(() => match.value?.status === 'live' ? 'LIVE' : String(match.value?.status || 'scheduled').toUpperCase());
const scoreLabel = computed(() => match.value?.status === 'live' || match.value?.status === 'finished' ? `${match.value?.homeScore ?? 0} - ${match.value?.awayScore ?? 0}` : 'VS');
const xg = computed(() => {
  const rows = Array.isArray(research.value.xg) ? research.value.xg : [];
  const out:any = {home:null,away:null};
  rows.forEach((x:any) => { const value = x.data?.value ?? x.value; if (String(x.location).toLowerCase() === 'home') out.home = value != null ? formatOdds(value) : null; if (String(x.location).toLowerCase() === 'away') out.away = value != null ? formatOdds(value) : null; });
  return out;
});
const xgWidth = computed(() => { const a=Number(xg.value.home||0), b=Number(xg.value.away||0), total=a+b; return total ? Math.max(8,Math.min(92,a/total*100)) : 50; });
const topMarkets = computed(() => { const groups:any[]=[]; const map=new Map<string,any>(); odds.value.forEach(o=>{const name=o.marketName||'Market';if(!map.has(name)){const g={name,items:[]};map.set(name,g);groups.push(g);}map.get(name).items.push(o);});return groups.slice(0,4); });
const statRows = computed(() => {
  const rows = Array.isArray(research.value.statistics) ? research.value.statistics : [];
  const map=new Map<string,any>();
  rows.forEach((r:any)=>{const name=r.type?.name || r.type?.developer_name || 'Statistic'; const value=r.data?.value ?? r.value ?? r.amount ?? '—'; const side=String(r.location||'').toLowerCase(); if(!map.has(name))map.set(name,{name,home:'—',away:'—'}); if(side==='home')map.get(name).home=formatStat(value); if(side==='away')map.get(name).away=formatStat(value);});
  return Array.from(map.values()).slice(0,24);
});
const isPlayed = computed(() => ['live','finished'].includes(match.value?.status));
const statusText = computed(() => ({live:'Live',finished:'Full time',postponed:'Postponed',cancelled:'Cancelled'} as any)[match.value?.status] || 'Kick-off');
const kickoffDay = computed(() => { const d=new Date(match.value?.kickoff); return Number.isNaN(d.getTime())?'':d.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'}); });
const oneXTwo = computed(() => { const f=(l:string[])=>odds.value.find((o:any)=>l.includes(String(o.label).toLowerCase())&&/full ?time result|match winner|1x2|result/i.test(o.marketName||'Fulltime Result')); const h=f(['1','home']),d=f(['x','draw']),a=f(['2','away']); return h||d||a?[{k:'1',l:home.value.shortName||home.value.name,o:h},{k:'X',l:'Draw',o:d},{k:'2',l:away.value.shortName||away.value.name,o:a}]:[]; });
const implied = computed(() => { const v=oneXTwo.value.map(x=>x.o?1/Number(x.o.value):0); const t=v.reduce((a,b)=>a+b,0); return t?v.map(x=>Math.round(x/t*100)):[]; });
function statPct(s:any){const a=parseFloat(String(s.home)),b=parseFloat(String(s.away));if(!(a>=0)||!(b>=0)||a+b===0)return 50;return Math.round(a/(a+b)*100);}
const emptyPickTitle = computed(() => match.value?.status==='scheduled' ? 'Pick not published yet' : 'No pick for this match');
const emptyPickText = computed(() => match.value?.status==='scheduled' ? 'Our model publishes picks for the next 7 days. Check back closer to kick-off.' : 'We did not publish a pick for this fixture.');
function formatStat(v:any){if(v==null)return '—';if(typeof v==='object')return v.value ?? v.count ?? '—';return String(v);}
function time(v:any){return formatTime(v)}
function price(v:any){return formatOdds(v)}
function movement(v:any){return v==null?'—':`${Number(v)>0?'+':''}${Number(v).toFixed(1)}%`}
function movementClass(v:any){return v==null?'muted':Number(v)<0?'move-down':'move-up'}
function oddKey(o:any){return `${o.bookmakerId||0}-${o.marketId||0}-${o.label}`}
function predictionPath(id:string){return `/predictions/${id}`}
function standingName(id:any){return id===home.value.externalId?home.value.name:id===away.value.externalId?away.value.name:'Team'}
async function load(){
  loading.value=true;
  try{
    const id=String(route.params.id);
    if(loadedId!==id){ tabChosen=false; loadedId=id; live.value=null; }
    const selectedId=String(route.query.prediction || '');
    const requests:any[]=[api.get(`/matches/${id}`),api.get(`/matches/${id}/odds`),api.get(`/matches/${id}/prediction`),api.get(`/matches/${id}/research`)];
    if(selectedId) requests.push(api.get(`/predictions/${selectedId}`).catch(()=>({data:null})));
    selectedPrediction.value=null;
    const results=await Promise.all(requests);
    match.value=results[0].data; odds.value=results[1].data||[]; predictions.value=results[2].data||[]; research.value=results[3].data||{};
    selectedPrediction.value=results[4]?.data || predictions.value.find((p:any)=>String(p._id)===selectedId) || null;
    if(!tabChosen) activeTab.value = match.value?.status === 'finished' ? 'highlights' : match.value?.status === 'live' ? 'tracker' : 'overview';
    // Highlights is the default view after full time, so fetch the final events once for the hero and the goals list.
    if(match.value?.status === 'finished' && !live.value) api.get(`/matches/${id}/tracker`).then((r:any)=>{ if(r?.data) onTracker(r.data); }).catch(()=>{});
  } catch(e){ match.value=null; } finally { loading.value=false; }
}
watch(() => route.fullPath, () => { load(); });
onMounted(async () => { await load(); refreshTimer = window.setInterval(async () => { if (match.value?.status === 'live') { try { const id=String(route.params.id); const [m,o]=await Promise.all([api.get(`/matches/${id}`),api.get(`/matches/${id}/odds?mode=inplay`)]); match.value=m.data; if ((o.data||[]).length) odds.value=o.data; } catch {} } }, 15000); });
onUnmounted(() => { if (refreshTimer) window.clearInterval(refreshTimer); });
</script>
<style scoped>
.md-board { background: #0e1a30; color: #fff; padding: 18px 0 26px; position: relative; overflow: hidden; }
.md-board::before { content: ''; position: absolute; inset: 0; background: radial-gradient(60% 120% at 50% 0%, color-mix(in srgb, var(--pitch) 30%, transparent), transparent 70%); pointer-events: none; }
.md-board .wrap { position: relative; }
.md-back { display: inline-flex; align-items: center; gap: 4px; color: rgba(255,255,255,.7); text-decoration: none; font-size: 13.5px; }
.md-back:hover { color: #fff; }
.md-meta { max-width: none; display: flex; justify-content: center; align-items: center; gap: 10px; margin: 6px 0 18px; font-size: 13.5px; color: rgba(255,255,255,.7); flex-wrap: wrap; }
.md-meta img { width: 20px; height: 20px; object-fit: contain; }
.md-meta b { color: #fff; font-weight: 600; }
.md-teams { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 20px; max-width: 820px; margin: 0 auto; }
.md-team { display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; min-width: 0; }
.md-team strong { font: 800 clamp(18px, 2.6vw, 28px)/1.05 var(--font-display); text-transform: uppercase; letter-spacing: .01em; }
.md-team :deep(.team-logo) { width: 72px; height: 72px; background: rgba(255,255,255,.95); border-radius: 50%; padding: 8px; }
.md-follow { border: 1px solid rgba(255,255,255,.3); background: none; color: #fff; border-radius: 99px; padding: 4px 12px; font: 600 12.5px var(--font-body); cursor: pointer; }
.md-follow:hover { border-color: #fff; }
.md-follow.on { background: var(--gold); border-color: var(--gold); color: #0e1a30; }
.md-center { display: flex; flex-direction: column; align-items: center; gap: 6px; min-width: 150px; }
.md-status { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: rgba(255,255,255,.1); }
.md-center.live .md-status { background: var(--signal); }
.md-nums { display: flex; align-items: center; gap: 14px; font: 900 clamp(48px, 8vw, 84px)/.9 var(--font-display); font-variant-numeric: tabular-nums; }
.md-nums i { font-style: normal; opacity: .4; font-weight: 400; }
.md-clock { font-size: clamp(40px, 6vw, 60px); }
.md-center small { color: rgba(255,255,255,.6); font-size: 12.5px; text-align: center; }
.md-prices { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; max-width: 520px; margin: 22px auto 0; }
.md-price { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 10px 8px; border-radius: 12px; background: rgba(255,255,255,.07); border: 1px solid rgba(255,255,255,.1); min-width: 0; }
.md-price span { font-size: 12px; color: rgba(255,255,255,.6); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.md-price em { font-style: normal; }
.md-price b { font: 800 24px/1.1 var(--font-display); }
.md-price small { font-size: 11.5px; color: rgba(255,255,255,.55); }

.md-loading { display: grid; gap: 14px; padding-top: 20px; }
.md-layout { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 20px; padding-top: 20px; padding-bottom: 40px; align-items: start; }
.md-main { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
.md-tabs { display: flex; gap: 4px; overflow-x: auto; scrollbar-width: none; border-bottom: 1px solid var(--line); position: sticky; top: var(--header-h, 64px); background: var(--paper); z-index: 5; }
.md-tabs button { flex: none; background: none; border: 0; padding: 12px 14px; font: 600 14px var(--font-body); color: var(--muted); border-bottom: 2px solid transparent; margin-bottom: -1px; cursor: pointer; border-radius: 0; }
.md-tabs button.active { color: var(--ink); border-bottom-color: var(--signal); }
.md-panel { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-panel); padding: 18px; min-width: 0; }
.md-panel h3 { font: 800 19px/1.1 var(--font-display); margin: 0 0 12px; text-transform: uppercase; }
.md-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 12px; }
.md-head h2 { font: 800 22px/1.1 var(--font-display); margin: 0; text-transform: uppercase; }
.md-sub { font-size: 12.5px; color: var(--muted); }
.md-link { font-size: 13.5px; font-weight: 600; color: var(--signal-ink); text-decoration: none; }
.md-feature { border-color: var(--ink); }
.md-pick-big { display: flex; justify-content: space-between; align-items: end; gap: 16px; padding: 14px 16px; background: var(--surface-2); border-radius: 12px; }
.md-pick-big small { display: block; font-size: 12px; color: var(--muted); }
.md-pick-big b { font: 800 26px/1.1 var(--font-display); }
.md-pick-odds { text-align: right; }
.md-analysis { margin: 12px 0; line-height: 1.6; }
.md-tip { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 12px 0; border-top: 1px solid var(--line-soft); color: var(--ink); text-decoration: none; }
.md-tip:first-of-type { border-top: 0; }
.md-tip:hover .md-tip-main b { text-decoration: underline; }
.md-tip-tags { display: flex; gap: 5px; min-width: 64px; }
.md-tip-main { display: flex; flex-direction: column; min-width: 0; }
.md-tip-main b { font-weight: 600; }
.md-tip-main small { font-size: 12.5px; color: var(--muted); }
.md-tip.is-locked .md-tip-main b { color: var(--gold); }
.md-tip-odds { font: 800 22px var(--font-display); }
.md-empty { display: flex; flex-direction: column; gap: 4px; padding: 18px; border-radius: 12px; background: var(--surface-2); color: var(--muted); font-size: 14px; }
.md-empty b { color: var(--ink); font-size: 15px; }
.md-two { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.md-form { display: grid; gap: 12px; }
.md-xg { display: grid; grid-template-columns: auto 1fr auto; gap: 12px; align-items: center; }
.md-xg b { font: 800 26px var(--font-display); }
.md-bar, .md-stat-bar { height: 8px; border-radius: 99px; background: color-mix(in srgb, var(--signal) 30%, var(--surface-2)); overflow: hidden; }
.md-bar i, .md-stat-bar i { display: block; height: 100%; background: var(--ink); border-radius: 99px; }
.md-note { font-size: 12.5px; color: var(--muted); margin: 10px 0 0; }
.md-markets { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 10px; }
.md-market { padding: 12px; border-radius: 12px; background: var(--surface-2); }
.md-market > b { display: block; font-size: 13px; margin-bottom: 6px; }
.md-market-line { display: grid; grid-template-columns: 1fr auto 52px; gap: 8px; font-size: 13.5px; padding: 3px 0; }
.md-market-line em { font-style: normal; font-size: 12px; text-align: right; }
.move-down { color: var(--pitch); } .move-up { color: var(--loss); }
.md-stats { display: grid; gap: 12px; }
.md-stat-teams { display: flex; justify-content: space-between; font-size: 13px; color: var(--muted); }
.md-stat-row { display: grid; grid-template-columns: 60px 1fr 60px; align-items: center; font-size: 13.5px; margin-bottom: 5px; }
.md-stat-row span { text-align: center; color: var(--muted); }
.md-stat-row b:last-child { text-align: right; }
.md-stat-row b { font: 800 18px var(--font-display); }
.md-h2h { display: grid; grid-template-columns: 110px minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 11px 0; border-top: 1px solid var(--line-soft); font-size: 14px; }
.md-h2h:first-child { border-top: 0; }
.md-h2h-date { color: var(--muted); font-size: 12.5px; }
.md-h2h strong { font: 800 18px var(--font-display); }
.md-events { list-style: none; margin: 0; padding: 0; position: relative; }
.md-events::before { content: ''; position: absolute; left: 51px; top: 6px; bottom: 6px; width: 2px; background: var(--line); }
.md-events li { display: grid; grid-template-columns: 40px 24px 1fr; gap: 0 4px; align-items: center; padding: 8px 0; }
.md-min { font: 800 16px var(--font-display); text-align: right; padding-right: 6px; }
.md-dot { width: 12px; height: 12px; border-radius: 50%; background: var(--surface); border: 2px solid var(--muted); justify-self: center; position: relative; }
.goal-event .md-dot { background: var(--pitch); border-color: var(--pitch); }
.yellow-card .md-dot { background: #e9b824; border-color: #e9b824; border-radius: 2px; }
.red-card .md-dot { background: var(--loss); border-color: var(--loss); border-radius: 2px; }
.md-ev { display: flex; flex-direction: column; padding-left: 8px; }
.md-ev b { font-weight: 600; text-transform: capitalize; font-size: 14px; }
.md-ev small { color: var(--muted); font-size: 12.5px; }
.md-table { font-size: 14px; }
.md-trow { display: grid; grid-template-columns: 36px 1fr 50px; gap: 10px; padding: 9px 8px; border-top: 1px solid var(--line-soft); align-items: center; }
.md-thead { color: var(--muted); font-size: 12px; border-top: 0; }
.md-trow strong { text-align: right; font-weight: 700; }
.md-thead span:last-child { text-align: right; }
.md-trow.mine { background: color-mix(in srgb, var(--signal) 10%, transparent); border-radius: 8px; }
.md-side { display: flex; flex-direction: column; gap: 14px; position: sticky; top: calc(var(--header-h, 64px) + 16px); }
.md-info { margin: 0; display: grid; gap: 10px; }
.md-info div { display: flex; justify-content: space-between; gap: 12px; font-size: 13.5px; }
.md-info dt { color: var(--muted); }
.md-info dd { margin: 0; font-weight: 600; text-align: right; }
.md-cta { background: #0e1a30; color: #fff; border-color: #0e1a30; }
.md-cta p { color: rgba(255,255,255,.75); font-size: 14px; margin: 0 0 14px; }
.md-cta .btn { background: var(--signal); color: #fff; }

@media (max-width: 980px) {
  .md-layout { grid-template-columns: 1fr; }
  .md-side { position: static; }
}
@media (max-width: 640px) {
  .md-teams { gap: 8px; }
  .md-team :deep(.team-logo) { width: 52px; height: 52px; padding: 6px; }
  .md-center { min-width: 100px; }
  .md-two { grid-template-columns: 1fr; }
  .md-h2h { grid-template-columns: 1fr auto; }
  .md-h2h-date { grid-column: 1 / -1; }
  .md-panel { padding: 14px; }
}
.md-scorers { list-style: none; margin: 2px 0 0; padding: 0; display: grid; gap: 2px; font-size: 12.5px; color: rgba(255,255,255,.75); font-weight: 400; }
.md-scorers em { font-style: normal; color: rgba(255,255,255,.5); }
.md-mini { width: 120px; height: 4px; border-radius: 99px; background: rgba(255,255,255,.18); overflow: hidden; margin-top: 4px; }
.md-mini i { display: block; height: 100%; background: var(--signal); transition: width .6s ease; }
.md-recap-link { background: none; border: 0; color: var(--signal); font: 700 14px var(--font-body); cursor: pointer; padding: 4px 0; justify-self: start; }
</style>
