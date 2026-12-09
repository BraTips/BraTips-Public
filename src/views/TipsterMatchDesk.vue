<template>
  <div class="md-desk">
    <header class="md-desk-head">
      <div>
        <span class="eyebrow">Match desk</span>
        <h1>Analyse, then publish</h1>
        <p>Pick an upcoming match, study form, head to head, the table and the odds, then submit your selection for review. All on one screen.</p>
      </div>
      <span class="md-desk-badge">REVIEW REQUIRED</span>
    </header>

    <nav class="md-sports" aria-label="Sport">
      <button v-for="sp in SPORTS" :key="sp.k" type="button" :class="{ on: sport === sp.k }" @click="setSport(sp.k)">{{ sp.l }}</button>
    </nav>

    <div class="md-desk-grid" :class="{ picked: match && !showList }">
      <!-- Match browser -->
      <aside class="md-list-col" aria-label="Upcoming matches">
        <div class="md-days" role="tablist" aria-label="Day">
          <button v-for="d in days" :key="d.key" type="button" role="tab" :aria-selected="day === d.key" :class="{ on: day === d.key }" @click="day = d.key">{{ d.label }}<i>{{ d.count }}</i></button>
        </div>
        <div class="md-filters">
          <label class="md-search"><span class="sr-only">Search</span>
            <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8" /><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" /></svg>
            <input v-model="search" type="search" placeholder="Team or league" />
          </label>
          <select v-model="league" aria-label="League"><option value="">All leagues</option><option v-for="l in leagues" :key="l" :value="l">{{ l }}</option></select>
        </div>

        <div class="md-matches" aria-live="polite">
          <template v-if="loading"><div v-for="i in 7" :key="i" class="md-m skel"><span class="bt-skel" style="width:46px"></span><span class="bt-skel" style="width:70%"></span></div></template>
          <div v-else-if="!visible.length" class="md-none"><b>No upcoming matches</b>Try another day or clear the filters.</div>
          <template v-else>
            <template v-for="g in grouped" :key="g.league">
              <div class="md-league">{{ g.league }}</div>
              <button v-for="m in g.items" :key="m._id" type="button" class="md-m" :class="{ on: selectedId === String(m._id) }" @click="select(m)">
                <time>{{ hhmm(m.kickoff) }}</time>
                <span class="md-m-teams">
                  <span><TeamLogo :src="side(m, 'home').logo" :name="side(m, 'home').name" size="xs" />{{ side(m, 'home').name }}</span>
                  <span><TeamLogo :src="side(m, 'away').logo" :name="side(m, 'away').name" size="xs" />{{ side(m, 'away').name }}</span>
                </span>
                <i class="md-m-arrow" aria-hidden="true">›</i>
              </button>
            </template>
          </template>
        </div>
      </aside>

      <!-- Analysis + composer -->
      <section class="md-work">
        <div v-if="!match" class="md-empty-state">
          <div class="md-empty-ico"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9" /><path d="m12 7 3.5 2.5-1.3 4.1H9.8L8.5 9.5z" /></svg></div>
          <h2>Choose a match to start</h2>
          <p>Select any upcoming fixture on the left. Its form, head to head, table and odds will open here, ready for your analysis.</p>
        </div>

        <template v-else>
          <div class="md-hero">
            <div class="md-hero-top"><button type="button" class="md-back" @click="showList = true">‹ All matches</button><span>{{ leagueOf(match) }}</span><span class="md-count">{{ countdown }}</span></div>
            <div class="md-hero-teams">
              <div class="md-t"><TeamLogo :src="side(match, 'home').logo" :name="side(match, 'home').name" size="lg" /><b>{{ side(match, 'home').name }}</b><small v-if="!isSport && posOf(side(match, 'home'))">#{{ posOf(side(match, 'home'))?.position }} · {{ posOf(side(match, 'home'))?.points }} pts</small><small v-else-if="isSport && elo('home')">Elo {{ elo('home') }}</small></div>
              <div class="md-vs"><b>{{ hhmm(match.kickoff) }}</b><small>{{ dayLabel(match.kickoff) }}</small></div>
              <div class="md-t"><TeamLogo :src="side(match, 'away').logo" :name="side(match, 'away').name" size="lg" /><b>{{ side(match, 'away').name }}</b><small v-if="!isSport && posOf(side(match, 'away'))">#{{ posOf(side(match, 'away'))?.position }} · {{ posOf(side(match, 'away'))?.points }} pts</small><small v-else-if="isSport && elo('away')">Elo {{ elo('away') }}</small></div>
            </div>
          </div>

          <div class="md-card">
            <div class="md-tabs" role="tablist">
              <button v-for="t in tabs" :key="t.k" type="button" role="tab" :aria-selected="tab === t.k" :class="{ on: tab === t.k }" @click="tab = t.k">{{ t.l }}</button>
            </div>
            <div v-if="researchLoading" class="md-pad"><span class="bt-skel" style="width:60%"></span><span class="bt-skel" style="width:90%;margin-top:10px"></span><span class="bt-skel" style="width:75%;margin-top:10px"></span></div>

            <div v-else-if="isSport && tab === 'analysis'" class="md-pad">
              <div v-if="ctx.homeWinProb != null" class="md-prob">
                <div class="md-prob-h"><b>{{ side(match, 'home').name }}</b><b>{{ side(match, 'away').name }}</b></div>
                <div class="md-prob-bar"><i :style="{ width: Math.round(ctx.homeWinProb * 100) + '%' }"></i></div>
                <div class="md-prob-h"><span>{{ Math.round(ctx.homeWinProb * 100) }}%</span><span>{{ 100 - Math.round(ctx.homeWinProb * 100) }}%</span></div>
                <p class="md-muted tip">BraTipsters model estimate from Elo ratings{{ ctx.surface && ctx.surface !== 'all' ? ' on ' + ctx.surface : '' }}. A reference for your own analysis, not a pick.</p>
              </div>
              <div v-if="ctx.projHome != null" class="md-proj"><div><span>{{ side(match, 'home').name }}</span><b>{{ ctx.projHome }}</b></div><div><span>Projected total</span><b>{{ ctx.projTotal }}</b></div><div><span>{{ side(match, 'away').name }}</span><b>{{ ctx.projAway }}</b></div></div>
              <div v-if="ctx.formHome?.length || ctx.formAway?.length" class="md-form2" style="margin-top:14px">
                <div v-for="f in [{ n: side(match, 'home').name, r: ctx.formHome }, { n: side(match, 'away').name, r: ctx.formAway }]" :key="f.n"><div class="md-form-h"><b>{{ f.n }}</b><span>last {{ (f.r || []).length }}</span></div><div class="md-dots"><span v-for="(r, i) in f.r || []" :key="i" :class="'r-' + String(r).toLowerCase()">{{ r }}</span></div></div>
              </div>
              <small v-if="ctx.homeWinProb == null && ctx.projHome == null" class="md-muted">No model data for this game yet. You can still build your pick from the lines tab.</small>
            </div>

            <div v-else-if="isSport && tab === 'lines'" class="md-pad">
              <p class="md-muted tip">Tap a line to load it into your pick below.</p>
              <div v-if="lineMarkets.length" class="md-odds">
                <div v-for="m in lineMarkets" :key="m.name" class="md-odds-m"><b>{{ m.name }}</b>
                  <div class="md-odds-row"><button v-for="o in m.options" :key="o.label" type="button" @click="useLine(o)"><span>{{ o.label }}</span><strong>{{ o.price ? o.price.toFixed(2) : '–' }}</strong></button></div>
                </div>
              </div>
              <small v-else class="md-muted">No bookmaker lines yet for this game. Build your pick manually below.</small>
            </div>

            <div v-else-if="tab === 'form'" class="md-pad">
              <div class="md-form2">
                <div v-for="side in formSides" :key="side.name">
                  <div class="md-form-h"><b>{{ side.name }}</b><span>{{ side.tally }}</span></div>
                  <div v-if="side.rows.length" class="md-dots"><span v-for="r in side.rows" :key="r.id" :class="'r-' + letter(r).toLowerCase()" :title="r.name + ' ' + (r.result || '')">{{ letter(r) }}</span></div>
                  <ul v-if="side.rows.length" class="md-recent"><li v-for="r in side.rows" :key="r.id"><span>{{ r.name }}</span><em>{{ r.result || '–' }}</em></li></ul>
                  <small v-else class="md-muted">No recent results found.</small>
                </div>
              </div>
            </div>

            <div v-else-if="tab === 'h2h'" class="md-pad">
              <ul v-if="research.h2h?.length" class="md-recent big"><li v-for="r in research.h2h" :key="r.id"><small>{{ formatDate(r.starting_at) }}</small><span>{{ r.name }}</span><em>{{ r.result_info || '–' }}</em></li></ul>
              <small v-else class="md-muted">No previous meetings found in the results we hold.</small>
            </div>

            <div v-else-if="tab === 'table'" class="md-pad">
              <div v-if="research.standings?.length" class="md-tbl">
                <div class="md-tr head"><span>#</span><span>Team</span><span>Pts</span></div>
                <div v-for="r in research.standings" :key="r.participantId" class="md-tr"><span>{{ r.position }}</span><b>{{ r.participant }}</b><span>{{ r.points }}</span></div>
              </div>
              <small v-else class="md-muted">Standings are not available for this competition.</small>
            </div>

            <div v-else class="md-pad">
              <p class="md-muted tip">Tap a price to put it in your selection below. Best available price across bookmakers.</p>
              <div v-if="oddsMarkets.length" class="md-odds">
                <div v-for="m in oddsMarkets" :key="m.name" class="md-odds-m">
                  <b>{{ m.name }}</b>
                  <div class="md-odds-row"><button v-for="o in m.options" :key="o.label" type="button" @click="useOdds(m.name, o)"><span>{{ o.label }}</span><strong>{{ o.value.toFixed(2) }}</strong></button></div>
                </div>
              </div>
              <small v-else class="md-muted">No odds published yet for this match. You can still type your own price below.</small>
            </div>
          </div>

          <form class="md-card md-compose" @submit.prevent="submit">
            <div class="md-compose-h"><div><span class="eyebrow">Your pick</span><h2>{{ side(match, 'home').name }} vs {{ side(match, 'away').name }}</h2></div></div>
            <div v-if="message" class="md-msg" :class="messageType" role="status">{{ message }}</div>
            <div v-if="isSport" class="md-sel">
              <div class="md-seg" role="tablist" aria-label="Market"><button v-for="t in marketTypes" :key="t.k" type="button" :class="{ on: sel.type === t.k }" @click="setType(t.k as 'ml' | 'spread' | 'total')">{{ t.l }}</button></div>
              <div v-if="sel.type !== 'total'" class="md-seg two"><button type="button" :class="{ on: sel.side === 'home' }" @click="sel.side = 'home'">{{ side(match, 'home').name }}</button><button type="button" :class="{ on: sel.side === 'away' }" @click="sel.side = 'away'">{{ side(match, 'away').name }}</button></div>
              <div v-else class="md-seg two"><button type="button" :class="{ on: sel.side === 'over' }" @click="sel.side = 'over'">Over</button><button type="button" :class="{ on: sel.side === 'under' }" @click="sel.side = 'under'">Under</button></div>
              <label v-if="sel.type !== 'ml'" class="md-f"><span>{{ sel.type === 'spread' ? 'Handicap (e.g. -4.5)' : 'Total line (e.g. 5.5)' }}</span><input v-model.number="sel.line" type="number" step="0.5" required /></label>
              <p class="md-preview">Your pick: <b>{{ preview }}</b></p>
            </div>
            <div class="md-fields" :class="{ sport: isSport }">
              <label v-if="!isSport" class="md-f wide"><span>Selection</span><input v-model="form.prediction" required maxlength="200" placeholder="e.g. Over 2.5 Goals, Arsenal to win" /></label>
              <label class="md-f"><span>Odds</span><input v-model.number="form.odds" type="number" step="0.01" min="1.01" required /></label>
              <label class="md-f"><span>Confidence</span>
                <select v-model.number="form.confidence"><option :value="90">90% — Very high</option><option :value="80">80% — High</option><option :value="70">70% — Good</option><option :value="60">60% — Moderate</option><option :value="50">50% — Balanced</option></select>
              </label>
            </div>
            <label class="md-f"><span>Analysis <em>{{ form.analysis.length }}/3000</em></span>
              <textarea v-model="form.analysis" required minlength="20" maxlength="3000" rows="5" placeholder="Why this pick? Form, injuries, home advantage, head to head, tactical matchup…"></textarea>
            </label>
            <div class="md-compose-foot">
              <small>Your prediction stays private until an admin approves it.</small>
              <button class="btn" type="submit" :disabled="submitting">{{ submitting ? 'Submitting…' : 'Submit for review →' }}</button>
            </div>
          </form>
        </template>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../services/api'
