<template>
  <div class="pro-page page-animate">
    <div class="wrap do">
      <header class="do-hero">
        <div>
          <span class="eyebrow">Market monitor</span>
          <h1>Dropping odds</h1>
          <p>Football prices that have shortened since they were first recorded, grouped by match so the strongest market signals stand out.</p>
        </div>
        <div class="do-live" role="status">
          <span class="do-pulse" aria-hidden="true"></span>
          <div><b>Live monitor</b><small>Refreshes in {{ countdown }}s</small></div>
          <button type="button" class="do-refresh" aria-label="Refresh now" :disabled="loading" @click="load">↻</button>
          <i class="do-timer" :style="{ width: (countdown / 30) * 100 + '%' }" aria-hidden="true"></i>
        </div>
      </header>

      <section class="do-stats" aria-label="Summary">
        <div><span>Matches with a move</span><strong>{{ grouped.length }}</strong></div>
        <div><span>Strongest drop</span><strong class="down">−{{ strongestDrop }}%</strong></div>
        <div><span>Markets tracked</span><strong>{{ marketCount }}</strong></div>
        <div><span>Minimum drop shown</span><strong>{{ minDrop ? minDrop + '%+' : 'Any' }}</strong></div>
      </section>

      <section class="do-controls" aria-label="Filters">
        <div class="do-group">
          <span class="do-label">Minimum drop</span>
          <div class="do-seg" role="group" aria-label="Minimum drop">
            <button v-for="x in filters" :key="x.v" type="button" :class="{ active: minDrop === x.v }" :aria-pressed="minDrop === x.v" @click="minDrop = x.v">{{ x.l }}</button>
          </div>
        </div>
        <div class="do-group">
          <span class="do-label">Market</span>
          <div class="do-seg" role="group" aria-label="Market">
            <button v-for="m in markets" :key="m.v" type="button" :class="{ active: marketFilter === m.v }" :aria-pressed="marketFilter === m.v" @click="marketFilter = m.v">{{ m.l }}</button>
          </div>
        </div>
        <div class="do-group do-sort">
          <label class="do-label" for="do-sort">Sort by</label>
          <select id="do-sort" v-model="sortBy"><option value="move">Biggest move</option><option value="time">Soonest kickoff</option></select>
        </div>
      </section>

      <p class="do-note"><b>How to read it:</b> the struck-through number is the earlier price, the bold number is the latest. Green means the price shortened. Movement is research information, not a guarantee.</p>

      <div v-if="loading && !grouped.length" class="do-list" aria-busy="true"><div v-for="n in 4" :key="n" class="do-card do-skel"><span class="bt-skel" style="width:40%"></span><span class="bt-skel" style="width:70%;height:20px"></span><span class="bt-skel" style="width:100%;height:56px"></span></div></div>
      <div v-else-if="error" class="do-error">{{ error }} <button type="button" class="ghost" @click="load">Try again</button></div>
      <template v-else-if="grouped.length">
        <section ref="anchor" class="do-list">
          <RouterLink v-for="g in paged.items.value" :key="g.id" :to="`/matches/${g.id}`" class="do-card">
            <div class="do-card-top">
              <span class="do-league">{{ g.league }}</span>
              <span v-if="g.best >= 15" class="do-tag">Big mover</span>
              <time class="do-time">{{ format(g.kickoff) }}</time>
            </div>
            <div class="do-teams">
              <div class="do-team"><TeamLogo :src="g.homeLogo" :name="g.home" size="sm" /><b>{{ g.home }}</b></div>
              <span class="do-vs">vs</span>
              <div class="do-team away"><TeamLogo :src="g.awayLogo" :name="g.away" size="sm" /><b>{{ g.away }}</b></div>
            </div>
            <div class="do-prices">
              <div v-for="k in order" :key="k" :class="['do-price', cellClass(g.markets[k])]">
                <span class="do-mk">{{ labels[k] }}</span>
                <template v-if="g.markets[k]">
                  <s>{{ formatOdds(g.markets[k].previousValue) }}</s>
                  <strong>{{ formatOdds(g.markets[k].value) }}</strong>
                  <em>{{ movement(g.markets[k]) }}</em>
                  <i class="do-bar" :style="{ width: Math.min(100, Math.abs(Number(g.markets[k].movementPct || 0)) * 4) + '%' }"></i>
                </template>
                <strong v-else class="none">—</strong>
              </div>
            </div>
          </RouterLink>
        </section>
        <Pagination :page="paged.page.value" :pages="paged.pages.value" :total="paged.total.value" :per-page="paged.perPage" @change="paged.setPage" />
      </template>
      <EmptyState v-else title="No price drops yet" message="No football price drops match your filters. The board fills as the odds scheduler records more than one price per market." icon="↘" />

      <section class="do-foot">
        <div><b>Want the full movement history?</b><p>Open any match to compare recorded prices, bookmakers, predictions and research in the Match Centre.</p></div>
        <RouterLink to="/matches" class="btn">Open matches</RouterLink>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { api } from '../services/api';
