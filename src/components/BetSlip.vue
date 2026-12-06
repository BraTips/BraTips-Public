<template>
  <button v-if="slip.count && !slip.open" type="button" class="bs-fab" @click="openSlip">
    <span class="bs-fab-count num">{{ slip.count }}</span>
    <span class="bs-fab-text"><b>Bet slip</b><small>{{ slip.count > 1 ? `${slip.count}-fold · ${slip.combinedOdds.toFixed(2)}` : `${slip.legs[0]?.odds?.toFixed(2)} odds` }}</small></span>
  </button>

  <div v-if="slip.open" class="bs-overlay" @click.self="slip.open = false">
    <aside class="bs-panel" role="dialog" aria-modal="true" aria-labelledby="bs-title" @keydown.esc="slip.open = false">
      <header class="bs-head">
        <h2 id="bs-title">Bet slip <span class="num">{{ slip.count }}</span></h2>
        <button type="button" class="bs-x" aria-label="Close bet slip" @click="slip.open = false" ref="closeBtn">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="m4 4 10 10M14 4 4 14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
        </button>
      </header>

      <div v-if="!slip.count" class="bs-empty"><b>Your slip is empty</b>Tap + on any pick to add it. Combine picks from different matches into an accumulator.</div>

      <template v-else>
        <ol class="bs-legs">
          <li v-for="l in slip.legs" :key="l._id">
            <span class="bs-leg-main"><b>{{ l.prediction }}</b><small>{{ l.home }} v {{ l.away }}</small></span>
            <b class="num bs-leg-odds">{{ l.odds.toFixed(2) }}</b>
            <button type="button" class="bs-remove" :aria-label="`Remove ${l.prediction}`" @click="slip.remove(l._id)">
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="m3 3 8 8M11 3l-8 8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
            </button>
          </li>
        </ol>

        <div class="bs-sum">
          <div class="bs-line"><span>{{ slip.count > 1 ? `${slip.count}-fold odds` : 'Odds' }}</span><b class="num bs-big">{{ slip.combinedOdds.toFixed(2) }}</b></div>
          <label class="bs-stake">
            <span>Stake</span>
            <input v-model.number="slip.stake" type="number" min="1" step="1" inputmode="decimal" />
          </label>
          <div class="bs-quick"><button v-for="q in [5, 10, 20, 50]" :key="q" type="button" :class="{ active: slip.stake === q }" @click="slip.stake = q">{{ q }}</button></div>
          <div class="bs-line"><span>Potential return</span><b class="num">{{ potential }}</b></div>
        </div>

        <div v-if="safety?.breakUntil" class="bs-note warn">You're on a break until {{ shortDate(safety.breakUntil) }}. Saving bets is paused.</div>
        <div v-else-if="safety?.monthlyLimit" class="bs-note" :class="{ warn: overLimit }">{{ overLimit ? 'This stake is over what is left of your monthly limit.' : `${money(safety.remaining)} left of your ${money(safety.monthlyLimit)} monthly limit.` }}</div>

        <div class="bs-actions">
          <button class="btn btn-wide" type="button" :disabled="busy || Boolean(safety?.breakUntil) || overLimit || !(slip.stake > 0)" @click="save">{{ auth.isLoggedIn ? (busy ? 'Saving…' : 'Save to My bets') : 'Log in to track this bet' }}</button>
          <div class="bs-actions-row">
            <button class="ghost" type="button" :disabled="sharing" @click="share">{{ sharing ? 'Making image…' : 'Share image' }}</button>
            <button class="ghost" type="button" @click="slip.clear()">Clear</button>
          </div>
        </div>
        <p class="bs-fine">Track the bets you place with your bookmaker. BraTipsters does not take bets. 18+.</p>
      </template>
    </aside>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '../services/api';
import { useAuth } from '../stores/auth';
import { useSlip } from '../stores/slip';
import { useToast } from '../composables/feedback';
import { shareAccaImage, shareCardImage } from '../utils/shareImage';

const slip = useSlip(), auth = useAuth(), router = useRouter(), { show: toast } = useToast();
const busy = ref(false), sharing = ref(false), safety = ref<any>(null), closeBtn = ref<HTMLElement | null>(null);
const money = (n: number) => Number(n || 0).toFixed(2);
const shortDate = (v: any) => new Date(v).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
const potential = computed(() => money((Number(slip.stake) || 0) * slip.combinedOdds));
const overLimit = computed(() => Boolean(safety.value?.monthlyLimit && Number(slip.stake) > Number(safety.value.remaining)));

async function openSlip() { slip.prune(); slip.open = true; }
watch(() => slip.open, async (open) => {
  if (!open) return;
  await nextTick(); closeBtn.value?.focus();
  if (auth.isLoggedIn) { try { safety.value = (await api.get('/me/safety')).data; } catch { safety.value = null; } }
});

