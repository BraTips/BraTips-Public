<template>
  <div class="pro-page">
    <div class="wrap">
      <header class="bt-page-head sb-head">
        <div>
          <h1>Premium</h1>
          <p>Every pick our AI publishes, including the higher-odds Premium selections, with full reasoning. Pay with mobile money or card.</p>
        </div>
      </header>

      <div v-if="success" class="sb-alert ok"><b>{{ verifyTitle }}</b><span>{{ verifyMessage || `${providerName} is confirming your payment. Your account updates in a moment.` }}</span></div>
      <div v-if="canceled" class="sb-alert"><b>Payment cancelled</b><span>Nothing was charged. Choose an option whenever you're ready.</span></div>

      <section v-if="auth.isLoggedIn && (isPremium || current)" class="sb-status">
        <div class="sb-status-main">
          <span class="bt-chip premium">{{ isPremium ? 'Premium active' : current?.status }}</span>
          <strong>{{ statusLine }}</strong>
          <small v-if="current && current.provider === 'paystack' && !current.paystackSubscriptionCode">Mobile money plans don't renew automatically. Top up with a pass below before it ends.</small>
        </div>
        <div class="sb-status-actions">
          <button v-if="telegram.enabled && isPremium" class="btn" type="button" :disabled="tgBusy" @click="joinTelegram">{{ telegram.joined ? 'Open Premium Telegram' : tgBusy ? 'Creating invite…' : 'Join Premium Telegram' }}</button>
          <button v-if="current" class="ghost" type="button" :disabled="busy" @click="portal">Manage subscription</button>
        </div>
      </section>

      <section v-if="loading && !passes.passes.length" class="sb-block" aria-busy="true">
        <header class="sb-block-head"><h2>Pay as you go</h2><p>One payment, no renewal. Pay with MTN MoMo, Telecel Cash, AirtelTigo Money or card.</p></header>
        <div class="sb-passes"><article v-for="n in 4" :key="n" class="sb-pass sb-skel"><i></i><i></i><i></i></article></div>
      </section>
      <section v-else-if="passes.enabled && passes.passes.length" class="sb-block">
        <header class="sb-block-head">
          <h2>Pay as you go</h2>
          <p>One payment, no renewal. Pay with MTN MoMo, Telecel Cash, AirtelTigo Money or card. Days add on top of any Premium you already have.</p>
        </header>
        <div class="sb-passes">
          <article v-for="p in passes.passes" :key="p.days" class="sb-pass" :class="{ best: p.days === bestPass }">
            <span v-if="p.days === bestPass" class="sb-best">Best value</span>
            <h3>{{ p.label }}</h3>
            <div class="sb-price"><small>{{ passes.currency }}</small><b class="num">{{ money(p.price) }}</b></div>
            <p class="sb-per">{{ p.days === 1 ? '24 hours of Premium' : `${p.days} days · ${passes.currency} ${money(p.price / p.days)} a day` }}</p>
            <button class="btn btn-wide" type="button" :disabled="busy" @click="buyPass(p.days)">{{ auth.isLoggedIn ? `Pay ${passes.currency} ${money(p.price)}` : 'Sign up to buy' }}</button>
          </article>
        </div>
      </section>

      <section class="sb-block">
        <header class="sb-block-head sb-block-head-row">
          <div>
            <h2>Subscribe</h2>
            <p>Renews automatically by card. Cancel any time from Manage subscription.</p>
          </div>
          <div class="bt-segment" role="tablist" aria-label="Billing period">
            <button type="button" role="tab" :aria-selected="interval === 'month'" :class="{ active: interval === 'month' }" @click="interval = 'month'">Monthly</button>
            <button type="button" role="tab" :aria-selected="interval === 'year'" :class="{ active: interval === 'year' }" @click="interval = 'year'">Yearly</button>
          </div>
        </header>
        <div class="sb-plans">
          <template v-if="loading && !plans.length"><article v-for="n in 2" :key="'s'+n" class="sb-plan sb-skel"><i></i><i></i><i></i></article></template>
          <article v-for="p in plans" :key="p.id" class="sb-plan" :class="{ featured: p.id === 'premium' }">
            <h3>{{ p.name || (p.id === 'premium' ? 'Premium' : 'Lite') }}</h3>
            <p class="sb-plan-desc">{{ p.description }}</p>
            <div class="sb-price"><b class="num">{{ priceLabel(p, interval) }}</b><small>/ {{ interval === 'year' ? 'year' : 'month' }}</small></div>
            <ul>
              <li v-for="f in features(p.id)" :key="f">{{ f }}</li>
            </ul>
            <button class="btn btn-wide" :class="{ ghost: p.id !== 'premium' }" type="button" :disabled="busy || (auth.isLoggedIn && !isConfigured(p, interval))" @click="checkout(p.id, interval)">
              {{ !auth.isLoggedIn ? 'Sign up to subscribe' : isConfigured(p, interval) ? `Subscribe to ${p.name || p.id}` : 'Not available yet' }}
            </button>
          </article>
        </div>
      </section>

      <section class="sb-faq">
        <h2>Questions</h2>
        <details><summary>Does mobile money renew automatically?</summary><p>No. Paystack can only renew cards automatically. With mobile money, buy a pass when you need Premium; we remind you three days before it ends.</p></details>
        <details><summary>What do I get with Premium?</summary><p>All picks, including Premium selections at odds of 1.45 and above, the full AI reasoning, every sport we cover, and access to the private Premium Telegram channel.</p></details>
        <details><summary>Can I see your record before paying?</summary><p>Yes. Every settled pick is on the <RouterLink to="/results">results page</RouterLink>. Picks lock at kick-off, so the record can't be edited after the result.</p></details>
        <details><summary>How do I cancel?</summary><p>Card subscriptions: Manage subscription, then cancel. You keep Premium until the end of the period you paid for. Passes simply end.</p></details>
      </section>

      <p class="sb-note">Payments are handled by {{ providerName }}. BraTipsters never sees your card or wallet PIN. 18+. Bet responsibly.</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { api } from '../services/api';