import TeamLogo from '../components/TeamLogo.vue';
import EmptyState from '../components/EmptyState.vue';
import Pagination from '../components/Pagination.vue';
import { useClientPaging } from '../composables/pagination';
import { formatDateTime, formatOdds } from '../utils/formatters';

const filters = [{ v: 0, l: 'Any' }, { v: 5, l: '5%+' }, { v: 10, l: '10%+' }, { v: 15, l: '15%+' }];
const markets = [{ v: 'all', l: 'All' }, { v: '1X2', l: '1X2' }, { v: 'totals', l: 'Over/Under' }, { v: 'BTTS', l: 'BTTS' }];
const order = ['1', 'X', '2', 'O 2.5', 'U 2.5', 'BTTS'];
const labels: Record<string, string> = { '1': 'Home', X: 'Draw', '2': 'Away', 'O 2.5': 'Over 2.5', 'U 2.5': 'Under 2.5', BTTS: 'BTTS' };

const minDrop = ref(0), marketFilter = ref('all'), sortBy = ref<'move' | 'time'>('move');
const rows = ref<any[]>([]), loading = ref(true), error = ref(''), countdown = ref(30);

function marketKey(label: string, marketName: string) {
  const s = `${marketName || ''} ${label || ''}`.toLowerCase(), l = String(label || '').toLowerCase();
  if (s.includes('btts') || s.includes('both teams')) return 'BTTS';
  if (s.includes('over') && s.includes('2.5')) return 'O 2.5';
  if (s.includes('under') && s.includes('2.5')) return 'U 2.5';
  if (l === '1' || l === 'home') return '1';
  if (l === 'x' || l === 'draw') return 'X';
  if (l === '2' || l === 'away') return '2';
  return null;
}
const keepKey = (key: string) =>
  marketFilter.value === 'all' || (marketFilter.value === '1X2' ? ['1', 'X', '2'].includes(key) : marketFilter.value === 'totals' ? ['O 2.5', 'U 2.5'].includes(key) : marketFilter.value === key);
const pctOf = (r: any) => Number(r?.movementPct || 0);

