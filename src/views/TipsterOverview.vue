<template>
  <div class="dash-page">
    <section class="td-hero pro-panel">
      <div class="td-hero-main">
        <div class="td-avatar">{{ initials(tipster?.username || auth.user?.name || 'T') }}</div>
        <div>
          <span class="eyebrow">Tipster control centre</span>
          <h1>{{ tipster?.username || auth.user?.name || 'Tipster' }}</h1>
          <p>Manage your football selections, monitor performance and keep your publishing pipeline moving.</p>
          <div class="td-status"><i></i> Active tipster account <span>•</span> Admin review enabled</div>
        </div>
      </div>
      <div class="td-hero-actions">
        <RouterLink to="/tipsters" class="ghost">View tipsters</RouterLink>
        <RouterLink to="/tipster-dashboard/matches" class="btn">Open match desk →</RouterLink>
      </div>
    </section>

    <section class="td-kpis">
      <div class="td-kpi"><span>Total tips</span><b>{{ tipster?.totalTips || 0 }}</b><small>published selections</small></div>
      <div class="td-kpi"><span>Win rate</span><b>{{ winRate }}%</b><small>{{ tipster?.wins || 0 }} wins · {{ tipster?.losses || 0 }} losses</small></div>
      <div class="td-kpi"><span>Current streak</span><b>{{ tipster?.currentStreak || 0 }}</b><small>consecutive wins</small></div>
      <div class="td-kpi"><span>Pending review</span><b>{{ pendingCount }}</b><small>awaiting admin approval</small></div>
    </section>

    <section v-if="publishedCount" class="td-published-banner">
      <div class="td-published-copy">
        <span class="td-published-dot" aria-hidden="true"></span>
        <div>
          <span class="eyebrow">Published picks</span>
          <h3>{{ publishedCount }} live {{ publishedCount === 1 ? 'selection' : 'selections' }}</h3>
          <p>Your approved selections are already live. They do not need to be resubmitted.</p>
        </div>
      </div>
      <RouterLink to="/tipster-dashboard/predictions" class="ghost">Manage predictions →</RouterLink>
    </section>

    <div class="td-grid">
      <main>
        <section class="pro-panel td-next">
          <div class="pro-section-head">
            <div><span class="eyebrow">Ready for analysis</span><h2>Next kick-offs</h2></div>
            <RouterLink to="/tipster-dashboard/matches">Match desk →</RouterLink>
          </div>
          <div v-if="next.length" class="td-next-list">
            <RouterLink v-for="m in next" :key="m._id" :to="{ path: '/tipster-dashboard/matches', query: { match: m._id } }" class="td-next-row">
              <time><b>{{ hhmm(m.kickoff) }}</b><small>{{ dayWord(m.kickoff) }}</small></time>
              <span class="td-next-teams"><b>{{ m.homeTeamId?.name }}</b><em>vs</em><b>{{ m.awayTeamId?.name }}</b></span>
              <small class="td-next-league">{{ m.leagueId?.name || m.league }}</small>
              <span class="td-next-go">Analyse ›</span>
            </RouterLink>
          </div>
          <div v-else class="empty">No upcoming matches loaded right now.</div>
        </section>

        <section class="pro-panel">
          <div class="pro-section-head">
            <div><span class="eyebrow">Publishing pipeline</span><h2>Recent submissions</h2></div>
            <RouterLink to="/tipster-dashboard/predictions">View all →</RouterLink>
          </div>
          <div v-if="predictions.length" class="td-table">
            <div class="td-table-head"><span>Fixture</span><span>Selection</span><span>Odds</span><span>Status</span></div>
            <div v-for="p in predictions.slice(0,6)" :key="p._id" class="td-table-row">
              <div><b>{{ p.fixture || 'Football match' }}</b><small>{{ formatDate(p.createdAt) }}</small></div>
              <span>{{ p.prediction }}</span>
              <strong>{{ Number(p.odds || 0).toFixed(2) }}</strong>
              <em :class="'td-status-pill '+p.status">{{ statusLabel(p.status) }}</em>
            </div>
          </div>
          <div v-else class="empty">Your submitted predictions will appear here.</div>
        </section>
      </main>

      <aside>
        <section class="pro-panel td-record">
          <div class="pro-section-head">
            <div><span class="eyebrow">Performance</span><h2>Your record</h2></div>
          </div>
          <div class="td-record-score">
            <div><b>{{ winRate }}%</b><span>win rate</span></div>
            <div class="td-ring"><span>{{ tipster?.wins || 0 }}</span><small>WINS</small></div>
          </div>
          <div class="td-mini-stats">
            <div><span>Longest streak</span><b>{{ tipster?.longestStreak || 0 }}</b></div>
            <div><span>ROI</span><b>{{ formatPercent(tipster?.roi) }}</b></div>
            <div><span>Profit</span><b>{{ formatUnits(tipster?.profit) }}</b></div>
          </div>
        </section>
      </aside>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { useAuth } from '../stores/auth';
