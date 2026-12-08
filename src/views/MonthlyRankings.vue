<template>
  <div class="pro-page">
    <div class="wrap">
      <header class="bt-page-head">
        <div>
          <h1>Monthly rankings</h1>
          <p>Tipsters ranked by profit on picks settled during {{ monthLabel }}. Void picks don't count toward wins or profit.</p>
        </div>
        <label class="rank-month">
          <span>Month</span>
          <input v-model="month" type="month" :max="maxMonth" @change="onMonth" />
        </label>
      </header>

      <div ref="anchor" class="bt-list">
        <SkeletonCards v-if="loading" variant="list" :count="8" />
        <div v-else-if="error" class="bt-empty"><b>Couldn't load rankings</b>{{ error }} <button class="ghost" type="button" style="margin-top:12px" @click="load">Try again</button></div>
        <div v-else-if="!rows.length" class="bt-empty"><b>No settled picks in {{ monthLabel }}</b>Rankings appear once picks for this month settle.</div>
        <table v-else class="bt-table">
          <thead>
            <tr><th style="width:56px">Rank</th><th>Tipster</th><th class="r hide-sm">Settled</th><th class="r hide-sm">Won</th><th class="r">Win rate</th><th class="r hide-sm">ROI</th><th class="r">Profit</th></tr>
          </thead>
          <tbody>
            <tr v-for="(r, i) in paged.items.value" :key="r.userId">
              <td class="num rank-pos">{{ (paged.page.value - 1) * paged.perPage + i + 1 }}</td>
              <td>
                <RouterLink :to="`/tipsters/${encodeURIComponent(r.username)}`" class="rank-name">
                  <span class="bt-tipster-avatar" :class="{ ai: r.isAi }">{{ r.username?.[0]?.toUpperCase() }}</span>
                  <span><b>{{ r.username }}</b> <span v-if="r.isAi" class="bt-chip ai">AI</span></span>
                </RouterLink>
              </td>
              <td class="r hide-sm">{{ r.settled }}</td>
              <td class="r hide-sm">{{ r.wins }}</td>
              <td class="r">{{ Number(r.winRate || 0).toFixed(1) }}%</td>
              <td class="r hide-sm">{{ Number(r.roi || 0).toFixed(1) }}%</td>
              <td class="r num rank-profit" :class="Number(r.profit) >= 0 ? 'pos' : 'neg'">{{ Number(r.profit) >= 0 ? '+' : '' }}{{ Number(r.profit || 0).toFixed(2) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <Pagination :page="paged.page.value" :pages="paged.pages.value" :total="paged.total.value" :per-page="paged.perPage" @change="paged.setPage" />
      <p class="rank-note">Profit is in units staked: a win at odds 2.00 adds 1.00, a loss subtracts 1.00. AI tipsters are ranked alongside humans but are excluded from cash rewards.</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { api } from '../services/api';
import Pagination from '../components/Pagination.vue';
import SkeletonCards from '../components/SkeletonCards.vue';
import { useClientPaging } from '../composables/pagination';

const route = useRoute(), router = useRouter();
const d = new Date();
const maxMonth = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
const month = ref(/^\d{4}-\d{2}$/.test(String(route.query.month)) ? String(route.query.month) : maxMonth);
const rows = ref<any[]>([]), loading = ref(false), error = ref('');
const monthLabel = computed(() => { const [y, m] = month.value.split('-'); return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }); });
const paged = useClientPaging(rows, 25);
const anchor = paged.anchor;

function onMonth() { router.push({ query: { month: month.value !== maxMonth ? month.value : undefined } }); load(); }
async function load() {
  loading.value = true; error.value = '';
  try { rows.value = (await api.get(`/tipsters/rankings?month=${month.value}`)).data || []; }
  catch (e: any) { error.value = e?.message || 'Please check your connection and try again.'; }
  finally { loading.value = false; }
}
onMounted(load);
</script>

<style scoped>
.rank-month { display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--muted); }
.rank-month input { height: 42px; padding: 0 12px; }
.rank-pos { font-size: 22px; color: var(--muted); }
tr:nth-child(-n+3) .rank-pos { color: var(--ink); }
.rank-name { display: inline-flex; align-items: center; gap: 12px; text-decoration: none; color: var(--ink); }
.rank-name .bt-tipster-avatar { width: 36px; height: 36px; font-size: 15px; }
.rank-name:hover b { text-decoration: underline; text-underline-offset: 3px; }
.rank-profit { font-size: 20px; white-space: nowrap; }
@media (max-width: 720px) { .rank-pos { font-size: 18px; } .rank-profit { font-size: 17px; } }
.rank-note { font-size: 13px; color: var(--muted); margin-top: 18px; }
</style>