const grouped = computed(() => {
  const map = new Map<string, any>();
  for (const r of rows.value) {
    const m = r.matchId; if (!m) continue;
    const id = String(m._id);
    if (!map.has(id)) map.set(id, { id, league: m.leagueId?.name || 'Football', home: m.homeTeamId?.name || 'Home', away: m.awayTeamId?.name || 'Away', homeLogo: m.homeTeamId?.logo, awayLogo: m.awayTeamId?.logo, kickoff: m.kickoff, markets: {} as Record<string, any>, best: 0 });
    const key = marketKey(r.label, r.marketName);
    if (key && keepKey(key)) map.get(id).markets[key] = r;
  }
  const list = [...map.values()].filter((x) => Object.keys(x.markets).length);
  for (const g of list) g.best = Math.max(0, ...Object.values(g.markets).map((x: any) => Math.abs(Math.min(0, pctOf(x)))));
  return list.sort((a, b) => (sortBy.value === 'time' ? new Date(a.kickoff).getTime() - new Date(b.kickoff).getTime() : b.best - a.best));
});
const strongestDrop = computed(() => { const v = rows.value.map(pctOf).filter((x) => x < 0); return v.length ? Math.abs(Math.min(...v)).toFixed(1) : '0.0'; });
const marketCount = computed(() => new Set(rows.value.map((x) => marketKey(x.label, x.marketName)).filter(Boolean)).size);
const cellClass = (r: any) => (!r ? 'empty' : pctOf(r) < 0 ? (Math.abs(pctOf(r)) >= 15 ? 'drop strong' : 'drop') : pctOf(r) > 0 ? 'rise' : '');
const movement = (r: any) => { const p = pctOf(r); return `${p < 0 ? '↓' : p > 0 ? '↑' : ''} ${Math.abs(p).toFixed(1)}%`; };
const format = (v: any) => formatDateTime(v);

const paged = useClientPaging(grouped, 20);
const anchor = paged.anchor;

let tick: number | undefined, poll: number | undefined;
async function load() {
  loading.value = true; error.value = '';
  try { rows.value = (await api.get(`/dropping-odds?minDrop=${minDrop.value}`)).data || []; countdown.value = 30; }
  catch (e: any) { error.value = e?.message || 'Unable to load football odds movement.'; }
  finally { loading.value = false; }
}
watch(minDrop, load);
watch([marketFilter, sortBy], () => { if (paged.page.value !== 1) paged.setPage(1); });
onMounted(() => { load(); tick = window.setInterval(() => { countdown.value = Math.max(0, countdown.value - 1); }, 1000); poll = window.setInterval(load, 30000); });
onUnmounted(() => { if (tick) clearInterval(tick); if (poll) clearInterval(poll); });
</script>

<style scoped>
.do{max-width:1100px;padding-bottom:40px}
.do-hero{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;flex-wrap:wrap;padding:28px 0 18px}
.do-hero h1{margin:6px 0 8px}.do-hero p{margin:0;max-width:640px;color:var(--muted);line-height:1.6;font-size:14px}
.do-live{position:relative;display:flex;align-items:center;gap:12px;padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:var(--surface);box-shadow:var(--shadow-panel);overflow:hidden;min-width:230px}
.do-live b{display:block;font-size:14px;color:var(--ink)}.do-live small{color:var(--muted);font-size:12px}
.do-pulse{width:10px;height:10px;border-radius:50%;background:var(--pitch);box-shadow:0 0 0 0 rgba(17,135,93,.5);animation:doPulse 1.8s infinite}
@keyframes doPulse{70%{box-shadow:0 0 0 9px rgba(17,135,93,0)}100%{box-shadow:0 0 0 0 rgba(17,135,93,0)}}
.do-refresh{margin-left:auto;width:36px;height:36px;border:1px solid var(--line);border-radius:10px;background:var(--surface-2);color:var(--ink);font-size:17px;cursor:pointer}
.do-refresh:disabled{opacity:.5;cursor:default}
.do-timer{position:absolute;left:0;bottom:0;height:3px;background:var(--signal);transition:width 1s linear}

.do-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:16px}
.do-stats>div{padding:14px 16px;border:1px solid var(--line);border-radius:14px;background:var(--surface)}
.do-stats span{display:block;font-size:11.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--muted)}
.do-stats strong{display:block;margin-top:4px;font-size:24px;color:var(--ink);font-variant-numeric:tabular-nums}.do-stats .down{color:var(--pitch)}