import { formatDate } from '../utils/formatters'
import TeamLogo from '../components/TeamLogo.vue'

const route = useRoute(), router = useRouter()
const matches = ref<any[]>([]), loading = ref(true)
const day = ref('all'), league = ref(''), search = ref('')
const selectedId = ref('')
const research = ref<any>({}), odds = ref<any[]>([]), researchLoading = ref(false)
const SPORTS = [{ k: 'football', l: 'Football' }, { k: 'nba', l: 'NBA' }, { k: 'nfl', l: 'NFL' }, { k: 'mlb', l: 'MLB' }, { k: 'nhl', l: 'NHL' }, { k: 'tennis', l: 'Tennis' }, { k: 'mma', l: 'UFC' }]
const sport = ref(SPORTS.some((x) => x.k === String(route.query.sport)) ? String(route.query.sport) : 'football')
const isSport = computed(() => sport.value !== 'football')
const isDuel = computed(() => sport.value === 'tennis' || sport.value === 'mma')
const tab = ref<string>('form')
const tabs = computed(() => isSport.value ? [{ k: 'analysis', l: 'Analysis' }, { k: 'lines', l: 'Lines' }] : [{ k: 'form', l: 'Form' }, { k: 'h2h', l: 'Head to head' }, { k: 'table', l: 'Table' }, { k: 'odds', l: 'Odds' }])
const sel = reactive<{ type: 'ml' | 'spread' | 'total'; side: 'home' | 'away' | 'over' | 'under'; line: number | null }>({ type: 'ml', side: 'home', line: null })
const marketTypes = computed(() => isDuel.value ? [{ k: 'ml', l: 'Match winner' }] : [{ k: 'ml', l: 'Moneyline' }, { k: 'spread', l: 'Spread' }, { k: 'total', l: 'Total' }])
function setType(t: 'ml' | 'spread' | 'total') { sel.type = t; sel.side = t === 'total' ? 'over' : 'home'; if (t === 'ml') sel.line = null }
const side = (m: any, w: 'home' | 'away') => (m?.home || m?.away) && !m?.homeTeamId ? { name: m[w]?.name || (w === 'home' ? 'Home' : 'Away'), logo: m[w]?.logo, externalId: m[w]?.externalId } : { name: m?.[w + 'TeamId']?.name || m?.[w + 'TeamId']?.shortName || (w === 'home' ? 'Home' : 'Away'), logo: m?.[w + 'TeamId']?.logo, externalId: m?.[w + 'TeamId']?.externalId, ...(m?.[w + 'TeamId'] || {}) }
const ctx = computed<any>(() => (match.value as any)?.context || {})
const elo = (w: 'home' | 'away') => { const v = ctx.value[w === 'home' ? 'eloHome' : 'eloAway']; return v ? Math.round(v) : '' }
const UNIT: Record<string, string> = { nba: 'Points', nfl: 'Points', mlb: 'Runs', nhl: 'Goals', tennis: 'Games', mma: 'Rounds' }
const preview = computed(() => {
  const m = match.value; if (!m) return ''
  const t = (w: 'home' | 'away') => side(m, w).name
  if (sel.type === 'ml') return isDuel.value ? `${t(sel.side as any)} to win` : `${t(sel.side as any)} Moneyline`
  if (sel.line == null || sel.line === ('' as any)) return '—'
  return sel.type === 'spread' ? `${t(sel.side as any)} ${Number(sel.line) > 0 ? '+' : ''}${sel.line}` : `${sel.side === 'over' ? 'Over' : 'Under'} ${sel.line} ${UNIT[sport.value] || ''}`.trim()
})
const lineMarkets = computed(() => {
  const l = (match.value as any)?.lines || {}, m = match.value; if (!m) return []
  const out: Array<{ name: string; options: any[] }> = []
  if (l.homeMoneyline || l.awayMoneyline) out.push({ name: isDuel.value ? 'Match winner' : 'Moneyline', options: [{ label: side(m, 'home').name, price: l.homeMoneyline, type: 'ml', side: 'home' }, { label: side(m, 'away').name, price: l.awayMoneyline, type: 'ml', side: 'away' }] })
  if (l.spreadHome != null) out.push({ name: 'Spread', options: [{ label: `${side(m, 'home').name} ${l.spreadHome > 0 ? '+' : ''}${l.spreadHome}`, price: l.spreadHomePrice, type: 'spread', side: 'home', line: l.spreadHome }, { label: `${side(m, 'away').name} ${-l.spreadHome > 0 ? '+' : ''}${-l.spreadHome}`, price: l.spreadAwayPrice, type: 'spread', side: 'away', line: -l.spreadHome }] })
  if (l.total) out.push({ name: 'Total', options: [{ label: `Over ${l.total}`, price: l.overPrice, type: 'total', side: 'over', line: l.total }, { label: `Under ${l.total}`, price: l.underPrice, type: 'total', side: 'under', line: l.total }] })
  return out
})
function useLine(o: any) { sel.type = o.type; sel.side = o.side; sel.line = o.line ?? null; if (o.price) form.odds = Number(Number(o.price).toFixed(2)) }
const submitting = ref(false), message = ref(''), messageType = ref<'ok' | 'err'>('ok')
const form = reactive({ prediction: '', odds: 1.5, confidence: 80, analysis: '' })
const now = ref(Date.now())
const showList = ref(false)

