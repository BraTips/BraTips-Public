<template>
  <div class="app">
    <a class="sr-only" href="#main">Skip to content</a>

    <header v-if="!minimalChrome" class="bt-header">
      <div class="wrap bt-header-inner">
        <RouterLink to="/" class="bt-brand" aria-label="BraTipsters home">
          <img class="logo-dark" src="/logo.svg" alt="BraTipsters" width="150" height="30" />
          <img class="logo-light" src="/logo-footer.svg" alt="" width="150" height="30" aria-hidden="true" />
        </RouterLink>

        <nav class="bt-nav" aria-label="Primary" ref="desktopNavEl">
          <RouterLink to="/matches">Matches</RouterLink><RouterLink to="/game">Game</RouterLink>
          <div v-for="menu in menus" :key="menu.key" class="bt-menu" :class="{ open: openMenu === menu.key }">
            <button type="button" :aria-expanded="openMenu === menu.key" @click="toggleMenu(menu.key)">
              {{ menu.label }}
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
            </button>
            <div v-if="openMenu === menu.key" class="bt-dropdown" @click="closeMenu">
              <RouterLink v-for="item in menu.items" :key="item.to" :to="item.to">{{ item.label }}<small v-if="item.hint">{{ item.hint }}</small></RouterLink>
            </div>
          </div>
          <RouterLink to="/premium-features" class="bt-premium-link">Premium</RouterLink>
        </nav>

        <div class="bt-actions">
          <a v-if="channels?.telegram" class="bt-tg" :href="channels.telegram" target="_blank" rel="noopener noreferrer" aria-label="Join our Telegram"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.5 3.3 2.8 10.5c-1.3.5-1.3 1.2-.2 1.5l4.8 1.5 1.9 5.8c.2.6.1.8.7.8.5 0 .7-.2 1-.5l2.3-2.3 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.8c.3-1.3-.5-1.9-1.4-1.4ZM8.5 13l9.6-6c.5-.3.9-.1.5.2l-7.8 7.1-.3 3.3-2-4.6Z"/></svg><span>Join Telegram</span></a>
          <button class="bt-icon-btn" type="button" :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'" @click="toggleTheme">
            <svg v-if="isDark" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
            <svg v-else width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>
          </button>
          <template v-if="auth.isLoggedIn">
            <NotificationBell />
            <div class="bt-account" ref="accountEl">
              <button type="button" class="bt-avatar" :aria-expanded="accountOpen" aria-label="Account menu" @click.stop="accountOpen = !accountOpen">{{ auth.user.name?.[0]?.toUpperCase() }}</button>
              <div v-if="accountOpen" class="bt-dropdown" @click="accountOpen = false">
                <div class="bt-account-head"><b>{{ auth.user.name }}</b><small>{{ auth.isTipster ? 'Tipster account' : 'Member account' }}</small></div>
                <RouterLink :to="auth.isTipster ? '/tipster-dashboard' : '/dashboard'">{{ auth.isTipster ? 'Tipster dashboard' : 'My dashboard' }}</RouterLink>
                <RouterLink v-if="auth.isTipster && auth.user?.username" :to="`/tipsters/${encodeURIComponent(auth.user.username)}`">Public profile</RouterLink>
                <RouterLink to="/my-bets">My bets</RouterLink>
                <RouterLink to="/subscription">Subscription</RouterLink>
                <RouterLink to="/results">Results</RouterLink>
                <button type="button" class="bt-dropdown-btn" @click="handleLogout">Log out</button>
              </div>
            </div>
          </template>
          <template v-else-if="auth.pending"><span class="bt-avatar bt-skel" aria-hidden="true"></span></template>
          <template v-else>
            <RouterLink to="/login" class="ghost bt-desktop-only">Log in</RouterLink>
            <RouterLink to="/signup" class="btn">Sign up</RouterLink>
          </template>
        </div>
      </div>
    </header>

    <main id="main">
      <section v-if="breakBlocks" class="wrap bt-break" aria-live="polite">
        <h1>You're taking a break</h1>
        <p>Picks are hidden until {{ breakEnds }}. You set this yourself, and it can't be ended early.</p>
        <p>If betting has stopped being fun, talk to someone you trust or a counsellor.</p>
        <RouterLink to="/matches" class="ghost">Go to live scores</RouterLink>
      </section>
      <RouterView v-else />
    </main>
    <BrandedConfirmModal />
    <BrandedToast />
    <BetSlip v-if="!minimalChrome" />

    <footer v-if="!minimalChrome" class="bt-footer">
      <div class="wrap bt-footer-grid">
        <div class="bt-footer-brand">
          <img src="/logo-footer.svg" alt="BraTipsters" width="150" height="30" />
          <p>Football, NBA, NFL, MLB, NHL, tennis and UFC predictions from our AI models and tipsters, with every result tracked in public.</p>
          <div class="bt-responsible">
            <strong>18+</strong>
            <span>Betting content is for adults of legal betting age only. Past results don't guarantee future ones. If betting stops being fun, take a break and ask for support.</span>
          </div>
        </div>
        <div>
          <h4>Predictions</h4>
          <ul>
            <li><RouterLink to="/picks">Latest tips</RouterLink></li>
            <li><RouterLink to="/predictions">All predictions</RouterLink></li>
            <li><RouterLink to="/bet-of-the-day">Bet of the Day</RouterLink></li>
            <li><RouterLink to="/acca-tips">Accumulators</RouterLink></li>
            <li><RouterLink to="/sports/nba">NBA, NFL, MLB, NHL, tennis and UFC</RouterLink></li>
            <li><RouterLink to="/results">Our results</RouterLink></li>
            <li><RouterLink to="/history">Results history</RouterLink></li>
            <li><a href="/preview">Match previews</a></li>
          </ul>
        </div>
        <div>
          <h4>Tipsters</h4>
          <ul>
            <li><RouterLink to="/tipsters">All tipsters</RouterLink></li>
            <li><RouterLink to="/tipster-rankings">Monthly rankings</RouterLink></li>
            <li><RouterLink to="/tipster-signup">Become a tipster</RouterLink></li>
            <li><RouterLink to="/premium-features">Premium</RouterLink></li>
          </ul>
          <h4 style="margin-top:22px">Community</h4>
          <ul><li><RouterLink to="/community">Community hub</RouterLink></li><li v-for="s in social" :key="s.label"><a :href="s.href" target="_blank" rel="noopener noreferrer">{{ s.label }}</a></li></ul>
        </div>
        <div>
          <h4>About</h4>
          <ul>
            <li><RouterLink to="/about">About BraTipsters</RouterLink></li>
            <li><RouterLink to="/how-to-use">How to use</RouterLink></li>
            <li><RouterLink to="/faq">FAQ</RouterLink></li>
            <li><RouterLink to="/editorial-policy">Editorial policy</RouterLink></li>
            <li><RouterLink to="/results-tracking-policy">Results tracking</RouterLink></li>
            <li><RouterLink to="/terms-of-use">Terms of use</RouterLink></li>
            <li><RouterLink to="/privacy-policy">Privacy and cookies</RouterLink></li>
            <li><RouterLink to="/contact">Contact</RouterLink></li>
          </ul>
        </div>
      </div>
      <div class="wrap bt-footer-base">
        <span>© {{ year }} BraTipsters. Predictions are information, not financial advice.</span>
        <span>Picks are made by AI models and human tipsters. AI tipsters are labelled.</span>
      </div>
    </footer>

    <nav v-if="!minimalChrome" class="bt-tabbar" aria-label="Quick navigation">
      <RouterLink to="/"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.5 12 4l8 6.5V20h-5.5v-6h-5v6H4z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>Home</RouterLink>
      <RouterLink to="/matches"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="m12 7.5 3.5 2.6-1.3 4.1H9.8L8.5 10.1z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>Matches</RouterLink>
      <RouterLink to="/picks"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h14v4a2.5 2.5 0 0 0 0 5v5H5v-5a2.5 2.5 0 0 0 0-5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 8v8" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2 2"/></svg>Tips</RouterLink>
      <RouterLink to="/tipsters"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>Tipsters</RouterLink>
      <button type="button" :class="{ 'is-active': sheetOpen }" :aria-expanded="sheetOpen" @click="sheetOpen = true"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>More</button>
    </nav>

    <template v-if="sheetOpen">
      <div class="bt-sheet-backdrop" @click="sheetOpen = false"></div>
      <div class="bt-sheet" role="dialog" aria-label="More pages" @click="onSheetClick">
        <div class="bt-sheet-grip"></div>
        <template v-for="menu in menus" :key="menu.key">
          <h4>{{ menu.label }}</h4>
          <div class="bt-sheet-grid"><RouterLink v-for="item in menu.items" :key="item.to" :to="item.to">{{ item.label }}</RouterLink></div>
        </template>
        <h4>Account</h4>
        <div class="bt-sheet-grid">
          <RouterLink to="/premium-features">Premium</RouterLink>
          <RouterLink v-if="auth.isLoggedIn" :to="auth.isTipster ? '/tipster-dashboard' : '/dashboard'">My dashboard</RouterLink>
          <RouterLink v-if="auth.isLoggedIn" to="/my-bets">My bets</RouterLink>
          <RouterLink to="/faq">FAQ</RouterLink>
          <RouterLink to="/how-to-use">How to use</RouterLink>
        </div>
        <div v-if="!auth.isLoggedIn && !auth.pending" class="bt-sheet-auth"><RouterLink to="/login" class="ghost">Log in</RouterLink><RouterLink to="/signup" class="btn">Sign up</RouterLink></div>
        <div v-else class="bt-sheet-auth"><button type="button" class="ghost" @click="handleLogout">Log out</button></div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router';