import { api } from '../services/api';
import { formatDate, formatPercent, formatUnits } from '../utils/formatters';

const auth = useAuth();
const tipster = ref<any>(null);
const predictions = ref<any[]>([]);
const next = ref<any[]>([]);
const hhmm = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '—' : d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false }); };
const dayWord = (iso: string) => { const d = new Date(iso); const diff = Math.round((new Date(d.toDateString()).getTime() - new Date(new Date().toDateString()).getTime()) / 86400000); return diff === 0 ? 'Today' : diff === 1 ? 'Tomorrow' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); };
const publishedCount = computed(() => predictions.value.filter(x => ['published','won','lost','void'].includes(x.status)).length);
const pendingCount = computed(() => predictions.value.filter(x => ['pending','under_review'].includes(x.status)).length);
const winRate = computed(() => {
  const w = Number(tipster.value?.wins || 0), l = Number(tipster.value?.losses || 0);
  return w + l ? Math.round(w / (w + l) * 100) : 0;
});

function initials(v:string){
  return v.split(/\s+/).filter(Boolean).slice(0,2).map(x => x[0]).join('').toUpperCase() || 'T';
}

function statusLabel(v:string){
  return v === 'published' ? 'Published' : v === 'won' ? 'Won' : v === 'lost' ? 'Lost' : v === 'void' ? 'Void' : 'Pending';
}

onMounted(async () => {
  try {
    const d = await api.get('/me/tipster');
    tipster.value = d.data.profile;
    predictions.value = d.data.predictions || [];
  } catch {}
  try { const m = await api.get(`/matches?status=scheduled&limit=40&from=${encodeURIComponent(new Date().toISOString())}`); next.value = (m.data || []).filter((x: any) => new Date(x.kickoff).getTime() > Date.now()).sort((a: any, b: any) => new Date(a.kickoff).getTime() - new Date(b.kickoff).getTime()).slice(0, 6); } catch {}
});
</script>

<style scoped>
.td-next-list{display:flex;flex-direction:column}
.td-next-row{display:grid;grid-template-columns:64px 1fr auto auto;gap:14px;align-items:center;padding:12px 4px;border-top:1px solid var(--line-soft);color:var(--ink)}
.td-next-row:hover{background:var(--surface-2)}
.td-next-row time b{display:block;font-size:17px;font-variant-numeric:tabular-nums}.td-next-row time small{color:var(--muted);font-size:12px}
.td-next-teams{display:flex;gap:8px;align-items:baseline;min-width:0;flex-wrap:wrap}.td-next-teams em{font-style:normal;color:var(--muted);font-size:12px}
.td-next-league{color:var(--muted);font-size:12px;white-space:nowrap}
.td-next-go{color:var(--signal-ink);font-weight:800;font-size:13px}
@media(max-width:640px){.td-next-row{grid-template-columns:56px 1fr auto}.td-next-league{display:none}}
</style>