const leagueOf = (m: any) => (typeof m?.league === 'string' && m.league) || m?.leagueId?.name || (isSport.value ? sport.value.toUpperCase() : 'Football')
const dayKey = (iso: string) => new Date(iso).toDateString()
const hhmm = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '—' : d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false }) }
function dayLabel(iso: string) {
  const d = new Date(iso); const diff = Math.round((new Date(d.toDateString()).getTime() - new Date(new Date().toDateString()).getTime()) / 86400000)
  return diff === 0 ? 'Today' : diff === 1 ? 'Tomorrow' : d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
}

const days = computed(() => {
  const order: string[] = [], counts = new Map<string, number>(), labels = new Map<string, string>()
  for (const m of matches.value) { const k = dayKey(m.kickoff); if (!counts.has(k)) { order.push(k); labels.set(k, dayLabel(m.kickoff)) } counts.set(k, (counts.get(k) || 0) + 1) }
  return [{ key: 'all', label: 'All', count: matches.value.length }, ...order.slice(0, 6).map((k) => ({ key: k, label: labels.get(k) || k, count: counts.get(k) || 0 }))]
})
const leagues = computed(() => [...new Set(matches.value.map(leagueOf))].sort())
const visible = computed(() => {
  const q = search.value.trim().toLowerCase()
  return matches.value.filter((m) => (day.value === 'all' || dayKey(m.kickoff) === day.value) && (!league.value || leagueOf(m) === league.value)
    && (!q || [side(m, 'home').name, side(m, 'away').name, leagueOf(m)].filter(Boolean).join(' ').toLowerCase().includes(q)))
})
const grouped = computed(() => {
  const map = new Map<string, any[]>()
  for (const m of visible.value) { const k = leagueOf(m); (map.get(k) || map.set(k, []).get(k)!).push(m) }
  return [...map.entries()].map(([league, items]) => ({ league, items }))
})
const match = computed(() => matches.value.find((m) => String(m._id) === selectedId.value) || null)
const countdown = computed(() => {
  if (!match.value) return ''
  const ms = new Date(match.value.kickoff).getTime() - now.value
  if (ms <= 0) return 'Kicked off'
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000)
  return h >= 24 ? `in ${Math.floor(h / 24)}d ${h % 24}h` : h ? `in ${h}h ${m}m` : `in ${m}m`
})

