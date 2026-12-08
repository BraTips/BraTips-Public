<template>
  <div class="pro-page">
    <div class="wrap">
      <header class="bt-page-head bd-head">
        <div>
          <h1>Bet of the Day</h1>
          <p>Our strongest football picks for today, chosen by the BraTipsters AI from every priced market.</p>
        </div>
        <div v-if="record.rate !== null" class="bd-record" aria-label="Recent Bet of the Day record">
          <b class="num">{{ record.w }}–{{ record.l }}</b><span>last {{ record.w + record.l }} settled<br />{{ record.rate }}% won</span>
        </div>
      </header>

      <StreakCard />
      <BookingCodes />
      <div v-if="!loaded" class="bd-tickets"><span class="bt-skel" style="height:420px;border-radius:22px"></span><span class="bt-skel" style="height:420px;border-radius:22px"></span></div>

      <section v-else-if="items.length" class="bd-tickets" :class="{ single: items.length === 1 }">
        <article v-for="(p, n) in items" :key="p._id" class="bd-ticket" :class="[p.status, { lead: n === 0 }]">
          <header class="bd-top">
            <span class="bd-league"><img v-if="p.matchId?.leagueId?.logo" :src="p.matchId.leagueId.logo" alt="" />{{ p.matchId?.leagueId?.name || 'Football' }}</span>
            <span v-if="p.status === 'won'" class="bt-chip won">Won</span>
            <span v-else-if="p.status === 'lost'" class="bt-chip lost">Lost</span>
            <span v-else-if="p.status === 'void'" class="bt-chip">Void</span>
            <span v-else class="bd-when">{{ kickoffText(p.matchId?.kickoff) }}</span>
          </header>

          <RouterLink :to="betPath(p)" class="bd-fixture">
            <span class="bd-side"><TeamLogo :src="p.matchId?.homeTeamId?.logo" :name="p.matchId?.homeTeamId?.name" size="lg" /><b>{{ p.matchId?.homeTeamId?.name || 'Home' }}</b></span>
            <span class="bd-vs">
              <b v-if="p.matchId?.status === 'finished' || p.matchId?.status === 'live'" class="num">{{ p.matchId?.homeScore }}–{{ p.matchId?.awayScore }}</b>
              <i v-else>vs</i>
            </span>
            <span class="bd-side"><TeamLogo :src="p.matchId?.awayTeamId?.logo" :name="p.matchId?.awayTeamId?.name" size="lg" /><b>{{ p.matchId?.awayTeamId?.name || 'Away' }}</b></span>
          </RouterLink>

          <div class="bd-slip">
            <div class="bd-pick"><small>Our pick</small><strong>{{ p.prediction }}</strong></div>
            <div class="bd-odds"><small>Odds</small><strong class="num">{{ p.odds ? formatOdds(p.odds) : '–' }}</strong></div>
          </div>

          <div class="bd-meter">
            <div class="bd-meter-row"><span>Confidence</span><b class="num">{{ p.confidence ? Math.round(p.confidence) + '%' : '–' }}</b></div>
            <div class="bd-bar"><i :style="{ width: Math.min(100, Number(p.confidence) || 0) + '%' }"></i></div>
            <span class="bd-risk" :class="String(p.risk || '').toLowerCase()">{{ riskLabel(p.risk) }}</span>
          </div>

          <div class="bd-why">
            <h3>Why we like it</h3>
            <p :class="{ clamp: !open[p._id] }">{{ whyText(p) }}</p>
            <button v-if="whyText(p).length > 220" type="button" class="bd-more" @click="open[p._id] = !open[p._id]">{{ open[p._id] ? 'Show less' : 'Read more' }}</button>
          </div>

          <div class="bd-actions">
            <RouterLink :to="betPath(p)" class="btn">Open match</RouterLink>
            <button class="ghost" type="button" @click="shareBet(p)">Share link</button>
            <ShareImageButton :card="{ home: p.matchId?.homeTeamId?.name || 'Home', away: p.matchId?.awayTeamId?.name || 'Away', league: p.matchId?.leagueId?.name, kickoff: p.matchId?.kickoff, prediction: p.prediction, odds: p.odds, status: p.status, ai: true }" :link="betPath(p)" />
          </div>
        </article>
      </section>

      <div v-else class="bt-list bt-empty"><b>Today's Bet of the Day isn't out yet</b>It is published each morning once the day's prices are in. <RouterLink to="/predictions">See today's picks</RouterLink></div>

      <section class="bd-past">
        <header class="bd-past-head">
          <h2>Past results</h2>
          <RouterLink to="/history" class="bd-link">Full history</RouterLink>
        </header>
        <div v-if="recent.length" class="bt-list">
          <RouterLink v-for="p in recent" :key="p._id" :to="betPath(p)" class="bd-row">
            <span :class="['bd-res', p.status]">{{ p.status === 'won' ? 'W' : p.status === 'lost' ? 'L' : 'V' }}</span>
            <span class="bd-row-match">
              <b>{{ p.matchId?.homeTeamId?.name || 'Home' }} <em class="num">{{ p.matchId?.status === 'finished' ? `${p.matchId?.homeScore}–${p.matchId?.awayScore}` : 'vs' }}</em> {{ p.matchId?.awayTeamId?.name || 'Away' }}</b>
              <small>{{ p.prediction }}<template v-if="p.date"> · {{ p.date }}</template></small>
            </span>
            <strong class="num">{{ formatOdds(p.odds) }}</strong>
          </RouterLink>
        </div>
        <div v-else class="bt-list bt-empty"><b>No settled results yet</b>Results appear here automatically after each match.</div>
      </section>

      <p class="bd-note">Picks are information, not a guarantee. Bet only what you can afford to lose. 18+.</p>
    </div>
    <ChannelsStrip />