import { useAuth } from '../stores/auth';
import { useConfirm, useToast } from '../composables/feedback';

const auth = useAuth(), { ask } = useConfirm(), { show: toast } = useToast(), route = useRoute(), router = useRouter();
const plans = ref<any[]>([]), current = ref<any>(null), busy = ref(false), premiumUntil = ref<string | null>(null);
const passes = ref<{ enabled: boolean; currency: string; passes: any[] }>({ enabled: false, currency: 'GHS', passes: [] });
const telegram = ref<any>({ enabled: false }), tgBusy = ref(false);
const interval = ref<'month' | 'year'>('month');
const provider = ref<'paystack' | 'stripe'>('stripe'), providerName = computed(() => (provider.value === 'paystack' ? 'Paystack' : 'Stripe'));
const verifyMessage = ref(''), verifyTitle = ref('Payment received');
const success = computed(() => route.query.success === '1' || Boolean(route.query.reference)), canceled = computed(() => route.query.canceled === '1');

const money = (n: number) => (Number.isInteger(n) ? String(n) : Number(n).toFixed(2));
const longDate = (v: any) => new Date(v).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
const isPremium = computed(() => (current.value && current.value.plan === 'premium' && ['active', 'trialing'].includes(current.value.status)) || (premiumUntil.value && new Date(premiumUntil.value) > new Date()));
const statusLine = computed(() => {
  const subActive = current.value && ['active', 'trialing'].includes(current.value.status);
  const ends = [subActive && current.value.currentPeriodEnd, premiumUntil.value].filter(Boolean).map((v: any) => new Date(v)).sort((a, b) => b.getTime() - a.getTime())[0];
  if (subActive && current.value.cancelAtPeriodEnd) return `${cap(current.value.plan)} ends on ${longDate(current.value.currentPeriodEnd)}`;
  if (subActive && current.value.paystackSubscriptionCode) return `${cap(current.value.plan)} renews on ${longDate(current.value.currentPeriodEnd)}`;
  return ends ? `Premium until ${longDate(ends)}` : `${cap(current.value?.plan || 'Premium')}: ${current.value?.status || ''}`;
});
const cap = (s: string) => String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1);
const bestPass = computed(() => { const ps = passes.value.passes; if (ps.length < 2) return null; return [...ps].sort((a, b) => a.price / a.days - b.price / b.days)[0]?.days; });
const isConfigured = (p: any, i: 'month' | 'year') => (i === 'year' ? Boolean(p.yearlyConfigured) : Boolean(p.monthlyConfigured));
function priceLabel(p: any, i: 'month' | 'year') {
  const v = i === 'year' ? p.yearlyPrice ?? p.yearlyAmount : p.monthlyPrice ?? p.monthlyAmount ?? p.price;
  return v == null ? '—' : `${p.currency || 'GHS'} ${money(Number(v))}`;
}
function features(id: string) {
  return id === 'premium'
    ? ['Every pick, including Premium selections', 'Full AI reasoning on each pick', 'Football, NBA, NFL, MLB, NHL, tennis and UFC', 'Private Premium Telegram channel', 'Live scores, odds and match centre']
    : ['Free daily picks', 'Live scores, odds and match centre', 'Full results history', 'Dropping odds'];
}