function letter(r: any) { const t = String(r.result || '').toLowerCase(); if (t.includes('draw')) return 'D'; if (t.includes('won') || t.includes('win')) return 'W'; if (t.includes('lost') || t.includes('lose') || t.includes('loss')) return 'L'; return '·' }
const tally = (rows: any[]) => { const c = { W: 0, D: 0, L: 0 } as Record<string, number>; rows.forEach((r) => { const l = letter(r); if (l in c) c[l]++ }); return `${c.W}W ${c.D}D ${c.L}L` }
const formSides = computed(() => {
  const m = match.value; const h = research.value.recent?.home || [], a = research.value.recent?.away || []
  return [{ name: side(m, 'home').name, rows: h, tally: tally(h) }, { name: side(m, 'away').name, rows: a, tally: tally(a) }]
})
function posOf(team: any) {
  const rows: any[] = research.value.standings || []
  return rows.find((r) => String(r.participantId) === String(team?.externalId)) || rows.find((r) => r.participant === team?.name) || null
}

const PRIORITY = [/result|winner|1x2/i, /over.?under|goals/i, /both teams|btts/i, /double chance/i, /handicap/i, /correct/i]
const oddsMarkets = computed(() => {
  const by = new Map<string, Map<string, number>>()
  for (const o of odds.value) {
    const name = String(o.marketName || ''), label = String(o.label || ''), v = Number(o.value)
    if (!name || !label || !(v > 1)) continue
    const m = by.get(name) || by.set(name, new Map()).get(name)!
    m.set(label, Math.max(m.get(label) || 0, v))
  }
  const rank = (n: string) => { const i = PRIORITY.findIndex((r) => r.test(n)); return i < 0 ? 99 : i }
  return [...by.entries()].filter(([, l]) => l.size >= 2 && l.size <= 12).sort((a, b) => rank(a[0]) - rank(b[0])).slice(0, 8)
    .map(([name, l]) => ({ name, options: [...l.entries()].map(([label, value]) => ({ label, value })).slice(0, 8) }))
})
function useOdds(market: string, o: { label: string; value: number }) {
  form.prediction = /winner|result|1x2/i.test(market) ? (/^1$|home/i.test(o.label) ? `${side(match.value, 'home').name} to win` : /^2$|away/i.test(o.label) ? `${side(match.value, 'away').name} to win` : /^x$|draw/i.test(o.label) ? 'Draw' : o.label) : (/^(over|under)\s/i.test(o.label) && /goal/i.test(market) && !/goal/i.test(o.label) ? `${o.label} Goals` : /both teams|btts/i.test(market) ? `BTTS: ${o.label}` : o.label)
  form.odds = Number(o.value.toFixed(2))
}

