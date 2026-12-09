<script setup lang="ts">
/**
 * Navigation shared by the Member and Tipster dashboards.
 *  - Desktop: a sticky, grouped sidebar with icons.
 *  - Phone/tablet: a top bar showing the current page plus a Menu button that opens the same
 *    links as a slide-in drawer (big tap targets, closes on navigation, Esc or tapping outside).
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';

export type NavItem = { label: string; to: string; icon: string; exact?: boolean };
export type NavGroup = { label?: string; items: NavItem[] };

const props = defineProps<{ eyebrow: string; title: string; groups: NavGroup[] }>();
const route = useRoute();
const open = ref(false);
const pillsEl = ref<HTMLElement | null>(null);
const flat = computed(() => props.groups.flatMap((g) => g.items));

const ICONS: Record<string, string[]> = {
  home: ['M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 'M9 22V12h6v10'],
  star: ['M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z'],
  bookmark: ['M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z'],
  users: ['M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M23 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75'],
  clock: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 6v6l4 2'],
  card: ['M3 5h18a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', 'M1 10h22'],
  flag: ['M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z', 'M4 22v-7'],
  sliders: ['M4 21v-7', 'M4 10V3', 'M12 21v-9', 'M12 8V3', 'M20 21v-5', 'M20 12V3', 'M1 14h6', 'M9 8h6', 'M17 16h6'],
  bell: ['M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9', 'M13.73 21a2 2 0 0 1-3.46 0'],
  plus: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 8v8', 'M8 12h8'],
  list: ['M8 6h13', 'M8 12h13', 'M8 18h13', 'M3 6h.01', 'M3 12h.01', 'M3 18h.01'],
  check: ['M22 11.08V12a10 10 0 1 1-5.93-9.14', 'M22 4L12 14.01l-3-3'],
  chart: ['M12 20V10', 'M18 20V4', 'M6 20v-4'],
  dollar: ['M12 1v22', 'M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6'],
  download: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'M7 10l5 5 5-5', 'M12 15V3'],
  user: ['M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2', 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'],
  menu: ['M3 12h18', 'M3 6h18', 'M3 18h18'],
  close: ['M18 6L6 18', 'M6 6l12 12'],
  back: ['M19 12H5', 'M12 19l-7-7 7-7'],
  chevron: ['M6 9l6 6 6-6']
};

const trim = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p);
function isOn(item: NavItem) {
  const path = trim(route.path), to = trim(item.to);
  return item.exact ? path === to : path === to || path.startsWith(to + '/');
}
const current = computed(() => {
  const all = props.groups.flatMap((g) => g.items).filter(isOn);
  return all.sort((a, b) => b.to.length - a.to.length)[0];
});

function onKey(e: KeyboardEvent) { if (e.key === 'Escape') open.value = false; }
watch(open, (v) => {
  document.body.style.overflow = v ? 'hidden' : '';
  if (v) window.addEventListener('keydown', onKey); else window.removeEventListener('keydown', onKey);
});
watch(() => route.fullPath, () => { open.value = false; nextTick(() => pillsEl.value?.querySelector('[data-on="1"]')?.scrollIntoView({ inline: 'center', block: 'nearest' })); });
onMounted(() => nextTick(() => pillsEl.value?.querySelector('[data-on="1"]')?.scrollIntoView({ inline: 'center', block: 'nearest' })));
onBeforeUnmount(() => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey); });
</script>

<template>
  <div class="dn">
    <!-- Phone / tablet top bar -->
    <div class="dn-bar">
      <button type="button" class="dn-menu" :aria-expanded="open" aria-controls="dn-drawer" @click="open = true">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path v-for="d in ICONS.menu" :key="d" :d="d" /></svg>
        <span>Menu</span>
      </button>
      <div class="dn-current">
        <small>{{ eyebrow }} {{ title }}</small>
        <b>{{ current?.label || title }}</b>
      </div>
      <slot name="extra" />
    </div>

    <!-- Phone / tablet: every section one swipe away -->
    <nav ref="pillsEl" class="dn-pills" aria-label="Sections">
      <RouterLink v-for="it in flat" :key="it.to" :to="it.to" :class="{ on: current?.to === it.to }" :data-on="current?.to === it.to ? '1' : null">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path v-for="d in ICONS[it.icon] || []" :key="d" :d="d" /></svg>{{ it.label }}
      </RouterLink>
    </nav>

    <div v-if="open" class="dn-backdrop" @click="open = false"></div>

    <aside id="dn-drawer" :class="['dn-side', { open }]" aria-label="Dashboard navigation">
      <div class="dn-head">
        <div class="dn-brand"><small>{{ eyebrow }}</small><b>{{ title }}</b></div>
        <slot name="extra" />
        <button type="button" class="dn-close" aria-label="Close menu" @click="open = false">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path v-for="d in ICONS.close" :key="d" :d="d" /></svg>
        </button>
      </div>

      <nav class="dn-scroll">
        <div v-for="(g, gi) in groups" :key="gi" class="dn-group">
          <p v-if="g.label" class="dn-label">{{ g.label }}</p>
          <RouterLink v-for="item in g.items" :key="item.to" :to="item.to" :class="['dn-link', { active: isOn(item) }]" :aria-current="isOn(item) ? 'page' : undefined">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path v-for="d in ICONS[item.icon]" :key="d" :d="d" /></svg>
            <span>{{ item.label }}</span>
          </RouterLink>
        </div>
      </nav>

      <RouterLink to="/" class="dn-link dn-back">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path v-for="d in ICONS.back" :key="d" :d="d" /></svg>
        <span>Back to site</span>
      </RouterLink>
    </aside>
  </div>
</template>

<style scoped>
.dn{display:contents}
svg{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}

/* ---- desktop: sticky sidebar ---- */
.dn-side{position:sticky;top:calc(var(--header-h,64px) + 16px);align-self:start;display:flex;flex-direction:column;gap:6px;max-height:calc(100vh - var(--header-h,64px) - 32px);padding:14px;border:1px solid var(--line);border-radius:16px;background:var(--surface);box-shadow:var(--shadow-panel)}
.dn-head{display:flex;align-items:center;gap:8px;padding:6px 8px 10px;border-bottom:1px solid var(--line-soft)}
.dn-brand{flex:1;display:grid;gap:1px}.dn-brand small{font-size:10.5px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--muted)}
.dn-brand b{font-size:17px;color:var(--ink);font-family:var(--font-display);letter-spacing:.02em}
.dn-scroll{display:grid;gap:14px;overflow-y:auto;padding:6px 0;overscroll-behavior:contain}
.dn-group{display:grid;gap:2px}
.dn-label{margin:0;padding:4px 10px;font-size:10.5px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
.dn-link{position:relative;display:flex;align-items:center;gap:11px;min-height:40px;padding:8px 12px;border-radius:10px;color:var(--ink);font-weight:600;font-size:14px;text-decoration:none;transition:background .15s,color .15s}
.dn-link svg{color:var(--muted)}
.dn-link:hover{background:var(--surface-2)}
.dn-link.active{background:color-mix(in srgb,var(--signal) 10%,transparent);color:var(--signal-ink)}
.dn-link.active svg{color:var(--signal)}
.dn-link.active::before{content:'';position:absolute;left:-14px;top:9px;bottom:9px;width:3px;border-radius:0 3px 3px 0;background:var(--signal)}
.dn-link:focus-visible,.dn-menu:focus-visible,.dn-close:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.dn-back{margin-top:4px;border-top:1px solid var(--line-soft);border-radius:0 0 10px 10px;padding-top:12px;color:var(--muted)}

.dn-bar,.dn-backdrop,.dn-close,.dn-pills{display:none}

/* ---- phone / tablet: top bar + slide-in drawer ---- */
@media (max-width:900px){
  .dn{display:contents}
  .dn-bar{position:static!important}
  .dn-pills{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;position:sticky;top:var(--header-h,64px);z-index:29;margin:-6px -2px 14px;padding:8px 2px;background:var(--paper,var(--surface-2))}
  .dn-pills::-webkit-scrollbar{display:none}
  .dn-pills a{flex:none;display:flex;align-items:center;gap:7px;padding:9px 14px;border-radius:99px;border:1px solid var(--line);background:var(--surface);color:var(--muted);font-size:14px;font-weight:700;white-space:nowrap}
  .dn-pills a svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
  .dn-pills a.on{background:var(--ink);border-color:var(--ink);color:var(--surface)}
  [data-theme=dark] .dn-pills a.on{background:var(--signal);border-color:var(--signal);color:#fff}
  .dn-bar{display:flex;align-items:center;gap:12px;position:sticky;top:var(--header-h,64px);z-index:30;margin:0 0 14px;padding:10px 12px;border:1px solid var(--line);border-radius:14px;background:var(--surface);box-shadow:var(--shadow-panel)}
  .dn-menu{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 14px;border:1px solid var(--line);border-radius:10px;background:var(--surface-2);color:var(--ink);font-weight:700;font-size:14px;cursor:pointer}
  .dn-current{flex:1;min-width:0;display:grid}.dn-current small{font-size:10.5px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dn-current b{font-size:16px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dn-backdrop{display:block;position:fixed;inset:0;z-index:300;background:rgba(8,17,34,.5)}
  .dn-side{position:fixed;top:0;bottom:0;left:0;z-index:310;width:min(86vw,320px);max-height:none;border-radius:0 18px 18px 0;padding:14px;transform:translateX(-105%);visibility:hidden;transition:transform .22s ease,visibility 0s linear .22s;box-shadow:none}
  .dn-side.open{transform:none;visibility:visible;transition:transform .22s ease;box-shadow:0 0 40px rgba(8,17,34,.35)}
  .dn-scroll{flex:1}
  .dn-close{display:inline-grid;place-items:center;width:38px;height:38px;border:1px solid var(--line);border-radius:10px;background:var(--surface-2);color:var(--ink);cursor:pointer}
  .dn-link{min-height:46px;font-size:15px}
  .dn-link.active::before{left:-14px}
  .dn-head :deep(.notif-wrap){display:none}
}
@media (prefers-reduced-motion:reduce){.dn-side{transition:none}}
</style>
