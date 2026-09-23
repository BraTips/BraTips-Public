<template>
  <div class="pro-page page-animate"><div class="wrap">
    <section class="football-hero page-hero-compact">
      <div><span class="eyebrow">AI Daily Football</span><h1>Accumulator of the Day</h1><p>Choose from 1 to 10 AI-selected selections generated from today's available fixtures, markets and odds.</p></div>
      <RouterLink to="/bet-of-the-day" class="hero-action">Bet of the Day →</RouterLink>
    </section>

    <section class="acca-selector">
      <div><span class="eyebrow">Today's combinations</span><h2>Select your accumulator size</h2></div>
      <div class="acca-counts"><button v-for="n in 10" :key="n" :class="['count-button',{active:selected===n}]" @click="selected=n">{{ n }}</button></div>
    </section>

    <div v-if="loading" class="grid3"><div v-for="n in 3" :key="n" class="tip-skeleton"></div></div>
    <BaseCard v-else-if="current" class="pro-panel acca-featured">
      <div class="acca-head"><div><span class="eyebrow">{{ current.selectionCount }} SELECTIONS</span><h2>AI Accumulator</h2><p>Average confidence {{ Number(current.averageConfidence || 0).toFixed(1) }}% · {{ current.risk }} risk</p></div><strong>{{ Number(current.combinedOdds || 1).toFixed(2) }}</strong></div>
      <div class="acca-leg" v-for="(leg,i) in current.legs" :key="i">
        <div class="leg-number">{{ i+1 }}</div>
        <div class="leg-match"><span>{{ leg.matchId?.homeTeamId?.name || 'Home' }} vs {{ leg.matchId?.awayTeamId?.name || 'Away' }}</span><small>{{ leg.matchId?.leagueId?.name || 'Football' }}</small></div>
        <div class="leg-pick"><b>{{ leg.prediction }}</b><small>Confidence {{ leg.confidence }}%</small></div>
        <strong class="leg-odds">@ {{ formatOdds(leg.odds) }}</strong>
      </div>
      <div class="acca-foot"><span>Combined reference odds</span><b>{{ Number(current.combinedOdds || 1).toFixed(2) }}</b></div>
    </BaseCard>
    <EmptyState v-else title="No accumulator available yet" message="Today's AI accumulator has not been generated or there are not enough eligible fixtures." icon="⌁" />

    <section class="bot-disclaimer"><span>i</span><p>Accumulator selections are AI-generated informational picks and do not guarantee a result. Odds can move after publication; review the Match Centre before making any betting decision.</p></section>
  </div></div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import BaseCard from '../components/BaseCard.vue';
import EmptyState from '../components/EmptyState.vue';
import { api } from '../services/api';
import { formatOdds } from '../utils/formatters';
import { useToast } from '../composables/feedback';
const rows=ref<any[]>([]),loading=ref(true),selected=ref(5); const {show:toast}=useToast();
const current=computed(()=>rows.value.find(x=>Number(x.selectionCount)===selected.value));
onMounted(async()=>{try{rows.value=(await api.get('/accumulators')).data||[]}catch{toast('Today\'s AI accumulator could not be loaded.','error','Accumulator of the Day')}finally{loading.value=false}})
</script>
<style scoped>
.acca-selector{display:flex;justify-content:space-between;gap:20px;align-items:center;margin:28px 0 18px;padding:20px;border:1px solid #e3e8ef;border-radius:16px;background:#fff}.acca-selector h2{margin:4px 0 0}.acca-counts{display:flex;gap:7px;flex-wrap:wrap}.count-button{width:42px;height:42px;border:1px solid #dfe5ed;border-radius:10px;background:#fff;font-weight:900;cursor:pointer}.count-button.active{background:#ed275f;color:#fff;border-color:#ed275f}.acca-featured{padding:24px}.acca-head{display:flex;justify-content:space-between;gap:16px;align-items:flex-start;margin-bottom:18px}.acca-head h2{margin:4px 0}.acca-head>strong{font-size:30px}.acca-leg{display:grid;grid-template-columns:34px 1.3fr 1fr auto;gap:14px;align-items:center;padding:15px 0;border-top:1px solid #edf0f4}.leg-number{font-weight:900}.leg-match,.leg-pick{display:flex;flex-direction:column;gap:3px}.leg-match small,.leg-pick small{font-size:11px;color:#7b8798}.leg-odds{white-space:nowrap}.acca-foot{display:flex;justify-content:space-between;border-top:1px solid #edf0f4;margin-top:8px;padding-top:18px;font-size:15px}.acca-foot b{font-size:22px}@media(max-width:720px){.acca-selector{flex-direction:column;align-items:stretch}.acca-leg{grid-template-columns:28px 1fr auto}.leg-pick{grid-column:2}.leg-odds{grid-column:3;grid-row:1/3}.acca-head{flex-direction:column}}
</style>
