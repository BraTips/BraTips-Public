<template>
  <div class="tx-page">
    <TdHead eyebrow="Premium access" title="Premium" text="Premium is a subscription on your tipster account, not a separate account." />
    <section class="tx-hero"><div><span>One account</span><b>Tipster + Premium</b><small>Publish picks and unlock every Premium tip with the same login.</small></div><RouterLink to="/subscription" class="btn">Manage Premium →</RouterLink></section>
    <section class="tx-stats three">
      <div v-for="f in feats" :key="f.t" class="tx-stat"><span>{{ f.n }}</span><b style="font-size:20px">{{ f.t }}</b><small>{{ f.d }}</small></div>
    </section>
  </div>
</template>
<script setup lang="ts">
import { RouterLink } from 'vue-router'
import TdHead from '../components/TdHead.vue'
const feats = [
  { n: '01', t: 'No second account', d: 'You do not need another email address to subscribe.' },
  { n: '02', t: 'Every Premium tip', d: 'Read Premium predictions while keeping your publishing tools and public record.' },
  { n: '03', t: 'Plans and renewals', d: 'View plans, status and renewal details on the Premium page.' }
]
</script>
<style scoped>.three{grid-template-columns:repeat(3,minmax(0,1fr))}@media(max-width:800px){.three{grid-template-columns:1fr}}</style>