async function save() {
  if (!auth.isLoggedIn) { slip.open = false; router.push({ path: '/login', query: { redirect: router.currentRoute.value.fullPath } }); return; }
  busy.value = true;
  try {
    await api.post('/me/bets', { predictionIds: slip.legs.map((l) => l._id), stake: Number(slip.stake) });
    slip.clear(); slip.open = false;
    toast('Saved. We settle it automatically when the results are in.', 'success', 'My bets');
    router.push('/my-bets');
  } catch (e: any) { toast(e?.message || 'This bet could not be saved.', 'error', 'My bets'); }
  finally { busy.value = false; }
}
async function share() {
  sharing.value = true;
  try {
    if (slip.count === 1) { const l = slip.legs[0]; await shareCardImage({ home: l.home, away: l.away, league: l.league, kickoff: l.kickoff, prediction: l.prediction, odds: l.odds, ai: true }); }
    else await shareAccaImage(slip.legs, slip.combinedOdds);
  } catch { toast('The image could not be created.', 'error', 'Share'); }
  finally { sharing.value = false; }
}
</script>

<style scoped>
.bs-fab { position: fixed; right: 20px; bottom: 24px; z-index: 60; display: flex; align-items: center; gap: 10px; padding: 8px 16px 8px 8px; border-radius: 999px; border: 0; background: #0e1a30; color: #fff; box-shadow: 0 10px 30px rgba(14,26,48,.35); cursor: pointer; font: inherit; }
.bs-fab-count { width: 36px; height: 36px; border-radius: 50%; background: var(--signal); display: grid; place-items: center; font: 800 18px var(--font-display); }
.bs-fab-text { display: flex; flex-direction: column; align-items: flex-start; line-height: 1.15; }
.bs-fab-text b { font-size: 14px; }
.bs-fab-text small { font-size: 12px; color: rgba(255,255,255,.7); }
.bs-overlay { position: fixed; inset: 0; z-index: 80; background: rgba(8,14,26,.45); display: flex; justify-content: flex-end; }
.bs-panel { width: min(420px, 100%); height: 100%; background: var(--paper); display: flex; flex-direction: column; overflow-y: auto; box-shadow: -10px 0 40px rgba(0,0,0,.2); }
.bs-head { display: flex; justify-content: space-between; align-items: center; padding: 18px 20px; background: #0e1a30; color: #fff; position: sticky; top: 0; z-index: 1; }
.bs-head h2 { margin: 0; font: 800 24px var(--font-display); text-transform: uppercase; display: flex; gap: 10px; align-items: center; }
.bs-head h2 span { background: var(--signal); border-radius: 99px; padding: 0 10px; font-size: 18px; }
.bs-x { background: rgba(255,255,255,.1); border: 0; color: #fff; width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; cursor: pointer; }
.bs-empty { padding: 30px 20px; display: flex; flex-direction: column; gap: 6px; color: var(--muted); }
.bs-empty b { color: var(--ink); font-size: 16px; }
.bs-legs { list-style: none; margin: 0; padding: 12px; display: grid; gap: 8px; }
.bs-legs li { display: grid; grid-template-columns: minmax(0, 1fr) auto 30px; gap: 10px; align-items: center; padding: 12px 12px 12px 14px; background: var(--surface); border: 1px solid var(--line); border-radius: 12px; }
.bs-leg-main { display: flex; flex-direction: column; min-width: 0; }
.bs-leg-main b { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bs-leg-main small { color: var(--muted); font-size: 12.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bs-leg-odds { font: 800 20px var(--font-display); }
.bs-remove { width: 30px; height: 30px; border-radius: 8px; border: 0; background: var(--surface-2); color: var(--muted); display: grid; place-items: center; cursor: pointer; padding: 0; }
.bs-sum { margin: 0 12px; padding: 14px; background: var(--surface); border: 1px solid var(--line); border-radius: 14px; display: grid; gap: 10px; }
.bs-line { display: flex; justify-content: space-between; align-items: baseline; font-size: 14px; color: var(--muted); }
.bs-line b { color: var(--ink); font: 800 20px var(--font-display); }
.bs-line .bs-big { font-size: 34px; color: var(--signal); }
.bs-stake { display: flex; justify-content: space-between; align-items: center; gap: 12px; font-size: 14px; color: var(--muted); }
.bs-stake input { width: 120px; height: 40px; text-align: right; font: 700 18px var(--font-body); border-radius: 10px; border: 1px solid var(--line); background: var(--paper); color: var(--ink); padding: 0 10px; }
.bs-quick { display: flex; gap: 6px; justify-content: flex-end; }
.bs-quick button { border: 1px solid var(--line); background: var(--paper); color: var(--ink); border-radius: 8px; padding: 5px 12px; font: 600 13px var(--font-body); cursor: pointer; }
.bs-quick button.active { background: #0e1a30; color: #fff; border-color: #0e1a30; }
.bs-note { margin: 10px 12px 0; padding: 10px 12px; border-radius: 10px; background: var(--surface-2); font-size: 13px; color: var(--muted); }
.bs-note.warn { background: color-mix(in srgb, var(--gold) 14%, transparent); color: var(--ink); }
.bs-actions { padding: 14px 12px 4px; display: grid; gap: 8px; }
.bs-actions-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.bs-fine { font-size: 12px; color: var(--muted); padding: 4px 16px 20px; margin: 0; max-width: none; }
@media (max-width: 720px) {
  .bs-fab { right: 12px; bottom: calc(78px + env(safe-area-inset-bottom)); }
  .bs-overlay { align-items: flex-end; }
  .bs-panel { width: 100%; height: auto; max-height: 88vh; border-radius: 20px 20px 0 0; }
  .bs-head { border-radius: 20px 20px 0 0; }
}
</style>
