<template>
  <div class="pro-page page-animate"><div class="wrap">
    <section class="acca-redesign">
      <div style="display:flex;justify-content:space-between;gap:20px;align-items:flex-start"><div><span class="eyebrow">AI MATCH TICKET</span><h1>Daily Accumulator</h1><p>One daily ticket. Choose the number of legs and see the AI-selected combination.</p></div><RouterLink to="/bet-of-the-day" class="hero-action">Bet of the Day →</RouterLink></div>
      <div class="acca-size-strip"><button v-for="n in 10" :key="n" :class="{active:selected===n}" @click="selected=n">{{n}}</button></div>
      <div v-if="loading" class="acca-ticket"><div v-for="n in 5" :key="n" style="height:72px;border-bottom:1px solid #eef1f5"></div></div>
      <div v-else-if="current" class="acca-ticket">
        <div class="acca-ticket-head"><div><small>AI DAILY ACCUMULATOR</small><h2>{{current.selectionCount}}-LEG TICKET</h2><span class="corner-ai-badge">AI GENERATED · {{current.risk}} RISK</span></div><div style="text-align:right"><small>COMBINED ODDS</small><h2>{{Number(current.combinedOdds||1).toFixed(2)}}</h2><small>{{Number(current.averageConfidence||0).toFixed(0)}}% avg confidence</small></div></div>
        <div class="acca-ticket-leg" v-for="(leg,i) in current.legs" :key="i"><div class="acca-ticket-num">{{i+1}}</div><div><b>{{leg.matchId?.homeTeamId?.name||'Home'}} vs {{leg.matchId?.awayTeamId?.name||'Away'}}</b><small style="display:block;color:#7b8798;margin-top:4px">{{leg.matchId?.leagueId?.name||'Football'}} · {{leg.prediction}}</small></div><div class="acca-ticket-odds"><b>{{formatOdds(leg.odds)}}</b><small>{{Number(leg.confidence||0).toFixed(0)}}% conf.</small></div></div>
        <div style="padding:18px 20px;display:flex;justify-content:space-between"><span>Today's AI ticket</span><b>{{Number(current.combinedOdds||1).toFixed(2)}} total</b></div>
      </div>
      <div v-else class="acca-ticket" style="padding:30px"><EmptyState title="No accumulator available" message="The daily AI ticket has not been generated yet or there are not enough eligible fixtures." icon="⌁" /></div>
    </section>
    <section class="bot-disclaimer"><span>i</span><p>Accumulator selections are AI-generated informational picks and do not guarantee a result. Odds can move after publication; review the Match Centre before making any betting decision.</p></section>
  </div></div>
</template>
<script setup lang="ts">
import {computed,onMounted,ref} from 'vue';import {RouterLink} from 'vue-router';import EmptyState from '../components/EmptyState.vue';import {api} from '../services/api';import {formatOdds} from '../utils/formatters';
const rows=ref<any[]>([]),loading=ref(true),selected=ref(5);const current=computed(()=>rows.value.find(x=>Number(x.selectionCount)===selected.value));
onMounted(async()=>{try{rows.value=(await api.get('/accumulators')).data||[]}finally{loading.value=false}})
</script>
