<template>
  <section v-if="auth.isLoggedIn && d" class="wrap bt-section fy" aria-labelledby="fy-h">
    <header class="fy-head"><h2 id="fy-h">For you</h2><span v-if="d.streak" class="fy-streak">🔥 {{ d.streak.count }}-day streak</span></header>
    <div class="fy-grid">
      <div class="fy-card" v-if="d.teams.length || !d.followedTeams">
        <h3>Your teams</h3>
        <template v-if="d.teams.length"><RouterLink v-for="m in d.teams.slice(0, 5)" :key="m._id" :to="`/matches/${m._id}`" class="fy-row"><span>{{ m.homeTeamId?.name }} <b v-if="m.status !== 'scheduled'" class="num">{{ m.homeScore }}–{{ m.awayScore }}</b><i v-else>vs</i> {{ m.awayTeamId?.name }}</span><em :class="m.status">{{ m.status === 'live' ? 'LIVE' : m.status === 'finished' ? 'FT' : kick(m.kickoff) }}</em></RouterLink></template>
        <p v-else class="fy-empty">Follow teams on any match page and their games show up here.</p>
      </div>
      <div class="fy-card" v-if="d.openPicks.length || d.settled.length">
        <h3>Your picks</h3>
        <RouterLink v-for="p in d.settled.slice(0, 3)" :key="p._id" to="/dashboard" class="fy-row"><span>{{ p.fixture }}<small>{{ p.prediction }}</small></span><em :class="p.status">{{ p.status === 'won' ? '+' + p.profit : p.profit }}</em></RouterLink>
        <RouterLink v-for="p in d.openPicks.slice(0, 3)" :key="p._id" to="/dashboard" class="fy-row"><span>{{ p.fixture }}<small>{{ p.prediction }} · open</small></span><em>{{ p.odds }}</em></RouterLink>
      </div>
      <div class="fy-card" v-if="d.tipsterPosts.length">
        <h3>From tipsters you follow</h3>
        <RouterLink v-for="p in d.tipsterPosts.slice(0, 4)" :key="p._id" :to="p.locked ? '/subscription' : `/predictions/${p._id}`" class="fy-row"><span>{{ p.fixture }}<small>{{ p.tipster }}<template v-if="!p.locked"> · {{ p.prediction }}</template><template v-else> · Premium</template></small></span><em v-if="!p.locked">{{ p.odds }}</em></RouterLink>
      </div>
      <RouterLink to="/game" class="fy-card fy-game"><h3>Prediction game</h3><b class="num">{{ d.game?.week ? d.game.week.points : 0 }} pts this week</b><small v-if="d.game?.weekRank">Rank #{{ d.game.weekRank }}</small><small v-else>Guess a score to join the leaderboard</small></RouterLink>
    </div>
  </section>
</template>
<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '../services/api'
import { useAuth } from '../stores/auth'
const auth = useAuth(), d = ref<any>(null)
const kick = (v: string) => new Date(v).toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' })
async function load() { if (!auth.isLoggedIn) { d.value = null; return } try { d.value = (await api.get('/me/home')).data } catch { d.value = null } }
onMounted(load); watch(() => auth.isLoggedIn, load)
</script>
<style scoped>
.fy-head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 12px; } .fy-head h2 { margin: 0; } .fy-streak { font-weight: 700; font-size: 14px; }
.fy-grid { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); }
.fy-card { background: var(--paper); border: 1px solid var(--line); border-radius: 14px; padding: 14px; display: grid; gap: 4px; align-content: start; color: var(--ink); text-decoration: none; } .fy-card h3 { margin: 0 0 6px; font-size: 13px; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }
.fy-row { display: flex; justify-content: space-between; gap: 10px; align-items: center; padding: 7px 0; border-top: 1px solid var(--line); color: var(--ink); text-decoration: none; font-size: 14px; } .fy-row:first-of-type { border-top: 0; } .fy-row small { display: block; color: var(--muted); font-size: 12px; }
.fy-row em { font-style: normal; font-weight: 700; font-size: 12px; color: var(--muted); white-space: nowrap; } .fy-row em.live { color: #ef4444; } .fy-row em.won { color: #16a34a; } .fy-row em.lost { color: #ef4444; } .fy-row i { color: var(--muted); font-style: normal; }
.fy-empty { color: var(--muted); font-size: 13px; margin: 0; } .fy-game b { font-size: 24px; } .fy-game small { color: var(--muted); }
</style>
