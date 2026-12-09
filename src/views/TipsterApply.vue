<template>
  <AuthShell tab="tipster" wide kicker="CREATOR PROGRAM" title="Build a record" accent="people can trust." text="Apply to publish predictions on BraTipsters. Every pick you post is tracked, so your profile is judged on results." :perks="['Public, verified performance record','Grow a following of football fans','Premium-ready once you have earned trust']">
    <template v-if="success">
      <div class="ax-success">
        <div class="ax-tick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.2 4.2L19 7" /></svg></div>
        <h2>Application sent</h2>
        <p>{{ success }}</p>
        <RouterLink to="/login" class="ax-btn" style="max-width:260px;margin:0 auto"><span>Go to log in</span></RouterLink>
      </div>
    </template>
    <template v-else>
      <div class="ax-head"><h2>Apply to be a tipster</h2><p>Three short steps. Our team reviews every application before a profile can publish picks.</p></div>
      <ol class="ax-steps" aria-label="Progress">
        <template v-for="(t, i) in steps" :key="t">
          <li :class="{ on: step === i, done: step > i }"><span>{{ step > i ? '✓' : i + 1 }}</span><b>{{ t }}</b></li>
          <hr v-if="i < steps.length - 1" :class="{ done: step > i }" />
        </template>
      </ol>
      <form ref="formEl" class="ax-form" novalidate @submit.prevent="next">
        <div v-if="error" class="ax-alert err" role="alert">{{ error }}</div>

        <template v-if="step === 0">
          <div class="ax-two">
            <AuthInput v-model="f.name" label="Display name" icon="user" autocomplete="name" placeholder="Your name" required />
            <AuthInput v-model="f.username" label="Username" icon="at" placeholder="yourusername" minlength="3" required help="Shown on your public profile." />
          </div>
          <div class="ax-two">
            <AuthInput v-model="f.email" label="Email address" icon="mail" type="email" autocomplete="email" placeholder="you@example.com" required />
            <AuthInput v-model="f.password" label="Password" icon="lock" type="password" reveal autocomplete="new-password" placeholder="8+ characters" minlength="8" required />
          </div>
          <div class="ax-two">
            <AuthInput v-model="f.country" label="Country" icon="pin" placeholder="Where you are based" />
            <AuthInput v-model="expertise" label="Expertise" icon="star" placeholder="Premier League, goals, corners" help="Separate with commas." />
          </div>
        </template>

        <template v-else-if="step === 1">
          <div>
            <div class="ax-label-row"><label for="ax-bio">Your bio <span class="ax-opt">(optional)</span></label><small class="ax-help" style="margin:0">{{ f.bio.length }} / 20 min</small></div>
            <textarea id="ax-bio" v-model="f.bio" class="ax-area" minlength="20" placeholder="What do you specialise in, how do you analyse matches, and what can followers expect from your picks?"></textarea>
          </div>
        </template>

        <template v-else>
          <p class="ax-help" style="margin:-4px 0 0">Optional. A sample pick helps the review team, and applications with one are easier to approve. Leave all four fields empty to skip.</p>
          <AuthInput v-model="f.samplePrediction.fixture" label="Fixture" icon="dot" placeholder="Arsenal vs Chelsea" :required="sampleFilled()" />
          <div class="ax-two">
            <AuthInput v-model="f.samplePrediction.prediction" label="Prediction" icon="dot" placeholder="Arsenal to win" :required="sampleFilled()" />
            <AuthInput v-model="f.samplePrediction.odds" label="Odds" icon="dot" type="number" step="0.01" min="1" placeholder="1.50" :required="sampleFilled()" />
          </div>
          <div>
            <div class="ax-label-row"><label for="ax-an">Analysis</label></div>
            <textarea id="ax-an" v-model="f.samplePrediction.analysis" class="ax-area" minlength="20" :required="sampleFilled()" placeholder="Explain the form, matchup and trends behind your pick."></textarea>
          </div>
        </template>

        <div :class="step ? 'ax-row-btns' : ''">
          <button v-if="step" type="button" class="ax-btn ax-btn-ghost" @click="step--; error = ''">Back</button>
          <button class="ax-btn" type="submit" :disabled="busy"><BrandedLoader v-if="busy" label="Submitting application" /><template v-else><span>{{ step === 2 ? 'Submit for review' : step === 1 && !f.bio.trim() ? 'Skip for now' : 'Continue' }}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg></template></button>
        </div>
      </form>
      <p class="ax-note">Already approved? <RouterLink to="/login" class="ax-link">Log in</RouterLink></p>
    </template>
  </AuthShell>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useAuth } from '../stores/auth'
import BrandedLoader from '../components/BrandedLoader.vue'
import AuthShell from '../components/AuthShell.vue'
import AuthInput from '../components/AuthInput.vue'

const auth = useAuth()
const steps = ['Account', 'Profile', 'Sample pick']
const sampleFilled = () => Boolean(f.samplePrediction.fixture.trim() || f.samplePrediction.prediction.trim() || f.samplePrediction.analysis.trim())
const step = ref(0)
const formEl = ref<HTMLFormElement | null>(null)
const error = ref('')
const success = ref('')
const expertise = ref('')
const busy = ref(false)
const f = reactive<any>({ name: '', username: '', email: '', password: '', country: '', bio: '', samplePrediction: { fixture: '', prediction: '', odds: 1.5, analysis: '' } })

async function next() {
  error.value = ''
  if (formEl.value && !formEl.value.checkValidity()) { formEl.value.reportValidity(); return }
  if (step.value < 2) { step.value++; return }
  busy.value = true
  try {
    const { samplePrediction: _s, ...rest } = f
    const d = await auth.tipsterApply({ ...rest, expertise: expertise.value.split(',').map((x) => x.trim()).filter(Boolean), ...(sampleFilled() ? { samplePrediction: { ...f.samplePrediction, confidence: 80 } } : {}) })
    success.value = d.message
  } catch (e: any) {
    error.value = e?.message || 'Unable to submit your application. Please check your details.'
  } finally {
    busy.value = false
  }
}
</script>
