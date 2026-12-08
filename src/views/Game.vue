<template>
  <main class="wrap gm">
    <header class="gm-hero">
      <span class="gm-kicker">FREE TO PLAY</span>
      <h1>Predict the score. Win the week.</h1>
      <p>Guess the final score of upcoming matches. No money, no stake: just bragging rights and a place on the leaderboard.</p>
      <ul class="gm-rules"><li><b>5</b> exact score</li><li><b>3</b> right result and goal difference</li><li><b>2</b> right result</li></ul>
    </header>

    <div class="gm-grid">
      <section class="gm-col">
        <h2>Upcoming matches</h2>
        <div v-if="!auth.isLoggedIn" class="gm-card gm-cta"><b>Sign in to make your guesses</b><span>You can still browse the leaderboard below.</span><RouterLink class="btn" to="/login">Sign in</RouterLink></div>
        <template v-else>
          <div v-if="stats" class="gm-stats">
            <div><small>This week</small><b class="num">{{ stats.week.points }}</b><span>pts</span></div>
            <div><small>Rank</small><b class="num">{{ stats.weekRank ? '#' + stats.weekRank : '–' }}</b></div>
            <div><small>Exact scores</small><b class="num">{{ stats.all.exact }}</b></div>
            <div><small>All-time</small><b class="num">{{ stats.all.points }}</b><span>pts</span></div>
          </div>
          <div v-if="loading" class="bt-skel" style="height:140px"></div>
          <div v-else-if="!matches.length" class="gm-card gm-empty">No matches open for predictions right now. New ones appear a few days before kick-off.</div>
          <article v-for="m in matches" :key="m._id" class="gm-card gm-match">
            <div class="gm-meta"><span>{{ m.leagueId?.name }}</span><time>{{ when(m.kickoff) }}</time></div>
            <div class="gm-line">
              <RouterLink :to="`/matches/${m._id}`" class="gm-name">{{ m.homeTeamId?.name }}</RouterLink>
              <ScoreStepper v-model="draft[m._id].home" :label="`${m.homeTeamId?.name} goals`" />
              <span class="gm-dash">–</span>
              <ScoreStepper v-model="draft[m._id].away" :label="`${m.awayTeamId?.name} goals`" />
              <RouterLink :to="`/matches/${m._id}`" class="gm-name r">{{ m.awayTeamId?.name }}</RouterLink>
            </div>
            <div class="gm-foot"><button class="btn small" type="button" :disabled="busy === m._id" @click="save(m)">{{ m.guess ? 'Update' : 'Lock in' }}</button><span v-if="m.guess" class="gm-saved">Saved: {{ m.guess.home }} – {{ m.guess.away }}</span></div>
          </article>
          <template v-if="recent.length">
            <h2>Your recent results</h2>
            <div class="gm-card"><div v-for="r in recent" :key="r._id" class="gm-recent"><span>{{ r.homeName }} {{ r.homeScore }}–{{ r.awayScore }} {{ r.awayName }}<small>You: {{ r.home }}–{{ r.away }}</small></span><b :class="r.outcome">{{ r.points > 0 ? '+' + r.points : '0' }}</b></div></div>
          </template>
        </template>
      </section>

      <aside class="gm-col">
        <h2>Leaderboard</h2>
        <div class="gm-tabs" role="tablist"><button v-for="p in periods" :key="p.id" type="button" role="tab" :aria-selected="period === p.id" :class="{ on: period === p.id }" @click="setPeriod(p.id)">{{ p.label }}</button></div>
        <div class="gm-card gm-board">
          <div v-if="boardLoading" class="bt-skel" style="height:200px"></div>
          <p v-else-if="!board.length" class="gm-empty">No scores yet for this period. Make a guess and be first.</p>
          <ol v-else>
            <li v-for="r in board" :key="r.userId" :class="{ me: r.userId === myId }"><span class="rk">{{ r.rank }}</span><span class="nm">{{ r.name }}<small>{{ r.exact }} exact · {{ r.accuracy }}% right</small></span><b class="num">{{ r.points }}</b></li>
          </ol>
        </div>
      </aside>
    </div>
  </main>
