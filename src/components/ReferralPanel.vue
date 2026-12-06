<template>
  <section class="ref-panel">
    <div class="ref-main">
      <h2>Invite friends, get Premium</h2>
      <p>When a friend joins with your link and subscribes, you both get {{ data?.rewardDays || 7 }} days of Premium free.</p>
      <div class="ref-link">
        <input :value="data?.link || 'Loading your link…'" readonly aria-label="Your invite link" @focus="($event.target as HTMLInputElement).select()" />
        <button type="button" class="btn" :disabled="!data" @click="copy">{{ copied ? 'Copied' : 'Copy link' }}</button>
      </div>
      <div class="ref-share">
        <a :href="whatsapp" target="_blank" rel="noopener" class="ghost">Share on WhatsApp</a>
        <a :href="telegram" target="_blank" rel="noopener" class="ghost">Share on Telegram</a>
        <a :href="x" target="_blank" rel="noopener" class="ghost">Share on X</a>
      </div>
    </div>
    <div class="ref-stats">
      <div><span class="num">{{ data?.invited ?? 0 }}</span><small>friends joined</small></div>
      <div><span class="num">{{ data?.rewarded ?? 0 }}</span><small>rewards earned</small></div>
      <div v-if="premiumUntil" class="ref-until"><small>Bonus Premium until</small><b>{{ premiumUntil }}</b></div>
      <label class="ref-digest">
        <input v-model="optIn" type="checkbox" @change="saveOptIn" />
        <span><b>Morning email</b><small>Today's free picks and yesterday's results, once a day.</small></span>
      </label>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '../services/api';
import { useToast } from '../composables/feedback';

const data = ref<any>(null), copied = ref(false), optIn = ref(false);
const { show: toast } = useToast();
const message = computed(() => `I use BraTipsters for daily football tips with a public, tracked record. Join with my link and we both get ${data.value?.rewardDays || 7} days of Premium: ${data.value?.link || ''}`);
const whatsapp = computed(() => `https://wa.me/?text=${encodeURIComponent(message.value)}`);
const telegram = computed(() => `https://t.me/share/url?url=${encodeURIComponent(data.value?.link || '')}&text=${encodeURIComponent('Daily football tips with a tracked record. We both get free Premium days.')}`);
const x = computed(() => `https://twitter.com/intent/tweet?text=${encodeURIComponent(message.value)}`);
const premiumUntil = computed(() => { const d = data.value?.premiumUntil ? new Date(data.value.premiumUntil) : null; return d && d > new Date() ? d.toLocaleDateString(undefined, { day: 'numeric', month: 'long' }) : ''; });

async function copy() {
  try { await navigator.clipboard.writeText(data.value.link); copied.value = true; setTimeout(() => (copied.value = false), 2000); }
  catch { toast('Copy failed. Select the link and copy it manually.', 'error', 'Invite link'); }
}
async function saveOptIn() {
  try { await api.patch('/me/preferences', { marketingOptIn: optIn.value }); toast(optIn.value ? 'Morning email turned on.' : 'Morning email turned off.', 'success', 'Email'); }
  catch { optIn.value = !optIn.value; toast('Could not save your email preference.', 'error', 'Email'); }
}
onMounted(async () => {
  try { data.value = (await api.get('/me/referral')).data; } catch { /* panel stays in loading state */ }
  try { optIn.value = Boolean((await api.get('/me/preferences')).data?.marketingOptIn); } catch { /* default off */ }
});
</script>

<style scoped>
.ref-panel { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(240px, 1fr); gap: 24px; padding: 22px; margin: 18px 0; background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-panel); }
.ref-main h2 { margin: 0 0 4px; }
.ref-main p { color: var(--muted); margin: 0 0 14px; }
.ref-link { display: flex; gap: 8px; }
.ref-link input { flex: 1; min-width: 0; height: 42px; padding: 0 12px; font-size: 14px; background: var(--surface-2) !important; }
.ref-share { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }
.ref-share .ghost { min-height: 36px; font-size: 13px; padding: 0 12px; }
.ref-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; align-content: start; }
.ref-stats > div { display: flex; flex-direction: column; padding: 12px 14px; border-radius: 12px; background: var(--surface-2); }
.ref-stats .num { font-size: 30px; line-height: 1; }
.ref-stats small { font-size: 12.5px; color: var(--muted); }
.ref-until { grid-column: 1 / -1; }
.ref-until b { font-size: 15px; }
.ref-digest { grid-column: 1 / -1; display: flex; gap: 10px; align-items: flex-start; padding: 12px 14px; border-radius: 12px; border: 1px solid var(--line); cursor: pointer; }
.ref-digest input { margin-top: 4px; accent-color: var(--signal); width: 18px; height: 18px; }
.ref-digest span { display: flex; flex-direction: column; }
.ref-digest small { color: var(--muted); font-size: 12.5px; }
@media (max-width: 760px) { .ref-panel { grid-template-columns: 1fr; } .ref-link { flex-direction: column; } }
</style>
