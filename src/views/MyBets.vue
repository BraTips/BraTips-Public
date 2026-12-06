<template>
  <div class="pro-page">
    <div class="wrap">
      <header class="bt-page-head">
        <div>
          <h1>My bets</h1>
          <p>Track the bets you place with your bookmaker. We settle them automatically from our results.</p>
        </div>
      </header>

      <section class="mb-kpis" aria-label="Your record">
        <div><span>Bets</span><b class="num">{{ summary.slips ?? 0 }}</b><small>{{ summary.open ?? 0 }} open</small></div>
        <div><span>Won – lost</span><b class="num">{{ summary.won ?? 0 }}–{{ summary.lost ?? 0 }}</b></div>
        <div><span>Staked</span><b class="num">{{ money(summary.staked) }}</b><small>settled bets</small></div>
        <div :class="profitClass"><span>Profit</span><b class="num">{{ signed(summary.profit) }}</b><small v-if="summary.roi != null">{{ signed(summary.roi) }}% return</small></div>
      </section>

      <div class="mb-layout">
        <section class="mb-main">
          <div class="mb-head"><h2>Bets</h2><div class="bt-segment" role="tablist" aria-label="Filter bets"><button v-for="f in filters" :key="f.v" type="button" role="tab" :aria-selected="filter === f.v" :class="{ active: filter === f.v }" @click="filter = f.v">{{ f.l }}</button></div></div>
          <div v-if="loading" class="bt-list"><div v-for="i in 3" :key="i" class="mb-slip"><span class="bt-skel" style="height:60px"></span></div></div>
          <div v-else-if="!shown.length" class="bt-list bt-empty">
            <b>{{ filter === 'all' ? 'No bets tracked yet' : 'Nothing here' }}</b>
            Tap + on any open pick to build a slip, then save it here. <RouterLink to="/predictions">Browse today's picks</RouterLink>
          </div>
          <div v-else class="mb-slips">
            <article v-for="s in shown" :key="s._id" class="mb-slip" :class="s.status">
              <header>
                <span class="mb-type">{{ s.legs.length > 1 ? `${s.legs.length}-fold` : 'Single' }}</span>
                <span :class="['bt-chip', s.status === 'open' ? '' : s.status]">{{ statusLabel(s.status) }}</span>
                <time>{{ when(s.createdAt) }}</time>
              </header>
              <ul>
                <li v-for="l in s.legs" :key="String(l.predictionId)"><span><b>{{ l.prediction }}</b><small>{{ l.fixture }}</small></span><b class="num">{{ Number(l.odds).toFixed(2) }}</b></li>
              </ul>
              <div class="mb-foot">
                <span>Stake <b class="num">{{ money(s.stake) }}</b></span>
                <span>Odds <b class="num">{{ Number(s.combinedOdds).toFixed(2) }}</b></span>
                <span v-if="s.status === 'open'">Returns <b class="num">{{ money(s.stake * s.combinedOdds) }}</b></span>
                <span v-else>Returned <b class="num">{{ money(s.returned) }}</b></span>
                <button v-if="s.status === 'open'" type="button" class="mb-del" @click="remove(s)">Remove</button>
              </div>
            </article>
          </div>
        </section>

        <aside class="mb-side">
          <section class="mb-panel">
            <h3>Safer betting</h3>
            <p v-if="safety.breakUntil" class="mb-break">You're on a break until <b>{{ longDate(safety.breakUntil) }}</b>. Picks are hidden and saving bets is paused until then.</p>
            <label class="mb-field">
              <span>Monthly stake limit</span>
              <span class="mb-input"><input v-model.number="limitInput" type="number" min="0" step="1" inputmode="decimal" placeholder="No limit" /><button class="ghost" type="button" :disabled="saving" @click="saveLimit">Save</button></span>
            </label>
            <div v-if="safety.monthlyLimit" class="mb-meter">
              <div class="mb-bar"><i :style="{ width: Math.min(100, (safety.usedThisMonth / safety.monthlyLimit) * 100) + '%' }"></i></div>
              <small>{{ money(safety.usedThisMonth) }} of {{ money(safety.monthlyLimit) }} used this month</small>
            </div>
            <small v-else class="mb-muted">{{ money(safety.usedThisMonth) }} staked this month.</small>
            <small v-if="safety.pending" class="mb-muted">Your new limit of {{ safety.pending.limit ? money(safety.pending.limit) : 'no limit' }} starts {{ longDate(safety.pending.from) }}. Raising a limit takes 24 hours.</small>
            <div class="mb-breaks">
              <span>Take a break</span>
              <div><button v-for="d in [1, 7, 30, 90]" :key="d" type="button" class="ghost" :disabled="saving" @click="takeBreak(d)">{{ d === 1 ? '24 hours' : `${d} days` }}</button></div>
            </div>
            <small class="mb-muted">A break can't be cancelled early. If betting stops being fun, talk to someone you trust.</small>
          </section>

          <section class="mb-panel">
            <h3>Following</h3>
            <p class="mb-muted">We alert you when a pick is published for these. Follow teams on any match page, and competitions with the star on Matches.</p>
            <div v-if="favs.teams.length || favs.leagues.length" class="mb-chips">
              <button v-for="t in favs.teams" :key="t._id" type="button" class="mb-chip" @click="unfollow('team', t)"><TeamLogo :src="t.logo" :name="t.name" size="xs" />{{ t.name }}<span aria-hidden="true">×</span><span class="sr-only">Stop following</span></button>
              <button v-for="l in favs.leagues" :key="l._id" type="button" class="mb-chip" @click="unfollow('league', l)">{{ l.name }}<span aria-hidden="true">×</span><span class="sr-only">Stop following</span></button>
            </div>
            <RouterLink v-else to="/matches" class="mb-link">Find teams on Matches</RouterLink>
          </section>
        </aside>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { api } from '../services/api';