async function select(m: any) {
  selectedId.value = String(m._id); tab.value = isSport.value ? 'analysis' : 'form'; message.value = ''; showList.value = false; sel.type = 'ml'; sel.side = 'home'; sel.line = null
  if (String(route.query.match || '') !== selectedId.value) router.replace({ query: { ...route.query, match: selectedId.value } })
  research.value = {}; odds.value = []
  if (isSport.value) { researchLoading.value = false; return }
  researchLoading.value = true
  const id = selectedId.value
  const [r, o] = await Promise.all([api.get(`/matches/${id}/research`).catch(() => ({ data: {} })), api.get(`/matches/${id}/odds`).catch(() => ({ data: [] }))])
  if (selectedId.value !== id) return
  research.value = r.data || {}; odds.value = o.data || []; researchLoading.value = false
}

async function load() {
  loading.value = true; matches.value = []; selectedId.value = ''; day.value = 'all'; league.value = ''
  try {
    const d = isSport.value ? await api.get(`/me/tipster/games?sport=${sport.value}&days=10`) : await api.get(`/matches?status=scheduled&limit=200&from=${encodeURIComponent(new Date().toISOString())}&to=${encodeURIComponent(new Date(Date.now() + 7 * 864e5).toISOString())}`)
    matches.value = (d.data || []).filter((x: any) => new Date(x.kickoff).getTime() > Date.now()).sort((a: any, b: any) => new Date(a.kickoff).getTime() - new Date(b.kickoff).getTime())
    const pre = String(route.query.match || '')
    const hit = matches.value.find((m) => String(m._id) === pre)
    if (hit) { day.value = 'all'; await select(hit) }
  } catch { matches.value = [] } finally { loading.value = false }
}

