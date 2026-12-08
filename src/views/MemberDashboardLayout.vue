<template>
  <div class="pro-page page-animate">
    <div class="dash-shell">
      <DashboardNav eyebrow="Member" title="Workspace" :groups="groups" />
      <main class="dash-main"><RouterView /></main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { RouterView } from 'vue-router';
import DashboardNav, { type NavGroup } from '../components/DashboardNav.vue';

const groups: NavGroup[] = [
  { items: [{ label: 'Overview', to: '/dashboard', icon: 'home', exact: true }] },
  { label: 'My tips', items: [
    { label: 'Premium tips', to: '/dashboard/premium-tips', icon: 'star' },
    { label: 'Saved predictions', to: '/dashboard/saved-predictions', icon: 'bookmark' },
    { label: 'My tipsters', to: '/dashboard/tipsters', icon: 'users' },
    { label: 'Prediction history', to: '/dashboard/history', icon: 'clock' }
  ] },
  { label: 'Account', items: [
    { label: 'Subscription', to: '/dashboard/subscription', icon: 'card' },
    { label: 'Reports & support', to: '/dashboard/reports', icon: 'flag' },
    { label: 'Settings', to: '/dashboard/settings', icon: 'sliders' },
    { label: 'Notifications', to: '/dashboard/notifications', icon: 'bell' }
  ] }
];
</script>

<style scoped>
.dash-shell{display:grid;grid-template-columns:260px minmax(0,1fr);gap:24px;align-items:start;max-width:1320px;margin:0 auto;padding:24px 24px 48px}
.dash-main{min-width:0}
@media (max-width:900px){.dash-shell{display:block;padding:14px 14px 40px}}
</style>