</div>
</template>

<script setup lang="ts">
import ChannelsStrip from '../components/ChannelsStrip.vue';
import ShareImageButton from '../components/ShareImageButton.vue';
import StreakCard from '../components/StreakCard.vue';
import BookingCodes from '../components/BookingCodes.vue';
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '../services/api'
import TeamLogo from '../components/TeamLogo.vue'
import EmptyState from '../components/EmptyState.vue'
import { formatOdds } from '../utils/formatters'
import { useToast } from '../composables/feedback'
import { shareOrCopy } from '../utils/share'

const items = ref<any[]>([])
const loaded = ref(false)
// The API already strips engine notes; this keeps older cached records clean too.
const whyText = (p: any) => String(p.analysis || '').replace(/\s*Market context:[\s\S]*$/i, '').trim() || 'Picked by our AI from today\'s priced markets.'
const open = ref<Record<string, boolean>>({})
const riskLabel = (r: any) => ({ low: 'Low risk', medium: 'Medium risk', high: 'High risk' } as any)[String(r || '').toLowerCase()] || 'Featured'
const kickoffText = (v: any) => { const d = new Date(v); return Number.isNaN(d.getTime()) ? '' : d.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) }
const record = computed(() => { const w = recent.value.filter((p) => p.status === 'won').length, l = recent.value.filter((p) => p.status === 'lost').length; return { w, l, rate: w + l ? Math.round(w / (w + l) * 100) : null } })
const recent = ref<any[]>([])
const { show: toast } = useToast()

const betPath = (p: any) => {
  if (!p.matchId?._id) return '/bet-of-the-day'
  return p._id ? `/matches/${p.matchId._id}?prediction=${p._id}` : `/matches/${p.matchId._id}`
}

function fixtureName(p: any) {
  return `${p.matchId?.homeTeamId?.name || 'Home'} vs ${p.matchId?.awayTeamId?.name || 'Away'}`
}

async function shareBet(p: any) {
  try {
    const selection = p.prediction || 'Bet of the Day'
    const odds = p.odds ? ` at odds ${formatOdds(p.odds)}` : ''
    const result = await shareOrCopy({
      title: `BraTipsters Bet of the Day: ${selection}`,
      text: `${fixtureName(p)}: ${selection}${odds}`,
      url: betPath(p),
    })
    if (result === 'copied') toast('Bet of the Day link copied to your clipboard.', 'success', 'Share bet')
  } catch {
    toast('This Bet of the Day link could not be shared.', 'error', 'Share bet')
  }
}

onMounted(async () => {
  try {
    const d = await api.get('/bet-of-day')
    items.value = (d.data || []).filter((x: any) => ['published', 'won', 'lost', 'void'].includes(x.status))
  } catch {
    toast('The featured selection could not be loaded.', 'error', 'Bet of the Day')
  } finally { loaded.value = true }

  try {
    const d = await api.get('/bet-of-day/recent?limit=8')
    recent.value = d.data || []
  } catch {
    toast('Recent featured results could not be loaded.', 'error', 'Bet of the Day')
  }
})
</script>
<style scoped>
.bd-head { align-items: end; }
.bd-record { display: flex; align-items: center; gap: 10px; padding: 10px 16px; border-radius: 14px; background: var(--surface); border: 1px solid var(--line); }
.bd-record b { font: 900 34px/1 var(--font-display); }
.bd-record span { font-size: 12.5px; color: var(--muted); line-height: 1.3; }

