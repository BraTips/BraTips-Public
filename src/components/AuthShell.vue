<template>
  <div class="ax-page" :class="{ 'ax-wide': wide }">
    <aside class="ax-side">
      <div class="ax-pitch" aria-hidden="true">
        <svg viewBox="0 0 400 600" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" stroke-width="1.2">
          <rect x="30" y="30" width="340" height="540" rx="6" /><path d="M30 300h340" /><circle cx="200" cy="300" r="62" /><rect x="110" y="30" width="180" height="84" /><rect x="110" y="486" width="180" height="84" /><circle cx="200" cy="300" r="3" fill="currentColor" />
        </svg>
      </div>
      <div class="ax-side-in">
        <RouterLink to="/" class="ax-logo"><img src="/logo-auth.svg" alt="BraTipsters" /></RouterLink>
        <div class="ax-copy">
          <span class="ax-kicker"><i></i>{{ kicker }}</span>
          <h1>{{ title }} <em>{{ accent }}</em></h1>
          <p>{{ text }}</p>
        </div>
        <div class="ax-demo" aria-hidden="true">
          <div class="ax-card ax-card-a">
            <div class="ax-card-top"><span>EXAMPLE PICK</span><b class="ax-live"><i></i>TODAY</b></div>
            <div class="ax-teams"><span>Arsenal</span><small>vs</small><span>Chelsea</span></div>
            <div class="ax-pick"><div><small>Pick</small><b>Arsenal to win</b></div><div class="ax-odds">1.85</div></div>
            <div class="ax-conf"><i style="width:68%"></i></div>
            <small class="ax-conf-t">68% model confidence</small>
          </div>
          <div class="ax-card ax-card-b">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
            <div><b>Premium pick</b><small>Unlock selection and analysis</small></div>
          </div>
        </div>
        <ul class="ax-perks">
          <li v-for="p in perks" :key="p"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.2 4.2L19 7" /></svg>{{ p }}</li>
        </ul>
      </div>
    </aside>

    <main class="ax-main">
      <RouterLink to="/" class="ax-mlogo"><img src="/logo-auth.svg" alt="BraTipsters" /></RouterLink>
      <div class="ax-box">
        <nav class="ax-tabs" aria-label="Account">
          <RouterLink to="/login" :class="{ on: tab === 'login' }">Log in</RouterLink>
          <RouterLink to="/signup" :class="{ on: tab === 'member' }">Member sign up</RouterLink>
          <RouterLink to="/tipster-signup" :class="{ on: tab === 'tipster' }">Become a tipster</RouterLink>
        </nav>
        <slot />
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { RouterLink } from 'vue-router'
import '../auth-ax.css'
withDefaults(defineProps<{ tab: 'login' | 'member' | 'tipster'; kicker: string; title: string; accent: string; text: string; perks?: string[]; wide?: boolean }>(), { perks: () => ['Free daily picks', 'Results tracked in public', 'Premium unlocks when you want it'] })
</script>