function setSport(k: string) { if (k === sport.value) return; sport.value = k; router.replace({ query: { sport: k === 'football' ? undefined : k } }); message.value = ''; void load() }

async function submit() {
  const m = match.value
  if (!m || new Date(m.kickoff).getTime() <= Date.now()) { message.value = 'This match has already kicked off. Please choose another.'; messageType.value = 'err'; await load(); return }
  submitting.value = true; message.value = ''
  try {
    if (isSport.value) {
      if (sel.type !== 'ml' && (sel.line == null || (sel.line as any) === '')) throw new Error('Add the line for your pick.')
      const r = await api.post('/me/tipster/game-predictions', { gameId: m._id, selection: { type: sel.type, side: sel.side, line: sel.type === 'ml' ? undefined : sel.line }, odds: form.odds, confidence: form.confidence, analysis: form.analysis })
      message.value = r.message || 'Prediction submitted for admin review.'; messageType.value = 'ok'
      Object.assign(form, { prediction: '', odds: 1.5, confidence: 80, analysis: '' }); return
    }
    const d = await api.post('/me/tipster/predictions', { matchId: m._id, prediction: form.prediction, odds: form.odds, confidence: form.confidence, analysis: form.analysis })
    message.value = d.message || 'Prediction submitted for admin review.'; messageType.value = 'ok'
    Object.assign(form, { prediction: '', odds: 1.5, confidence: 80, analysis: '' })
  } catch (e: any) { message.value = e?.message || 'Unable to submit prediction.'; messageType.value = 'err' }
  finally { submitting.value = false }
}

onMounted(() => { load(); setInterval(() => { now.value = Date.now() }, 30000) })
</script>

