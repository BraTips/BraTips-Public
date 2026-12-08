<template>
  <section class="gw md-panel">
    <header class="md-head"><h2>Predict the score</h2><span class="md-sub">Free · win points</span></header>
    <template v-if="match.status === 'scheduled'">
      <div v-if="auth.isLoggedIn" class="gw-body">
        <div class="gw-pick">
          <span class="gw-team">{{ match.homeTeamId?.name }}</span>
          <ScoreStepper v-model="h" :label="`${match.homeTeamId?.name || 'Home'} goals`" />
          <span class="gw-dash">–</span>
          <ScoreStepper v-model="a" :label="`${match.awayTeamId?.name || 'Away'} goals`" />
          <span class="gw-team">{{ match.awayTeamId?.name }}</span>
        </div>
        <button class="btn" type="button" :disabled="saving" @click="save">{{ saved ? 'Update my guess' : 'Lock in my guess' }}</button>
        <p v-if="saved" class="gw-ok">Your guess: {{ saved.home }} – {{ saved.away }}. You can change it until kick-off.</p>
      </div>
      <div v-else class="gw-body"><p class="gw-note">Guess the score, earn points and climb the weekly leaderboard.</p><RouterLink class="btn" to="/login">Sign in to play</RouterLink></div>
      <div v-if="crowd && crowd.total" class="gw-crowd" aria-label="What other fans predict">
        <small>{{ crowd.total }} fan{{ crowd.total === 1 ? '' : 's' }} predicted</small>
        <div class="gw-bar"><i class="h" :style="{ width: crowd.home + '%' }"></i><i class="d" :style="{ width: crowd.draw + '%' }"></i><i class="a" :style="{ width: crowd.away + '%' }"></i></div>
        <div class="gw-legend"><span>{{ match.homeTeamId?.shortName || 'Home' }} {{ crowd.home }}%</span><span>Draw {{ crowd.draw }}%</span><span>{{ match.awayTeamId?.shortName || 'Away' }} {{ crowd.away }}%</span></div>
      </div>
    </template>
    <p v-else-if="saved" class="gw-note">Your guess was {{ saved.home }} – {{ saved.away }}<template v-if="saved.points != null"> · <b>{{ saved.points }} point{{ saved.points === 1 ? '' : 's' }}</b></template>.</p>
    <p v-else class="gw-note">Predictions closed at kick-off.</p>
    <RouterLink class="gw-link" to="/game">Leaderboard and rules →</RouterLink>
  </section>
</template>
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '../services/api'
import { useAuth } from '../stores/auth'
import { useToast } from '../composables/feedback'
import ScoreStepper from './ScoreStepper.vue'
const props = defineProps<{ match: any }>()
const auth = useAuth(), { show: toast } = useToast()
const h = ref(1), a = ref(1), saved = ref<any>(null), crowd = ref<any>(null), saving = ref(false)
async function save() {
  saving.value = true
  try { const r = await api.put(`/me/game/${props.match._id}`, { home: h.value, away: a.value }); saved.value = r.data; toast('Guess saved. Good luck!', 'success', 'Prediction game'); loadCrowd() }
  catch (e: any) { toast(e?.message || 'Could not save your guess.', 'error', 'Prediction game') }
  finally { saving.value = false }
}
async function loadCrowd() { try { crowd.value = (await api.get(`/game/crowd/${props.match._id}`)).data } catch { /* optional */ } }
onMounted(async () => {
  loadCrowd()
  if (auth.isLoggedIn) try { const r = (await api.get(`/me/game/match/${props.match._id}`)).data; if (r) { saved.value = r; h.value = r.home; a.value = r.away } } catch { /* optional */ }
})
</script>
<style scoped>
.gw-body { display: grid; gap: 12px; justify-items: start; padding: 4px 0; }
.gw-pick { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; } .gw-team { font-weight: 700; font-size: 14px; max-width: 120px; } .gw-dash { color: var(--muted); font-weight: 800; }
.gw-ok, .gw-note { margin: 6px 0 0; color: var(--muted); font-size: 13px; }
.gw-crowd { margin-top: 12px; display: grid; gap: 6px; } .gw-crowd small { color: var(--muted); }
.gw-bar { display: flex; height: 8px; border-radius: 99px; overflow: hidden; background: var(--line); }
.gw-bar .h { background: var(--signal); } .gw-bar .d { background: #94a3b8; } .gw-bar .a { background: #f59e0b; }
.gw-legend { display: flex; justify-content: space-between; font-size: 12px; color: var(--muted); }
.gw-link { display: inline-block; margin-top: 12px; font-weight: 700; font-size: 13px; color: var(--signal); text-decoration: none; }

.md-panel { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-panel); padding: 18px; min-width: 0; }
.md-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 12px; }
.md-head h2 { font: 800 22px/1.1 var(--font-display); margin: 0; text-transform: uppercase; }
.md-sub { font-size: 12.5px; color: var(--muted); }
</style>
