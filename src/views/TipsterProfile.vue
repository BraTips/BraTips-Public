<template>
  <div class="tx-page">
    <TdHead eyebrow="Public profile" title="Your profile" text="This is how members see you when they discover your predictions.">
      <RouterLink to="/tipster-dashboard/settings" class="ghost">Edit profile</RouterLink>
      <RouterLink v-if="tipster?.username" :to="`/tipsters/${encodeURIComponent(tipster.username)}`" class="btn">Open public page →</RouterLink>
    </TdHead>

    <section class="tx-hero pf">
      <div class="av">{{ initials(tipster?.username || auth.user?.name || 'T') }}</div>
      <div class="cp">
        <span>Verified tipster</span>
        <h2>@{{ tipster?.username || auth.user?.name || 'tipster' }}</h2>
        <p>{{ tipster?.bio || 'Add a short bio so members know what you specialise in.' }}</p>
        <div class="tags"><i>{{ tipster?.country || 'Global' }}</i><i>{{ expertiseText }}</i><i>Transparent record</i></div>
      </div>
      <div class="rate"><b>{{ winRate }}%</b><span>win rate</span></div>
    </section>

    <section class="tx-stats">
      <div class="tx-stat"><span>Total tips</span><b>{{ tipster?.totalTips || 0 }}</b><small>published</small></div>
      <div class="tx-stat good"><span>Wins</span><b>{{ tipster?.wins || 0 }}</b><small>settled winners</small></div>
      <div class="tx-stat"><span>Streak</span><b>{{ tipster?.currentStreak || 0 }}</b><small>consecutive wins</small></div>
      <div class="tx-stat"><span>ROI</span><b>{{ formatPercent(tipster?.roi) }}</b><small>tracked return</small></div>
    </section>

    <section class="tx-card tip">
      <div><b>Keep your profile current</b><span>Update your bio, country, expertise and links in Settings. Changes are public straight away.</span></div>
      <RouterLink to="/tipster-dashboard/settings" class="ghost">Update profile →</RouterLink>
    </section>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '../services/api'
import { useAuth } from '../stores/auth'
import { formatPercent } from '../utils/formatters'
import TdHead from '../components/TdHead.vue'
const auth = useAuth()
const tipster = ref<any>(null)
const winRate = computed(() => { const w=Number(tipster.value?.wins||0), l=Number(tipster.value?.losses||0); return w+l ? Math.round(w/(w+l)*100) : 0 })
const expertiseText = computed(() => Array.isArray(tipster.value?.expertise) ? (tipster.value.expertise.join(' · ') || 'Football analysis') : (tipster.value?.expertise || 'Football analysis'))
function initials(v:string){return v.split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase()||'T'}
onMounted(async()=>{try{tipster.value=(await api.get('/me/tipster')).data.profile}catch{}})
</script>
<style scoped>
.pf{display:grid;grid-template-columns:76px minmax(0,1fr) auto;gap:18px}
.av{width:76px;height:76px;border-radius:22px;display:grid;place-items:center;background:linear-gradient(145deg,#ed275f,#a8194b);font-size:26px;font-weight:900;color:#fff}
.cp span{color:#ff91ae;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase}.cp h2{margin:4px 0 6px;font-family:'Big Shoulders Display',inherit;font-size:32px;text-transform:uppercase;color:#fff}.cp p{margin:0;color:#c4cedd;font-size:14px;line-height:1.6;overflow-wrap:anywhere}
.tags{display:flex;gap:7px;flex-wrap:wrap;margin-top:12px}.tags i{font-style:normal;padding:5px 10px;border:1px solid rgba(255,255,255,.16);border-radius:8px;background:rgba(255,255,255,.07);color:#dce3ee;font-size:12px;font-weight:700}
.rate{text-align:right;padding-left:18px;border-left:1px solid rgba(255,255,255,.14)}.rate b{font-size:48px}
.tip{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap}.tip b{display:block}.tip span{color:var(--muted);font-size:13.5px}
@media(max-width:700px){.pf{grid-template-columns:60px 1fr}.av{width:60px;height:60px;font-size:22px}.rate{grid-column:1/-1;text-align:left;border-left:0;padding:12px 0 0;border-top:1px solid rgba(255,255,255,.14)}.rate b{display:inline;font-size:32px}.rate span{margin-left:8px}}
</style>
