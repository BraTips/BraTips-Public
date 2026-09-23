<template>
  <div class="pro-page page-animate"><div class="wrap">
    <section class="football-hero page-hero-compact"><div><span class="eyebrow">BraTipsters market</span><h1>{{ title }}</h1><p>{{ description }}</p></div><RouterLink to="/predictions" class="hero-action">All predictions →</RouterLink></section>
    <section class="signal-strip"><div><span class="pulse-dot"></span><b>{{ title }}</b><small>AI and published selections for your chosen date range.</small></div><div><b>{{ total }}</b><small>matching picks</small></div><RouterLink to="/subscription">Premium access →</RouterLink></section>
    <section class="date-range-toolbar">
      <label>From <input v-model="from" type="date"></label><label>To <input v-model="to" type="date"></label><button class="btn" type="button" @click="apply">Apply filters</button><button class="ghost" type="button" @click="clearDates">Reset</button>
    </section>
    <div v-if="loading" class="grid3"><div v-for="n in 6" :key="n" class="tip-skeleton"></div></div>
    <div v-else-if="error" class="pro-panel error">{{ error }} <button class="ghost" @click="load">Try again</button></div>
    <div v-else class="grid3"><PickCard v-for="p in picks" :key="p._id" :pick="p" @play="play"/><EmptyState v-if="!picks.length" title="No selections yet" :message="`No published ${title.toLowerCase()} selections are available for this date range.`" icon="✦" /></div>
    <Pagination :page="page" :pages="pages" @change="goPage" />
  </div></div>
</template>
<script setup lang="ts">
import {computed,onMounted,ref} from 'vue';import {RouterLink,useRouter} from 'vue-router';import {api} from '../services/api';import PickCard from '../components/PickCard.vue';import EmptyState from '../components/EmptyState.vue';import Pagination from '../components/Pagination.vue';
const props=defineProps<{market:string}>();const router=useRouter(),data=ref<any[]>([]),loading=ref(true),error=ref(''),page=ref(1),pages=ref(1),total=ref(0),from=ref(''),to=ref('');
const meta:any={'over-2-5':{title:'Over 2.5 Tips',description:'Predictions focused on matches expected to finish with three or more total goals.'},'btts':{title:'BTTS Tips',description:'AI-selected both-teams-to-score selections, with Premium selections clearly marked.'},'corners':{title:'Corners Tips',description:'AI-selected corner-market selections generated from available corner prices and model signals.'},'double-chance':{title:'Double Chance Tips',description:'1X, X2 and 12 selections designed around the double-chance market.'}};
const title=computed(()=>meta[props.market]?.title||'Market Tips'),description=computed(()=>meta[props.market]?.description||'BraTipsters market selections.'),picks=computed(()=>data.value);
async function load(){loading.value=true;error.value='';try{const q=new URLSearchParams({limit:'18',page:String(page.value),market:props.market});if(from.value)q.set('from',from.value);if(to.value)q.set('to',to.value);const r=await api.get(`/predictions?${q.toString()}`);data.value=r.data||[];total.value=Number(r.pagination?.total||0);pages.value=Math.max(1,Number(r.pagination?.pages||1));}catch(e:any){error.value=e?.message||'Unable to load market predictions.'}finally{loading.value=false}}
function apply(){page.value=1;load()}function clearDates(){from.value='';to.value='';apply()}function goPage(p:number){page.value=p;load();window.scrollTo({top:0,behavior:'smooth'})}function play(){router.push('/login')}onMounted(load)
</script>