<style scoped>
.md-desk{display:flex;flex-direction:column;gap:16px;min-width:0}
.md-desk-head{display:flex;justify-content:space-between;gap:16px;align-items:flex-start}
.md-desk-head h1{font-size:34px;margin:2px 0 4px;line-height:1}
.md-desk-head p{margin:0;color:var(--muted);font-size:14px;max-width:640px;line-height:1.55}
.md-desk-badge{background:var(--gold-soft);color:var(--gold);font-size:10px;font-weight:800;letter-spacing:.1em;padding:7px 10px;border-radius:8px;white-space:nowrap}
.md-desk-grid{display:grid;grid-template-columns:340px minmax(0,1fr);gap:16px;align-items:start}
.md-list-col{position:sticky;top:84px;background:var(--surface);border:1px solid var(--line-soft);border-radius:18px;overflow:hidden;display:flex;flex-direction:column;max-height:calc(100vh - 110px)}
.md-days{flex:none;display:flex;gap:6px;overflow-x:auto;padding:12px 12px 8px;scrollbar-width:none}.md-days::-webkit-scrollbar{display:none}
.md-days button{flex:none;border:1px solid var(--line);background:var(--surface-2);color:var(--muted);border-radius:99px;padding:6px 11px;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;display:flex;gap:6px;align-items:center}
.md-days button i{font-style:normal;font-size:11px;background:var(--line-soft);border-radius:99px;padding:1px 6px}
.md-days button.on{background:var(--ink);border-color:var(--ink);color:var(--surface)}.md-days button.on i{background:rgba(255,255,255,.2)}
[data-theme=dark] .md-days button.on{background:var(--signal);border-color:var(--signal);color:#fff}
.md-filters{flex:none;display:grid;grid-template-columns:1fr;gap:8px;padding:0 12px 10px}
.md-search{display:flex;align-items:center;gap:7px;height:38px;border:1px solid var(--line);border-radius:10px;padding:0 10px;background:var(--surface-2);color:var(--muted)}
.md-search input{border:0!important;background:none!important;outline:0;flex:1;min-width:0;padding:0!important;height:36px!important;font-size:13px}
.md-filters select{height:38px;border:1px solid var(--line);border-radius:10px;background:var(--surface-2);color:var(--ink);padding:0 8px;font:inherit;font-size:13px;min-width:0}
.md-matches{flex:1 1 auto;min-height:0;overflow-y:auto;border-top:1px solid var(--line-soft)}
.md-league{position:sticky;top:0;background:var(--surface-2);padding:7px 14px;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);z-index:1}
.md-m{width:100%;display:grid;grid-template-columns:46px 1fr 14px;gap:10px;align-items:center;text-align:left;border:0;border-bottom:1px solid var(--line-soft);border-left:3px solid transparent;background:var(--surface);padding:11px 12px;cursor:pointer;font:inherit;color:var(--ink)}
.md-m:hover{background:var(--surface-2)}.md-m.on{background:color-mix(in srgb,var(--signal) 8%,var(--surface));border-left-color:var(--signal)}
.md-m time{font-weight:800;font-size:14px;font-variant-numeric:tabular-nums}
.md-m-teams{display:flex;flex-direction:column;gap:5px;font-size:13.5px;font-weight:600;min-width:0}.md-m-teams span{display:flex;align-items:center;gap:7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.md-m-arrow{color:var(--muted);font-style:normal;font-size:18px}.md-m.skel{grid-template-columns:46px 1fr}
.md-none{padding:28px 18px;text-align:center;color:var(--muted);font-size:13.5px}.md-none b{display:block;color:var(--ink);margin-bottom:4px}
.md-work{display:flex;flex-direction:column;gap:14px;min-width:0}
.md-empty-state{background:var(--surface);border:1px dashed var(--line);border-radius:18px;padding:64px 28px;text-align:center}
.md-empty-ico{width:68px;height:68px;border-radius:50%;margin:0 auto 14px;display:grid;place-items:center;background:var(--surface-2);color:var(--signal)}
.md-empty-state h2{margin:0 0 6px;font-size:26px}.md-empty-state p{margin:0 auto;max-width:420px;color:var(--muted);font-size:14px;line-height:1.55}
.md-hero{border-radius:18px;padding:18px 22px 22px;color:#fff;background:radial-gradient(circle at 90% 0,rgba(232,36,92,.28),transparent 45%),linear-gradient(160deg,#0a1426,#0e1a30 60%,#1a1530)}
.md-hero-top{display:flex;justify-content:space-between;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#9fb0c8}
.md-back{display:none;border:0;background:rgba(255,255,255,.12);color:#fff;border-radius:99px;padding:3px 10px;font:inherit;font-size:12px;font-weight:700;cursor:pointer;text-transform:none;letter-spacing:0}
.md-count{color:#fff;background:rgba(255,255,255,.12);padding:3px 10px;border-radius:99px;text-transform:none;letter-spacing:0}
.md-hero-teams{display:grid;grid-template-columns:1fr auto 1fr;gap:12px;align-items:center;margin-top:14px}
.md-t{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center}.md-t b{font-family:'Big Shoulders Display',inherit;font-size:24px;text-transform:uppercase;line-height:1}.md-t small{color:#a9b7cc;font-size:12px}
.md-vs{text-align:center}.md-vs b{display:block;font-family:'Big Shoulders Display',inherit;font-size:38px;line-height:1}.md-vs small{color:#a9b7cc}
.md-card{background:var(--surface);border:1px solid var(--line-soft);border-radius:18px;overflow:hidden}
.md-tabs{display:flex;gap:2px;padding:6px;border-bottom:1px solid var(--line-soft);overflow-x:auto}
.md-tabs button{border:0;background:none;padding:9px 16px;border-radius:10px;font:inherit;font-size:13.5px;font-weight:700;color:var(--muted);cursor:pointer;white-space:nowrap}
.md-tabs button.on{background:var(--ink);color:var(--surface)}[data-theme=dark] .md-tabs button.on{background:var(--signal);color:#fff}
.md-pad{padding:16px 18px}
.md-muted{color:var(--muted);font-size:13.5px}.md-muted.tip{margin:0 0 12px}
.md-form2{display:grid;grid-template-columns:1fr 1fr;gap:22px}
.md-form-h{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px}.md-form-h span{font-size:12.5px;color:var(--muted);font-weight:700}
.md-dots{display:flex;gap:6px;margin-bottom:10px}.md-dots span{width:28px;height:28px;border-radius:8px;display:grid;place-items:center;font-size:12px;font-weight:800;color:#fff;background:var(--muted)}
.md-dots .r-w{background:var(--pitch)}.md-dots .r-l{background:#e0364f}.md-dots .r-d{background:#8a94a4}
.md-recent{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.md-recent li{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid var(--line-soft);font-size:13px}.md-recent li em{font-style:normal;color:var(--muted);text-align:right}
.md-recent.big li{display:grid;grid-template-columns:92px 1fr auto}
.md-tbl{display:flex;flex-direction:column}.md-tr{display:grid;grid-template-columns:40px 1fr 60px;padding:9px 4px;border-top:1px solid var(--line-soft);font-size:14px}.md-tr.head{font-size:11px;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:.08em;border-top:0}
.md-odds{display:flex;flex-direction:column;gap:14px}.md-odds-m>b{font-size:13px;display:block;margin-bottom:7px}
.md-odds-row{display:flex;flex-wrap:wrap;gap:8px}
.md-odds-row button{display:flex;flex-direction:column;align-items:center;min-width:76px;padding:8px 12px;border:1.5px solid var(--line);background:var(--surface-2);border-radius:11px;font:inherit;cursor:pointer;color:var(--ink);transition:.15s}
.md-odds-row button span{font-size:12px;color:var(--muted)}.md-odds-row button strong{font-size:16px}
.md-odds-row button:hover{border-color:var(--signal);background:color-mix(in srgb,var(--signal) 8%,var(--surface))}
.md-compose{padding:18px}.md-compose-h h2{margin:2px 0 14px;font-size:24px}
.md-fields{display:grid;grid-template-columns:1fr 120px 170px;gap:12px;margin-bottom:12px}
.md-f{display:flex;flex-direction:column;gap:6px;font-size:12.5px;font-weight:700}.md-f>span{display:flex;justify-content:space-between}.md-f em{font-style:normal;font-weight:500;color:var(--muted)}
.md-f input,.md-f select,.md-f textarea{border:1.5px solid var(--line);border-radius:12px;background:var(--surface-2);color:var(--ink);padding:0 12px;height:46px;font:inherit;font-size:14.5px;font-weight:500;outline:0;width:100%}
.md-f textarea{height:auto;padding:12px;line-height:1.5;resize:vertical}
.md-f input:focus,.md-f select:focus,.md-f textarea:focus{border-color:var(--signal);background:var(--surface);box-shadow:0 0 0 4px rgba(232,36,92,.12)}
.md-compose-foot{display:flex;justify-content:space-between;align-items:center;gap:14px;margin-top:14px;flex-wrap:wrap}.md-compose-foot small{color:var(--muted)}
.md-msg{padding:11px 14px;border-radius:11px;font-size:13.5px;margin-bottom:12px}.md-msg.ok{background:rgba(17,135,93,.1);color:var(--pitch);border:1px solid rgba(17,135,93,.3)}.md-msg.err{background:rgba(224,54,79,.1);color:#c51e49;border:1px solid rgba(224,54,79,.3)}
@media(max-width:1000px){.md-desk-grid{grid-template-columns:1fr}.md-list-col{position:static;max-height:none}.md-desk-grid.picked .md-list-col{display:none}.md-back{display:inline-block!important}}
@media(max-width:600px){.md-form2{grid-template-columns:1fr}.md-fields{grid-template-columns:1fr 1fr}.md-fields .wide{grid-column:1/-1}.md-hero{padding:14px}.md-t b{font-size:19px}.md-desk-head{flex-direction:column}}

.md-sports{display:flex;gap:6px;overflow-x:auto;padding:4px;background:var(--surface);border:1px solid var(--line-soft);border-radius:14px;scrollbar-width:none;align-self:flex-start;max-width:100%}.md-sports::-webkit-scrollbar{display:none}
.md-sports button{flex:none;border:0;background:none;padding:9px 16px;border-radius:10px;font:inherit;font-size:14px;font-weight:700;color:var(--muted);cursor:pointer;white-space:nowrap}
.md-sports button.on{background:var(--ink);color:var(--surface)}[data-theme=dark] .md-sports button.on{background:var(--signal);color:#fff}
.md-prob-h{display:flex;justify-content:space-between;font-size:14px}.md-prob-h span{font-weight:800;font-size:20px}.md-prob-bar{height:10px;border-radius:99px;background:var(--line);margin:8px 0;overflow:hidden}.md-prob-bar i{display:block;height:100%;background:var(--ink)}
[data-theme=dark] .md-prob-bar i{background:var(--signal)}
.md-proj{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-top:6px}.md-proj div{background:var(--surface-2);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:2px}.md-proj span{font-size:12px;color:var(--muted)}.md-proj b{font-size:20px}
.md-sel{display:flex;flex-direction:column;gap:10px;margin-bottom:12px}
.md-seg{display:flex;gap:4px;padding:4px;background:var(--surface-2);border:1px solid var(--line-soft);border-radius:12px}.md-seg button{flex:1;border:0;background:none;padding:10px 8px;border-radius:9px;font:inherit;font-size:14px;font-weight:700;color:var(--muted);cursor:pointer}
.md-seg button.on{background:var(--ink);color:var(--surface)}[data-theme=dark] .md-seg button.on{background:var(--signal);color:#fff}
.md-preview{margin:0;font-size:14px;color:var(--muted)}.md-preview b{color:var(--ink);font-size:16px}
.md-fields.sport{grid-template-columns:140px 1fr}
@media(max-width:600px){.md-proj{grid-template-columns:1fr}.md-fields.sport{grid-template-columns:1fr 1fr}}
</style>