.do-controls{display:flex;flex-wrap:wrap;gap:14px 24px;align-items:flex-end;padding:14px 16px;border:1px solid var(--line);border-radius:14px;background:var(--surface);margin-bottom:12px}
.do-group{display:grid;gap:6px}.do-label{font-size:11.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--muted)}
.do-seg{display:inline-flex;flex-wrap:wrap;gap:4px;padding:3px;border-radius:11px;background:var(--surface-2)}
.do-seg button{border:0;background:transparent;color:var(--ink);font-weight:600;font-size:13px;padding:7px 12px;border-radius:8px;cursor:pointer}
.do-seg button.active{background:var(--ink);color:var(--surface)}
.do-sort{margin-left:auto}.do-sort select{border:1px solid var(--line);border-radius:10px;padding:8px 10px;background:var(--surface);color:var(--ink);font-weight:600}
.do-note{margin:0 0 16px;font-size:13px;line-height:1.55;color:var(--muted)}.do-note b{color:var(--ink)}

.do-list{display:grid;gap:12px;margin-bottom:22px}
.do-card{display:grid;gap:12px;padding:16px;border:1px solid var(--line);border-radius:16px;background:var(--surface);box-shadow:var(--shadow-panel);color:inherit;text-decoration:none;transition:border-color .15s,transform .15s}
a.do-card:hover{border-color:var(--ink);transform:translateY(-1px)}
.do-card-top{display:flex;align-items:center;gap:10px;font-size:12px;color:var(--muted)}
.do-league{font-weight:700;color:var(--ink)}
.do-tag{font-size:10px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:#1d6b3a;background:#eaf7ef;border-radius:6px;padding:3px 7px}
.do-time{margin-left:auto}
.do-teams{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.do-team{display:flex;align-items:center;gap:9px;min-width:0}.do-team b{font-size:16px;color:var(--ink)}
.do-vs{font-size:11px;font-weight:800;text-transform:uppercase;color:var(--muted)}
.do-prices{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}
.do-price{position:relative;display:grid;gap:2px;justify-items:center;padding:10px 6px 12px;border-radius:12px;background:var(--surface-2);text-align:center;overflow:hidden}
.do-mk{font-size:10.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--muted)}
.do-price s{font-size:12px;color:var(--muted)}
.do-price strong{font-size:19px;color:var(--ink);font-variant-numeric:tabular-nums}.do-price strong.none{color:var(--muted);font-weight:500}
.do-price em{font-style:normal;font-size:12px;font-weight:800;color:var(--muted)}
.do-bar{position:absolute;left:0;bottom:0;height:3px;background:var(--pitch);border-radius:0 3px 3px 0}
.do-price.drop{background:#eaf7ef}.do-price.drop em{color:#1d6b3a}
.do-price.strong{box-shadow:inset 0 0 0 1.5px var(--pitch)}
.do-price.rise{background:#fdecef}.do-price.rise em{color:var(--loss)}.do-price.rise .do-bar{background:var(--loss)}
.do-price.empty{opacity:.55}
.do-skel{gap:12px}.do-skel .bt-skel{display:block;height:14px}
.do-error{padding:16px;border:1px solid var(--line);border-radius:14px;background:var(--surface);color:var(--loss)}
.do-foot{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;margin-top:24px;padding:18px;border:1px solid var(--line);border-radius:16px;background:var(--surface)}
.do-foot p{margin:4px 0 0;color:var(--muted);font-size:13px}

@media (max-width:820px){.do-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.do-sort{margin-left:0}}
@media (max-width:640px){
  .do-prices{grid-template-columns:repeat(3,minmax(0,1fr))}
  .do-stats strong{font-size:21px}
  .do-teams{display:grid;gap:6px}.do-vs{display:none}
  .do-live{width:100%}
  .do-controls{display:grid}
}
@media (prefers-reduced-motion:reduce){.do-pulse{animation:none}}
</style>