import TeamLogo from '../components/TeamLogo.vue';
import { useFavorites } from '../stores/favorites';
import { useSafety } from '../stores/safety';
import { useConfirm, useToast } from '../composables/feedback';

const safetyStore = useSafety(), favs = useFavorites(), { ask } = useConfirm(), { show: toast } = useToast();
const slips = ref<any[]>([]), summary = ref<any>({}), safety = ref<any>({ usedThisMonth: 0 }), loading = ref(true), saving = ref(false);
const limitInput = ref<number | null>(null);
const filters = [{ v: 'all', l: 'All' }, { v: 'open', l: 'Open' }, { v: 'settled', l: 'Settled' }] as const;
const filter = ref<'all' | 'open' | 'settled'>('all');
const shown = computed(() => slips.value.filter((s) => filter.value === 'all' || (filter.value === 'open' ? s.status === 'open' : s.status !== 'open')));
const money = (n: any) => Number(n || 0).toFixed(2);
const signed = (n: any) => { const v = Number(n || 0); return `${v > 0 ? '+' : ''}${v.toFixed(2)}`; };
const profitClass = computed(() => (Number(summary.value.profit) > 0 ? 'up' : Number(summary.value.profit) < 0 ? 'down' : ''));
const statusLabel = (s: string) => ({ open: 'Open', won: 'Won', lost: 'Lost', void: 'Void' } as any)[s] || s;
const when = (v: any) => new Date(v).toLocaleDateString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const longDate = (v: any) => new Date(v).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

async function load() {
  loading.value = true;
  try {
    const [b, s] = await Promise.all([api.get('/me/bets'), api.get('/me/safety')]);
    slips.value = b.data?.slips || []; summary.value = b.data?.summary || {}; safety.value = s.data || safety.value;
    limitInput.value = safety.value.monthlyLimit ?? null;
  } catch (e: any) { toast(e?.message || 'Your bets could not be loaded.', 'error', 'My bets'); }
  finally { loading.value = false; }
}
async function remove(s: any) {
  if (!(await ask({ title: 'Remove this bet?', message: 'It will no longer count in your record.', confirmText: 'Remove', cancelText: 'Keep', danger: true }))) return;
  try { await api.delete(`/me/bets/${s._id}`); await load(); } catch (e: any) { toast(e?.message || 'Could not remove.', 'error', 'My bets'); }
}
async function saveLimit() {
  saving.value = true;
  try {
    safety.value = (await api.put('/me/safety', { monthlyLimit: limitInput.value || null })).data;
    toast(safety.value.pending ? 'Your higher limit starts in 24 hours.' : 'Monthly limit saved.', 'success', 'Safer betting');
  } catch (e: any) { toast(e?.message || 'Could not save.', 'error', 'Safer betting'); }
  finally { saving.value = false; }
}
async function takeBreak(days: number) {
  const label = days === 1 ? '24 hours' : `${days} days`;
  if (!(await ask({ title: `Take a ${label} break?`, message: `Picks will be hidden and you won't be able to save bets for ${label}. This can't be undone early.`, confirmText: `Start ${label} break`, cancelText: 'Cancel' }))) return;
  saving.value = true;
  try { safety.value = (await api.put('/me/safety', { breakDays: days })).data; safetyStore.set(safety.value.breakUntil || null); toast(`Your break runs until ${longDate(safety.value.breakUntil)}.`, 'success', 'Safer betting'); }
  catch (e: any) { toast(e?.message || 'Could not start the break.', 'error', 'Safer betting'); }
  finally { saving.value = false; }
}
async function unfollow(type: 'team' | 'league', item: any) {
  try { await favs.toggle(type, item); } catch (e: any) { toast(e?.message || 'Could not update.', 'error', 'Following'); }
}
onMounted(() => { load(); favs.load(true); });
</script>