function needAccount() { router.push({ path: '/signup', query: { redirect: '/subscription' } }); }
async function failed(title: string, e: any) { await ask({ title, message: e?.message || 'Something went wrong. Please try again.', confirmText: 'Close', cancelText: 'Dismiss', danger: true }); }

async function buyPass(days: number) {
  if (!auth.isLoggedIn) return needAccount();
  busy.value = true;
  try { const d = await api.post('/billing/passes/checkout', { days }); if (d.data?.url) location.href = d.data.url; }
  catch (e: any) { await failed('Premium pass', e); } finally { busy.value = false; }
}
async function checkout(plan: string, i: 'month' | 'year') {
  if (!auth.isLoggedIn) return needAccount();
  busy.value = true;
  try { const d = await api.post('/billing/checkout', { plan, interval: i, successUrl: location.origin + '/subscription?success=1', cancelUrl: location.origin + '/subscription?canceled=1' }); if (d.data?.url) location.href = d.data.url; }
  catch (e: any) { await failed('Subscribe', e); } finally { busy.value = false; }
}
async function portal() {
  busy.value = true;
  try { const d = await api.post('/billing/portal', { returnUrl: location.origin + '/subscription' }); if (d.data?.url) location.href = d.data.url; }
  catch (e: any) { await failed('Manage subscription', e); } finally { busy.value = false; }
}
async function joinTelegram() {
  tgBusy.value = true;
  try {
    const d = await api.post('/me/telegram/invite', {});
    if (d.data?.url) { window.open(d.data.url, '_blank', 'noopener'); if (!telegram.value.joined) toast('Tap "Request to join" in Telegram. You will be let in automatically.', 'success', 'Premium Telegram'); }
  } catch (e: any) { await failed('Premium Telegram', e); } finally { tgBusy.value = false; }
}
async function verifyPaystack() {
  const reference = String(route.query.reference || route.query.trxref || '');
  if (!reference || !auth.isLoggedIn) return;
  try {
    const d = await api.get(`/billing/paystack/verify?reference=${encodeURIComponent(reference)}`);
    if (d.data?.pass) { verifyTitle.value = `${d.data.days}-day pass active`; verifyMessage.value = d.data.premiumUntil ? `You have Premium until ${longDate(d.data.premiumUntil)}.` : 'Premium is active.'; }
    else verifyMessage.value = d.data?.active ? 'Payment confirmed. Premium is active.' : 'Payment received. We are still confirming it with Paystack.';
    router.replace({ path: '/subscription', query: { success: '1' } });
  } catch (e: any) { verifyMessage.value = e?.message || 'We could not confirm this payment yet. It will update automatically once Paystack tells us.'; }
}

const loading = ref(true);
function applyPlans(r: any) { plans.value = r?.data || []; if (r?.provider) provider.value = r.provider; }
function applyPasses(r: any) { if (r?.data) passes.value = r.data; }
onMounted(() => {
  // Everything starts at once; plans and passes come from cache first so the options show immediately.
  void verifyPaystack();
  const plansP = api.getSWR('/billing/plans', applyPlans).then(applyPlans);
  const passesP = api.getSWR('/billing/passes', applyPasses).then(applyPasses);
  Promise.allSettled([plansP, passesP]).then(([pl]) => {
    loading.value = false;
    if (pl.status === 'rejected') toast('Plans could not be loaded. Please refresh.', 'error', 'Premium');
  });
  if (auth.isLoggedIn) {
    api.get('/billing/me').then((r: any) => { current.value = r.data?.subscription || null; premiumUntil.value = r.data?.premiumUntil || null; }).catch(() => { /* shown as not subscribed */ });
    api.get('/me/telegram').then((r: any) => { telegram.value = r.data || telegram.value; }).catch(() => { /* channel optional */ });
  }
});
</script>