</template>
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '../services/api'
import { useAuth } from '../stores/auth'
import { useToast } from '../composables/feedback'
import ScoreStepper from '../components/ScoreStepper.vue'
const auth = useAuth(), { show: toast } = useToast()
const periods = [{ id: 'week', label: 'This week' }, { id: 'month', label: 'This month' }, { id: 'all', label: 'All time' }] as const
const period = ref<'week' | 'month' | 'all'>('week')
const matches = ref<any[]>([]), recent = ref<any[]>([]), stats = ref<any>(null), board = ref<any[]>([])
const draft = reactive<Record<string, { home: number; away: number }>>({})
const loading = ref(false), boardLoading = ref(true), busy = ref('')
const myId = computed(() => String(auth.user?._id || auth.user?.id || ''))
const when = (d: string) => new Date(d).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
async function loadBoard() { boardLoading.value = true; try { board.value = (await api.get(`/game/leaderboard?period=${period.value}`)).data || [] } catch { board.value = [] } finally { boardLoading.value = false } }
function setPeriod(p: any) { period.value = p; loadBoard() }
async function loadMine() {
  if (!auth.isLoggedIn) return
  loading.value = true
  try {
    const d = (await api.get('/me/game')).data
    matches.value = d.matches || []; recent.value = d.recent || []; stats.value = d.stats
    for (const m of matches.value) draft[m._id] = { home: m.guess?.home ?? 1, away: m.guess?.away ?? 1 }
  } catch { toast('Could not load matches.', 'error', 'Prediction game') } finally { loading.value = false }
}
async function save(m: any) {
  busy.value = m._id
  try { const r = await api.put(`/me/game/${m._id}`, draft[m._id]); m.guess = r.data; toast('Guess saved.', 'success', 'Prediction game') }
  catch (e: any) { toast(e?.message || 'Could not save your guess.', 'error', 'Prediction game') } finally { busy.value = '' }
}
onMounted(() => { loadBoard(); loadMine() })
</script>
<style scoped>
.gm { padding-block: 28px 56px; display: grid; gap: 22px; }
.gm-hero { background: linear-gradient(135deg, #0e1a30, #14305a); color: #fff; border-radius: 18px; padding: 26px; }
.gm-kicker { font: 800 11px var(--font-body); letter-spacing: .14em; color: #7dd3fc; } .gm-hero h1 { margin: 6px 0 8px; font-size: clamp(24px, 4vw, 36px); } .gm-hero p { margin: 0 0 14px; opacity: .85; max-width: 56ch; }
.gm-rules { list-style: none; display: flex; flex-wrap: wrap; gap: 10px; margin: 0; padding: 0; } .gm-rules li { background: rgba(255,255,255,.1); border-radius: 99px; padding: 6px 14px; font-size: 13px; } .gm-rules b { color: #fde047; margin-right: 4px; }
.gm-grid { display: grid; gap: 22px; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); align-items: start; } @media (max-width: 860px) { .gm-grid { grid-template-columns: 1fr; } }
.gm-col { display: grid; gap: 12px; align-content: start; } .gm-col h2 { margin: 0; font-size: 18px; }
.gm-card { background: var(--paper); border: 1px solid var(--line); border-radius: 14px; padding: 14px; }
.gm-cta { display: grid; gap: 8px; justify-items: start; } .gm-empty { color: var(--muted); font-size: 14px; margin: 0; }
.gm-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; } .gm-stats div { background: var(--paper); border: 1px solid var(--line); border-radius: 12px; padding: 10px; display: grid; }
.gm-stats small { color: var(--muted); font-size: 11px; } .gm-stats b { font-size: 22px; } .gm-stats span { font-size: 11px; color: var(--muted); }
.gm-meta { display: flex; justify-content: space-between; font-size: 12px; color: var(--muted); margin-bottom: 10px; }
.gm-line { display: flex; align-items: center; justify-content: center; gap: 8px; flex-wrap: wrap; } .gm-name { flex: 1 1 90px; font-weight: 700; font-size: 14px; color: var(--ink); text-decoration: none; text-align: right; } .gm-name.r { text-align: left; } .gm-dash { color: var(--muted); font-weight: 800; }
.gm-foot { display: flex; align-items: center; gap: 10px; margin-top: 12px; } .gm-saved { color: #16a34a; font-size: 13px; font-weight: 600; }
.gm-recent { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid var(--line); font-size: 14px; } .gm-recent:last-child { border: 0; } .gm-recent small { display: block; color: var(--muted); } .gm-recent b.exact { color: #16a34a; } .gm-recent b.miss { color: var(--muted); }
.gm-tabs { display: flex; gap: 6px; } .gm-tabs button { border: 1px solid var(--line); background: var(--paper); border-radius: 99px; padding: 6px 12px; font: 600 13px var(--font-body); cursor: pointer; color: var(--muted); } .gm-tabs button.on { background: var(--ink); color: var(--paper); border-color: var(--ink); }
.gm-board ol { list-style: none; margin: 0; padding: 0; } .gm-board li { display: flex; align-items: center; gap: 10px; padding: 9px 4px; border-bottom: 1px solid var(--line); } .gm-board li:last-child { border: 0; } .gm-board li.me { background: rgba(14,165,233,.1); border-radius: 8px; }
.rk { width: 26px; text-align: center; font-weight: 800; color: var(--muted); } .gm-board li:nth-child(-n+3) .rk { color: #d97706; } .nm { flex: 1; display: grid; font-weight: 600; font-size: 14px; } .nm small { color: var(--muted); font-weight: 400; font-size: 12px; }
</style>