<style scoped>
.mb-kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 22px; }
.mb-kpis > div { background: var(--surface); border: 1px solid var(--line); border-radius: 16px; padding: 14px 16px; display: flex; flex-direction: column; gap: 2px; }
.mb-kpis span { font-size: 12.5px; color: var(--muted); }
.mb-kpis b { font: 900 32px/1.05 var(--font-display); }
.mb-kpis small { font-size: 12px; color: var(--muted); }
.mb-kpis .up b { color: var(--pitch); } .mb-kpis .down b { color: var(--loss); }
.mb-layout { display: grid; grid-template-columns: minmax(0, 1fr) 330px; gap: 20px; align-items: start; }
.mb-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 12px; flex-wrap: wrap; }
.mb-head h2 { font: 800 26px var(--font-display); text-transform: uppercase; margin: 0; }
.mb-slips { display: grid; gap: 10px; }
.mb-slip { background: var(--surface); border: 1px solid var(--line); border-radius: 16px; padding: 14px 16px; }
.mb-slip.won { border-color: var(--pitch); } .mb-slip.lost { opacity: .85; }
.mb-slip header { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.mb-type { font: 800 16px var(--font-display); text-transform: uppercase; }
.mb-slip time { margin-left: auto; font-size: 12.5px; color: var(--muted); }
.mb-slip ul { list-style: none; margin: 0; padding: 0; }
.mb-slip li { display: flex; justify-content: space-between; gap: 12px; padding: 7px 0; border-top: 1px solid var(--line-soft); }
.mb-slip li span { display: flex; flex-direction: column; min-width: 0; }
.mb-slip li span b { font-weight: 600; font-size: 14px; }
.mb-slip li small { color: var(--muted); font-size: 12.5px; }
.mb-slip li > b { font: 800 18px var(--font-display); }
.mb-slip .mb-foot { display: flex; gap: 18px; align-items: center; flex-wrap: wrap; padding-top: 10px; border-top: 1px solid var(--line-soft); font-size: 13px; color: var(--muted); }
.mb-slip .mb-foot b { color: var(--ink); font: 800 17px var(--font-display); margin-left: 3px; }
.mb-del { margin-left: auto; border: 0; background: none; color: var(--loss); font: 600 13px var(--font-body); cursor: pointer; padding: 4px; }
.mb-side { display: grid; gap: 14px; position: sticky; top: calc(var(--header-h, 64px) + 16px); }
.mb-panel { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-panel); padding: 18px; display: grid; gap: 10px; }
.mb-panel h3 { font: 800 20px var(--font-display); text-transform: uppercase; margin: 0; }
.mb-break { margin: 0; padding: 10px 12px; border-radius: 10px; background: color-mix(in srgb, var(--gold) 14%, transparent); font-size: 13.5px; }
.mb-field { display: grid; gap: 6px; font-size: 13.5px; font-weight: 600; }
.mb-input { display: flex; gap: 6px; }
.mb-input input { flex: 1; min-width: 0; height: 40px; border-radius: 10px; border: 1px solid var(--line); background: var(--paper); color: var(--ink); padding: 0 10px; font: 600 15px var(--font-body); }
.mb-bar { height: 8px; border-radius: 99px; background: var(--surface-2); overflow: hidden; }
.mb-bar i { display: block; height: 100%; background: var(--pitch); border-radius: 99px; }
.mb-meter { display: grid; gap: 4px; }
.mb-meter small, .mb-muted { font-size: 12.5px; color: var(--muted); margin: 0; }
.mb-breaks { display: grid; gap: 6px; font-size: 13.5px; font-weight: 600; }
.mb-breaks div { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.mb-breaks .ghost { padding: 8px 4px; font-size: 12.5px; }
.mb-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.mb-chip { display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px 5px 6px; border-radius: 99px; border: 1px solid var(--line); background: var(--paper); color: var(--ink); font: 500 13px var(--font-body); cursor: pointer; }
.mb-chip :deep(.team-logo) { width: 20px; height: 20px; font-size: 7px; }
.mb-chip span { color: var(--muted); font-size: 15px; }
.mb-link { font-weight: 600; font-size: 14px; color: var(--signal-ink); text-decoration: none; }
@media (max-width: 980px) { .mb-layout { grid-template-columns: 1fr; } .mb-side { position: static; } }
@media (max-width: 640px) { .mb-kpis { grid-template-columns: 1fr 1fr; } .mb-kpis b { font-size: 26px; } }
</style>
