<template>
  <section class="al" aria-label="Alert settings">
    <header class="al-head"><b>Alerts</b><small v-if="info">{{ info.followedTeams }} team{{ info.followedTeams === 1 ? '' : 's' }} followed</small></header>
    <p v-if="state === 'unsupported'" class="al-note">This browser can't show push alerts. You will still see them in this bell.</p>
    <p v-else-if="state === 'unavailable'" class="al-note">Phone and desktop alerts are not switched on yet. In-app alerts still work.</p>
    <p v-else-if="state === 'denied'" class="al-note">Notifications are blocked for this site. Allow them in your browser's site settings, then come back.</p>
    <div v-else class="al-row">
      <span>{{ state === 'on' ? 'Alerts are on for this device' : 'Get goals and results on this device' }}</span>
      <button class="al-btn" :class="{ off: state === 'on' }" type="button" :disabled="busy" @click="toggle">{{ state === 'on' ? 'Turn off' : 'Turn on' }}</button>
    </div>
    <div v-if="info" class="al-prefs">
      <label v-for="p in PREFS" :key="p.key"><input type="checkbox" :checked="info.prefs[p.key]" @change="setPref(p.key, ($event.target as HTMLInputElement).checked)" /><span><b>{{ p.label }}</b><small>{{ p.hint }}</small></span></label>
    </div>
    <p v-if="info && !info.followedTeams" class="al-note">Follow teams from any match page to get their goals and results.</p>
    <button v-if="state === 'on'" class="al-link" type="button" @click="test">Send me a test alert</button>
  </section>
</template>
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { api } from '../services/api'
import { usePush } from '../composables/push'
import { useToast } from '../composables/feedback'
const PREFS = [
  { key: 'goals', label: 'Goals', hint: 'When a team you follow scores' },
  { key: 'results', label: 'Full-time results', hint: 'Final score of followed teams' },
  { key: 'picks', label: 'New picks', hint: 'Tips for followed teams' },
  { key: 'tipsters', label: 'Tipsters I follow', hint: 'When they post a new tip' }
] as const
const { state, busy, refreshPushState, enablePush, disablePush } = usePush()
const { show: toast } = useToast()
const info = ref<any>(null)
async function load() { try { info.value = (await api.get('/me/alerts')).data } catch { /* optional */ } }
async function toggle() {
  try { if (state.value === 'on') await disablePush(); else { const s = await enablePush(); if (s === 'on') toast('Alerts are on.', 'success', 'Alerts') } }
  catch (e: any) { toast(e?.message || 'Could not change alerts.', 'error', 'Alerts') }
}
async function setPref(key: string, v: boolean) {
  if (!info.value) return
  const before = info.value.prefs[key]; info.value.prefs[key] = v
  try { await api.put('/me/alerts', { [key]: v }) } catch { info.value.prefs[key] = before; toast('Could not save that.', 'error', 'Alerts') }
}
async function test() { try { await api.post('/me/push/test', {}); toast('Test sent. It should arrive in a few seconds.', 'success', 'Alerts') } catch (e: any) { toast(e?.message || 'Could not send a test.', 'error', 'Alerts') } }
onMounted(() => { refreshPushState(); load() })
</script>
<style scoped>
.al { border-top: 1px solid var(--line); padding: 12px 14px; display: grid; gap: 10px; }
.al-head { display: flex; justify-content: space-between; align-items: baseline; } .al-head small { color: var(--muted); }
.al-note { margin: 0; color: var(--muted); font-size: 13px; line-height: 1.4; }
.al-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; font-size: 13px; }
.al-btn { border: 0; border-radius: 8px; background: var(--signal); color: #fff; font: 700 13px var(--font-body); padding: 8px 12px; cursor: pointer; }
.al-btn.off { background: transparent; color: var(--muted); border: 1px solid var(--line); } .al-btn:disabled { opacity: .6; }
.al-prefs { display: grid; gap: 8px; } .al-prefs label { display: flex; gap: 10px; align-items: flex-start; cursor: pointer; }
.al-prefs span { display: grid; } .al-prefs small { color: var(--muted); font-size: 12px; }
.al-link { background: none; border: 0; color: var(--signal); font: 600 13px var(--font-body); cursor: pointer; justify-self: start; padding: 0; }
</style>
