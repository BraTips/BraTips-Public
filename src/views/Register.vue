<template>
  <AuthShell tab="member" kicker="FREE MEMBER ACCOUNT" title="Follow smarter." accent="Play informed." text="One account to follow tipsters, save picks and unlock Premium tips whenever you are ready." :perks="['Compare tipster records before you follow','Keep every pick and result in one place','Premium is optional, never required']">
    <div class="ax-head"><h2>Create your account</h2><p>It takes under a minute and it is free.</p></div>
    <form class="ax-form" @submit.prevent="submit">
      <div v-if="error" class="ax-alert err" role="alert">{{ error }}</div>
      <AuthInput v-model="name" label="Full name" icon="user" autocomplete="name" placeholder="Your full name" minlength="2" required />
      <AuthInput v-model="email" label="Email address" icon="mail" type="email" autocomplete="email" placeholder="you@example.com" required />
      <div>
        <AuthInput v-model="password" label="Password" icon="lock" type="password" reveal autocomplete="new-password" placeholder="At least 8 characters" minlength="8" required />
        <div v-if="password" class="ax-meter" :data-s="strength"><i></i><i></i><i></i><i></i></div>
        <small v-if="password" class="ax-meter-t">{{ ['', 'Too weak', 'Okay', 'Good', 'Strong'][strength] }}</small>
      </div>
      <label class="ax-optin"><input v-model="marketingOptIn" type="checkbox" /><span>Email me today's free picks each morning. Unsubscribe any time.</span></label>
      <p v-if="refCode" class="ax-ref">You were invited by a friend. Subscribe and you both get 7 days of Premium free.</p>
      <button class="ax-btn" type="submit" :disabled="busy"><BrandedLoader v-if="busy" label="Creating account" /><template v-else><span>Create free account</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg></template></button>
    </form>
    <div class="ax-or">ALREADY HAVE AN ACCOUNT?</div>
    <div class="ax-alt">
      <RouterLink to="/login"><b>Log in</b><span>Welcome back.</span></RouterLink>
      <RouterLink to="/tipster-signup"><b>Become a tipster</b><span>Publish your own picks.</span></RouterLink>
    </div>
    <p class="ax-note">By creating an account you agree to use BraTipsters responsibly. Picks are information, not guarantees. 18+.</p>
  </AuthShell>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuth } from '../stores/auth'
import BrandedLoader from '../components/BrandedLoader.vue'
import AuthShell from '../components/AuthShell.vue'
import AuthInput from '../components/AuthInput.vue'

const auth = useAuth()
const route = useRoute()
const router = useRouter()
const name = ref('')
const email = ref('')
const password = ref('')
const error = ref('')
const busy = ref(false)
const marketingOptIn = ref(false)
const strength = computed(() => { const v = String(password.value); if (!v) return 0; let n = 0; if (v.length >= 8) n++; if (v.length >= 12) n++; if (/[A-Z]/.test(v) && /[a-z]/.test(v)) n++; if (/\d/.test(v) && /[^A-Za-z0-9]/.test(v)) n++; return Math.max(1, n) })
function storedRef(){try{const r=JSON.parse(localStorage.getItem('bratips-ref')||'null');return r&&Date.now()-r.at<30*86400000?String(r.code):undefined}catch{return undefined}}
const refCode = storedRef()

async function submit() {
  busy.value = true
  error.value = ''
  try {
    await auth.register(name.value, email.value, password.value, { ref: refCode, marketingOptIn: marketingOptIn.value })
    try { localStorage.removeItem('bratips-ref') } catch {}
    await auth.login(email.value, password.value)
    const redirect = String(route.query.redirect || '')
    const safeRedirect = redirect.startsWith('/') && !redirect.startsWith('//') ? redirect : ''
    router.push(safeRedirect || '/dashboard')
  } catch (e: any) {
    error.value = e?.message || 'Unable to create your account. Please try again.'
  } finally {
    busy.value = false
  }
}
</script>