import { useAuth } from './stores/auth';
import NotificationBell from './components/NotificationBell.vue';
import BrandedConfirmModal from './components/BrandedConfirmModal.vue';
import BrandedToast from './components/BrandedToast.vue';
import BetSlip from './components/BetSlip.vue';
import { useSafety } from './stores/safety';
import { socialLinks } from './config/socialLinks';
import { useChannels } from './composables/channels';
import { autoEnablePush } from './composables/push';

const auth = useAuth();
const route = useRoute();
const safety = useSafety();
// Pages that show picks are replaced by a break screen while a self-set break runs.
const PICK_PAGES = /^\/(picks|predictions|bet-of-the-day|acca-tips|over-2-5-tips|btts-tips|corners-tips|double-chance-tips|sports\/|tipster-predictions)/;
const breakBlocks = computed(() => safety.onBreak && PICK_PAGES.test(route.path));
const breakEnds = computed(() => safety.breakUntil ? new Date(safety.breakUntil).toLocaleString(undefined, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '');
watch(() => auth.isLoggedIn, (v) => { if (v) { safety.refresh(); void autoEnablePush(); } else safety.reset(); }, { immediate: true });
const router = useRouter();
const year = new Date().getFullYear();
const channels = useChannels();
const social = computed(() => Object.entries(socialLinks).map(([k, href]) => ({ label: k[0].toUpperCase() + k.slice(1), href: k === 'telegram' && channels.value?.telegram ? channels.value.telegram : href })));

const menus = [
  { key: 'tips', label: 'Tips', items: [
    { to: '/picks', label: 'Latest tips', hint: 'Today and this week' },
    { to: '/predictions', label: 'All predictions' },
    { to: '/bet-of-the-day', label: 'Bet of the Day' },
    { to: '/acca-tips', label: 'Accumulators' },
    { to: '/over-2-5-tips', label: 'Over 2.5 goals' },
    { to: '/btts-tips', label: 'Both teams to score' },
    { to: '/results', label: 'Our results', hint: 'Profit, win rate and every settled pick' },
    { to: '/history', label: 'Results history' }
  ] },
  { key: 'sports', label: 'Sports', items: [
    { to: '/picks', label: 'Football' },
    { to: '/sports/nba', label: 'NBA' },
    { to: '/sports/nfl', label: 'NFL' },
    { to: '/sports/mlb', label: 'MLB' },
    { to: '/sports/nhl', label: 'NHL' },
    { to: '/sports/tennis', label: 'Tennis' },
    { to: '/sports/mma', label: 'UFC' }
  ] },
  { key: 'tipsters', label: 'Tipsters', items: [
    { to: '/tipsters', label: 'All tipsters', hint: 'Human and AI, tracked the same way' },
    { to: '/tipster-rankings', label: 'Monthly rankings' },
    { to: '/tipster-signup', label: 'Become a tipster' }
  ] },
  { key: 'research', label: 'Research', items: [
    { to: '/dropping-odds', label: 'Dropping odds' },
    { to: '/prediction-trends', label: 'Prediction trends' },
    { to: '/double-chance-tips', label: 'Double chance' },
    { to: '/corners-tips', label: 'Corners' }
  ] }
];

const isDark = ref(false);
function applyTheme(dark: boolean) {
  isDark.value = dark;
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  try { localStorage.setItem('bratips-theme', dark ? 'dark' : 'light'); } catch { /* storage unavailable */ }
}
function toggleTheme() { applyTheme(!isDark.value); }
onMounted(() => {
  let saved: string | null = null;
  try { saved = localStorage.getItem('bratips-theme'); } catch { /* storage unavailable */ }
  applyTheme(saved ? saved === 'dark' : window.matchMedia?.('(prefers-color-scheme: dark)').matches);
});

const accountOpen = ref(false);
const sheetOpen = ref(false);
const openMenu = ref<string | null>(null);
const desktopNavEl = ref<HTMLElement | null>(null);
const accountEl = ref<HTMLElement | null>(null);
function toggleMenu(name: string) { openMenu.value = openMenu.value === name ? null : name; }
function closeMenu() { openMenu.value = null; }
function onSheetClick(e: MouseEvent) { if ((e.target as HTMLElement).closest('a')) sheetOpen.value = false; }

function handleLogout() { sheetOpen.value = false; accountOpen.value = false; auth.logout(); router.push({ path: '/login', query: { redirect: route.fullPath } }); }
function handleSessionExpired() { if (!auth.isLoggedIn) return; auth.user = null; router.push({ path: '/login', query: { redirect: route.fullPath } }); }
function onDocClick(e: MouseEvent) {
  const t = e.target as Node;
  if (openMenu.value && desktopNavEl.value && !desktopNavEl.value.contains(t)) closeMenu();
  if (accountOpen.value && accountEl.value && !accountEl.value.contains(t)) accountOpen.value = false;
}
function onKeydown(e: KeyboardEvent) { if (e.key === 'Escape') { closeMenu(); accountOpen.value = false; sheetOpen.value = false; } }
onMounted(() => { document.addEventListener('click', onDocClick); document.addEventListener('keydown', onKeydown); window.addEventListener('bratips:session-expired', handleSessionExpired); });
onUnmounted(() => { document.removeEventListener('click', onDocClick); document.removeEventListener('keydown', onKeydown); window.removeEventListener('bratips:session-expired', handleSessionExpired); });

watch(() => route.fullPath, () => { closeMenu(); accountOpen.value = false; sheetOpen.value = false; });
const minimalChrome = computed(() => ['/login', '/signup', '/tipster-signup'].includes(route.path));
</script>
