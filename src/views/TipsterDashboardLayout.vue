<template>
  <div class="pro-page tipster-dashboard page-animate">
    <div class="dash-shell">
      <DashboardNav eyebrow="Tipster" title="Workspace" :groups="groups">
        <template #extra><NotificationBell /></template>
      </DashboardNav>
      <main class="dash-main"><RouterView /></main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { RouterView } from 'vue-router';
import DashboardNav, { type NavGroup } from '../components/DashboardNav.vue';
import NotificationBell from '../components/NotificationBell.vue';

const groups: NavGroup[] = [
  { items: [{ label: 'Overview', to: '/tipster-dashboard', icon: 'home', exact: true }] },
  { label: 'Predictions', items: [
    { label: 'My predictions', to: '/tipster-dashboard/predictions', icon: 'list' },
    { label: 'Create prediction', to: '/tipster-dashboard/create-prediction', icon: 'plus' },
    { label: 'Results', to: '/tipster-dashboard/results', icon: 'check' },
    { label: 'Analytics', to: '/tipster-dashboard/analytics', icon: 'chart' }
  ] },
  { label: 'Money', items: [
    { label: 'Earnings & revenue', to: '/tipster-dashboard/earnings', icon: 'dollar' },
    { label: 'Withdrawals', to: '/tipster-dashboard/withdrawals', icon: 'download' },
    { label: 'Premium', to: '/tipster-dashboard/premium', icon: 'star' }
  ] },
  { label: 'Profile', items: [
    { label: 'Public profile', to: '/tipster-dashboard/profile', icon: 'user' },
    { label: 'Settings', to: '/tipster-dashboard/settings', icon: 'sliders' },
    { label: 'Reports & support', to: '/tipster-dashboard/reports', icon: 'flag' },
    { label: 'Notifications', to: '/tipster-dashboard/notifications', icon: 'bell' }
  ] }
];
</script>

<style scoped>
.dash-shell{display:grid;grid-template-columns:260px minmax(0,1fr);gap:24px;align-items:start;max-width:1420px;margin:0 auto;padding:24px 24px 48px}
.dash-main{min-width:0}
.dash-main>.dash-page,.dash-main>.pro-panel{width:100%;max-width:1280px;margin:0 auto}
@media (max-width:900px){.dash-shell{display:block;padding:14px 14px 40px}}
</style>