.bd-tickets { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 18px; margin-bottom: 34px; }
.bd-tickets.single { grid-template-columns: minmax(0, 720px); }
.bd-ticket { position: relative; display: flex; flex-direction: column; background: var(--surface); border: 1px solid var(--line); border-radius: 22px; overflow: hidden; }
.bd-ticket.lead { border-color: var(--ink); }
.bd-ticket.won { border-color: var(--pitch); }
.bd-ticket.lost { opacity: .85; }
.bd-top { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 14px 20px; background: #0e1a30; color: #fff; font-size: 13px; }
.bd-league { display: inline-flex; align-items: center; gap: 8px; font-weight: 600; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bd-league img { width: 18px; height: 18px; object-fit: contain; background: #fff; border-radius: 4px; padding: 1px; }
.bd-when { color: rgba(255,255,255,.7); white-space: nowrap; }
.bd-fixture { display: grid; grid-template-columns: 1fr auto 1fr; align-items: start; gap: 12px; padding: 22px 20px 18px; background: #0e1a30; color: #fff; text-decoration: none; }
.bd-side { display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; min-width: 0; }
.bd-side b { font: 800 19px/1.05 var(--font-display); text-transform: uppercase; }
.bd-side :deep(.team-logo) { width: 64px; height: 64px; background: #fff; border-radius: 50%; padding: 7px; }
.bd-vs { align-self: center; padding-bottom: 22px; }
.bd-vs i { font: 700 15px var(--font-display); color: rgba(255,255,255,.5); font-style: normal; text-transform: uppercase; }
.bd-vs b { font: 900 34px var(--font-display); }

/* The slip: a perforated tear line between the fixture and the pick. */
.bd-slip { position: relative; display: flex; justify-content: space-between; align-items: end; gap: 14px; padding: 22px 20px 16px; border-top: 2px dashed var(--line); }
.bd-slip::before, .bd-slip::after { content: ''; position: absolute; top: -12px; width: 22px; height: 22px; border-radius: 50%; background: var(--paper); }
.bd-slip::before { left: -12px; } .bd-slip::after { right: -12px; }
.bd-slip small, .bd-meter-row span { font-size: 12.5px; color: var(--muted); }
.bd-pick { min-width: 0; }
.bd-pick strong { display: block; font: 800 clamp(26px, 3.4vw, 34px)/1.02 var(--font-display); text-transform: uppercase; }
.bd-odds { text-align: right; }
.bd-odds strong { display: block; font: 900 clamp(40px, 5vw, 54px)/.9 var(--font-display); color: var(--signal); }
.won .bd-odds strong { color: var(--pitch); }
.bd-meter { padding: 0 20px 16px; display: grid; grid-template-columns: 1fr auto; gap: 6px 12px; align-items: center; }
.bd-meter-row { grid-column: 1 / -1; display: flex; justify-content: space-between; }
.bd-meter-row b { font: 800 16px var(--font-display); }
.bd-bar { height: 8px; border-radius: 99px; background: var(--surface-2); overflow: hidden; }
.bd-bar i { display: block; height: 100%; border-radius: 99px; background: linear-gradient(90deg, var(--pitch), color-mix(in srgb, var(--pitch) 70%, #fff)); }
.bd-risk { font-size: 12px; font-weight: 600; padding: 3px 9px; border-radius: 99px; background: var(--surface-2); color: var(--muted); }
.bd-risk.low { color: var(--pitch); } .bd-risk.high { color: var(--loss); } .bd-risk.medium { color: var(--gold); }
.bd-why { padding: 14px 20px 4px; border-top: 1px solid var(--line-soft); flex: 1; }
.bd-why h3 { font: 800 16px var(--font-display); text-transform: uppercase; margin: 0 0 6px; }
.bd-why p { margin: 0; line-height: 1.6; font-size: 14.5px; color: color-mix(in srgb, var(--ink) 85%, transparent); }
.bd-why p.clamp { display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
.bd-more { background: none; border: 0; padding: 6px 0; color: var(--signal-ink); font-weight: 600; font-size: 13.5px; cursor: pointer; }
.bd-actions { display: flex; gap: 8px; flex-wrap: wrap; padding: 14px 20px 20px; }
.bd-actions .btn { flex: 1; text-align: center; }

.bd-past { margin-bottom: 18px; }
.bd-past-head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 10px; }
.bd-past-head h2 { font: 800 26px var(--font-display); text-transform: uppercase; margin: 0; }
.bd-link { font-weight: 600; font-size: 14px; color: var(--signal-ink); text-decoration: none; }
.bd-row { display: grid; grid-template-columns: 34px minmax(0, 1fr) auto; gap: 14px; align-items: center; padding: 12px 18px; border-top: 1px solid var(--line-soft); color: var(--ink); text-decoration: none; }
.bd-row:first-child { border-top: 0; }
.bd-row:hover { background: var(--surface-2); }
.bd-res { width: 30px; height: 30px; border-radius: 8px; display: grid; place-items: center; font: 800 15px var(--font-display); background: var(--surface-2); color: var(--muted); }
.bd-res.won { background: color-mix(in srgb, var(--pitch) 16%, transparent); color: var(--pitch); }
.bd-res.lost { background: color-mix(in srgb, var(--loss) 14%, transparent); color: var(--loss); }
.bd-row-match { display: flex; flex-direction: column; min-width: 0; }
.bd-row-match b { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bd-row-match em { font-style: normal; font-weight: 800; margin: 0 4px; }
.bd-row-match small { color: var(--muted); font-size: 12.5px; }
.bd-row strong { font: 800 20px var(--font-display); }
.bd-note { max-width: none; font-size: 12.5px; color: var(--muted); text-align: center; }

@media (max-width: 640px) {
  .bd-tickets { grid-template-columns: 1fr; }
  .bd-head { flex-direction: column; align-items: start; }
  .bd-side :deep(.team-logo) { width: 52px; height: 52px; }
  .bd-side b { font-size: 16px; }
  .bd-row { padding: 12px 14px; }
}
</style>
