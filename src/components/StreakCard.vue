<template>
  <aside v-if="s" class="sk" :class="{ done: s.checkedInToday }" aria-label="Daily streak">
    <div class="sk-main">
      <b class="sk-fire" aria-hidden="true">🔥</b>
      <div><strong>{{ s.count }}-day streak</strong><small v-if="s.checkedInToday">Checked in today. Come back tomorrow.</small><small v-else>Open the Bet of the Day each day to keep it going.</small></div>
    </div>
    <div class="sk-dots" :aria-label="`${s.nextRewardIn} days until a free Premium day`"><i v-for="n in 7" :key="n" :class="{ on: n <= filled }"></i></div>
    <p class="sk-note"><template v-if="s.nextRewardIn === 7 && s.count > 0">Reward earned. A new run starts now.</template><template v-else>{{ s.nextRewardIn }} more day{{ s.nextRewardIn === 1 ? '' : 's' }} to a free Premium day.</template></p>
    <p v-if="won" class="sk-won">🎉 You earned {{ won }} free Premium day. It is already on your account.</p>
  </aside>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { api } from '../services/api'
import { useAuth } from '../stores/auth'
const auth = useAuth(), s = ref<any>(null), won = ref(0)
const filled = computed(() => (s.value?.count ? (s.value.count % 7 === 0 ? 7 : s.value.count % 7) : 0))
onMounted(async () => {
  if (!auth.isLoggedIn) return
  try { const r = (await api.post('/me/streak/check-in', {})).data; s.value = r; won.value = r.reward || 0 } catch { try { s.value = (await api.get('/me/streak')).data } catch { /* optional */ } }
})
</script>
<style scoped>
.sk { border: 1px solid var(--line); border-radius: 16px; padding: 14px 16px; margin-bottom: 18px; display: grid; gap: 8px; background: var(--paper); }
.sk.done { border-color: #16a34a55; } .sk-main { display: flex; gap: 12px; align-items: center; } .sk-fire { font-size: 28px; } .sk-main div { display: grid; } .sk-main small { color: var(--muted); }
.sk-dots { display: flex; gap: 6px; } .sk-dots i { flex: 1; height: 8px; border-radius: 99px; background: var(--line); } .sk-dots i.on { background: linear-gradient(90deg, #ff3d74, #e8245c); }
.sk-note { margin: 0; font-size: 13px; color: var(--muted); } .sk-won { margin: 0; font-weight: 700; color: #16a34a; }
</style>
