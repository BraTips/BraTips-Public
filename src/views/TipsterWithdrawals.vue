<template>
  <div class="tx-page">
    <TdHead eyebrow="Payout centre" title="Withdrawals" text="Withdraw eligible earnings. Requests are reviewed manually and approved payouts arrive within 1–3 business days." />

    <section class="tx-hero">
      <div><span>Available balance</span><b>{{ formatMoney(available) }}</b><small>Minimum withdrawal {{ formatMoney(10) }}</small></div>
      <span class="chip">MANUAL REVIEW</span>
    </section>

    <section class="tx-card">
      <h2>Request a payout</h2><p class="tx-sub">Choose where your approved earnings should be sent.</p>
      <div class="tx-seg" role="tablist"><button type="button" :class="{ on: method === 'mobile_money' }" @click="method = 'mobile_money'">Mobile Money</button><button type="button" :class="{ on: method === 'bank_transfer' }" @click="method = 'bank_transfer'">Bank transfer</button></div>
      <div class="tx-grid2" style="margin-top:14px">
        <label class="tx-field"><span>Account name</span><input v-model="payout.accountName" placeholder="Name on the account" /></label>
        <label class="tx-field"><span>{{ method === 'mobile_money' ? 'Mobile number' : 'Account number' }}</span><input v-model="payout.accountNumber" inputmode="numeric" :placeholder="method === 'mobile_money' ? '0240000000' : 'Account number'" /></label>
        <label class="tx-field tx-full"><span>{{ method === 'mobile_money' ? 'Network' : 'Bank name' }}</span><input v-model="payout.institution" :placeholder="method === 'mobile_money' ? 'MTN / Telecel / AirtelTigo' : 'Bank name'" /></label>
      </div>
      <div class="tx-foot"><small>Double-check your payout details before submitting. Payments can't be recalled.</small>
        <button class="btn" :disabled="submitting || available < 10 || !payout.accountName || !payout.accountNumber || !payout.institution" @click="request"><BrandedLoader v-if="submitting" label="Submitting" /><template v-else>Request {{ formatMoney(available) }}</template></button></div>
      <div v-if="available < 10" class="tx-note" style="margin-top:12px;background:var(--surface-2);color:var(--muted)">You need at least {{ formatMoney(10) }} available to request a withdrawal.</div>
      <div v-if="message" :class="['tx-note', messageType]" style="margin-top:12px">{{ message }}</div>
    </section>
  </div>
</template>
<script setup lang="ts">
import { computed,onMounted,reactive,ref } from 'vue'; import { api } from '../services/api'
import BrandedLoader from '../components/BrandedLoader.vue'; import { formatMoney } from '../utils/formatters'
import TdHead from '../components/TdHead.vue'
const wallet=ref<any>(null), submitting=ref(false), message=ref(''), messageType=ref<'success'|'error'>('success'), method=ref<'mobile_money'|'bank_transfer'>('mobile_money'); const payout=reactive({accountName:'',accountNumber:'',institution:''}); const available=computed(()=>Number(wallet.value?.wallet?.availableBalance||0));
async function load(){try{wallet.value=(await api.get('/me/tipster/wallet')).data}catch{wallet.value=null}} async function request(){submitting.value=true;message.value='';try{const d=await api.post('/me/tipster/wallet/withdraw',{amount:available.value,method:method.value,accountName:payout.accountName,accountNumber:payout.accountNumber,institution:payout.institution});message.value=d.message||'Withdrawal request submitted.';messageType.value='success';await load()}catch(e:any){message.value=e?.message||'Unable to submit withdrawal request.';messageType.value='error'}finally{submitting.value=false}} onMounted(load)
</script>
<style scoped>
.chip{background:rgba(255,255,255,.12);padding:6px 12px;border-radius:99px;font-size:11px;font-weight:800;letter-spacing:.1em;color:#fff!important}
.tx-seg{display:flex;gap:4px;padding:4px;background:var(--surface-2);border:1px solid var(--line-soft);border-radius:12px;max-width:380px}.tx-seg button{flex:1;border:0;background:none;padding:10px;border-radius:9px;font:inherit;font-weight:700;font-size:14px;color:var(--muted);cursor:pointer}
.tx-seg button.on{background:var(--ink);color:var(--surface)}[data-theme=dark] .tx-seg button.on{background:var(--signal);color:#fff}
</style>
