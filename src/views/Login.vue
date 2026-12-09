<template>
  <AuthShell tab="login" kicker="WELCOME BACK" title="Your picks," accent="your record." text="Sign in to follow tipsters, track results and pick up where you left off.">
    <div class="ax-head"><h2>Welcome back</h2><p>Log in and we will take you to the right dashboard for your account.</p></div>
    <form class="ax-form" @submit.prevent="submit">
      <div v-if="error" class="ax-alert err" role="alert">{{ error }}</div>
      <AuthInput v-model="email" label="Email address" icon="mail" type="email" autocomplete="email" placeholder="you@example.com" required />
      <AuthInput v-model="password" label="Password" icon="lock" type="password" reveal autocomplete="current-password" placeholder="Enter your password" required />
      <button class="ax-btn" type="submit" :disabled="busy"><BrandedLoader v-if="busy" label="Signing in" /><template v-else><span>Log in</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg></template></button>
    </form>
    <div class="ax-or">NEW HERE?</div>
    <div class="ax-alt">
      <RouterLink to="/signup"><b>Member account</b><span>Free. Follow picks and go Premium later.</span></RouterLink>
      <RouterLink to="/tipster-signup"><b>Become a tipster</b><span>Publish picks and build a record.</span></RouterLink>
    </div>
    <p class="ax-note">Premium tips need a regular member account. Tipster status is only for approved publishers. Picks are information, not guarantees. 18+.</p>
  </AuthShell>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuth } from '../stores/auth'
import BrandedLoader from '../components/BrandedLoader.vue'
import AuthShell from '../components/AuthShell.vue'
import AuthInput from '../components/AuthInput.vue'

const auth = useAuth()
const route = useRoute()
const router = useRouter()
const email = ref('')
const password = ref('')
const showPassword = ref(false)
const error = ref('')
const busy = ref(false)

async function submit() {
  busy.value = true
  error.value = ''
  try {
    await auth.login(email.value, password.value)
    const redirect=String(route.query.redirect||'')
    const safeRedirect=redirect.startsWith('/')&&!redirect.startsWith('//')?redirect:''
    if (safeRedirect) {
      router.push(safeRedirect)
    } else if (auth.isTipster) {
      router.push('/tipster-dashboard')
    } else if (auth.user?.role === 'admin') {
      router.push('/dashboard')
    } else {
      router.push('/dashboard')
    }
  } catch (e: any) {
    error.value = e?.message || 'Unable to sign in. Please check your details.'
  } finally {
    busy.value = false
  }
}
</script>