<style scoped>
.sb-skel { min-height: 170px; display: grid; gap: 12px; align-content: start; }
.sb-skel i { display: block; height: 18px; border-radius: 8px; background: linear-gradient(90deg, var(--line-soft) 25%, var(--surface-2) 50%, var(--line-soft) 75%); background-size: 200% 100%; animation: sbsk 1.2s linear infinite; }
.sb-skel i:first-child { width: 55%; } .sb-skel i:last-child { height: 40px; }
@keyframes sbsk { to { background-position: -200% 0; } }
.sb-alert { display: flex; flex-direction: column; gap: 2px; padding: 14px 18px; border-radius: 14px; border: 1px solid var(--line); background: var(--surface); margin-bottom: 16px; font-size: 14px; }
.sb-alert.ok { border-color: var(--pitch); background: color-mix(in srgb, var(--pitch) 8%, var(--surface)); }
.sb-alert b { font-size: 15px; }
.sb-status { display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; padding: 18px 20px; border-radius: var(--r-panel); background: #0e1a30; color: #fff; margin-bottom: 26px; }
.sb-status-main { display: flex; flex-direction: column; gap: 6px; align-items: flex-start; }
.sb-status-main strong { font: 800 24px/1.1 var(--font-display); text-transform: uppercase; }
.sb-status-main small { color: rgba(255,255,255,.7); font-size: 13px; }
.sb-status-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.sb-status .ghost { background: rgba(255,255,255,.1); color: #fff; border: 1px solid rgba(255,255,255,.2); }
.sb-block { margin-bottom: 34px; }
.sb-block-head { margin-bottom: 14px; }
.sb-block-head-row { display: flex; justify-content: space-between; align-items: end; gap: 16px; flex-wrap: wrap; }
.sb-block-head h2, .sb-faq h2 { font: 800 28px/1.1 var(--font-display); text-transform: uppercase; margin: 0 0 4px; }
.sb-block-head p { margin: 0; color: var(--muted); max-width: 640px; }
.sb-passes { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
.sb-pass, .sb-plan { position: relative; display: flex; flex-direction: column; gap: 6px; padding: 20px; border-radius: 20px; background: var(--surface); border: 1px solid var(--line); }
.sb-pass.best { border: 2px solid var(--signal); }
.sb-best { position: absolute; top: -11px; left: 18px; background: var(--signal); color: #fff; font-size: 12px; font-weight: 700; padding: 3px 10px; border-radius: 99px; }
.sb-pass h3, .sb-plan h3 { font: 800 20px var(--font-display); text-transform: uppercase; margin: 0; }
.sb-price { display: flex; align-items: baseline; gap: 6px; margin: 4px 0; }
.sb-price b { font: 900 48px/1 var(--font-display); }
.sb-price small { color: var(--muted); font-weight: 600; }
.sb-per { color: var(--muted); font-size: 13.5px; margin: 0 0 10px; }
.sb-pass .btn, .sb-plan .btn { margin-top: auto; }
.sb-plans { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 14px; }
.sb-plan.featured { border-color: #0e1a30; box-shadow: inset 0 4px 0 var(--signal); }
.sb-plan-desc { color: var(--muted); font-size: 14px; margin: 0; }
.sb-plan ul { list-style: none; padding: 0; margin: 10px 0 16px; display: grid; gap: 8px; font-size: 14px; }
.sb-plan li { padding-left: 24px; position: relative; }
.sb-plan li::before { content: ''; position: absolute; left: 2px; top: 4px; width: 12px; height: 7px; border-left: 2px solid var(--pitch); border-bottom: 2px solid var(--pitch); transform: rotate(-45deg); }
.sb-faq { margin-bottom: 20px; }
.sb-faq details { background: var(--surface); border: 1px solid var(--line); border-radius: 14px; padding: 0 18px; margin-top: 8px; }
.sb-faq summary { cursor: pointer; padding: 15px 0; font-weight: 600; list-style: none; display: flex; justify-content: space-between; }
.sb-faq summary::after { content: '+'; font-size: 20px; line-height: 1; color: var(--muted); }
.sb-faq details[open] summary::after { content: '–'; }
.sb-faq details p { margin: 0 0 16px; color: var(--muted); line-height: 1.6; }
.sb-note { max-width: none; text-align: center; font-size: 12.5px; color: var(--muted); }
@media (max-width: 640px) { .sb-price b { font-size: 40px; } .sb-status-actions, .sb-status-actions > * { width: 100%; } }
</style>
