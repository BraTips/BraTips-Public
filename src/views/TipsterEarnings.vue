<template>
  <div class="tx-page">
    <TdHead eyebrow="Tipster earnings" title="Earnings & revenue" text="Rewards come from BraTipsters subscription revenue and are paid out manually after review.">
      <RouterLink to="/tipster-dashboard/withdrawals" class="btn">Request withdrawal →</RouterLink>
    </TdHead>

    <section class="tx-hero">
      <div><span>Available to withdraw</span><b>{{ formatMoney(w?.availableBalance) }}</b><small>Minimum withdrawal {{ formatMoney(10) }}</small></div>
      <div class="pool"><span>Tipster pool</span><b>{{ pool }}%</b><small>of subscription revenue</small></div>
    </section>

    <section class="tx-stats">
      <div class="tx-stat"><span>Pending</span><b>{{ formatMoney(w?.pendingBalance) }}</b><small>under review</small></div>
      <div class="tx-stat good"><span>Lifetime earned</span><b>{{ formatMoney(w?.lifetimeEarned) }}</b><small>performance rewards</small></div>
      <div class="tx-stat"><span>Withdrawn</span><b>{{ formatMoney(w?.lifetimeWithdrawn) }}</b><small>completed payouts</small></div>
      <div class="tx-stat"><span>Next payout</span><b>Month end</b><small>pool is shared monthly</small></div>
    </section>

    <section class="tx-card">
      <h2>How rewards work</h2>
      <ol class="how">
        <li><i>1</i><div><b>Subscriptions come in</b><span>Members pay for Premium during the month.</span></div></li>
        <li><i>2</i><div><b>{{ pool }}% goes to the tipster pool</b><span>The pool is shared by eligible tipsters using the published performance formula.</span></div></li>
        <li><i>3</i><div><b>You request a payout</b><span>Withdrawals are reviewed by hand and paid within 1–3 business days.</span></div></li>
      </ol>
    </section>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '../services/api'
import { formatMoney } from '../utils/formatters'
import TdHead from '../components/TdHead.vue'
const wallet = ref<any>(null)
const w = computed(() => wallet.value?.wallet), pool = computed(() => wallet.value?.settings?.tipsterPoolPercent || 30)
onMounted(async () => { try { wallet.value = (await api.get('/me/tipster/wallet')).data } catch { /* ignore */ } })
</script>
<style scoped>
.pool{text-align:right}.pool b{font-size:38px}
.how{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:12px}.how li{display:grid;grid-template-columns:34px 1fr;gap:12px;align-items:start}
.how i{font-style:normal;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:var(--signal);color:#fff;font-weight:800}
.how b{display:block;font-size:15px}.how span{color:var(--muted);font-size:13.5px;line-height:1.5}
@media(max-width:640px){.pool{text-align:left}}
</style>
