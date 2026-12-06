import { computed, ref, watch, type Ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

/** Keeps ?page=N in the URL so back/forward and shared links land on the same page. */
export function usePageQuery(key = 'page') {
  const route = useRoute();
  const router = useRouter();
  const page = computed<number>({
    get: () => Math.max(1, Number(route.query[key]) || 1),
    set: (value) => {
      const query = { ...route.query, [key]: value > 1 ? String(value) : undefined };
      router.push({ query });
    }
  });
  return page;
}

/** Scrolls the start of a list into view after a page change (below the sticky header). */
export function scrollToList(el?: HTMLElement | null) {
  const target = el || document.getElementById('main');
  if (!target) return;
  const top = target.getBoundingClientRect().top + window.scrollY - 80;
  window.scrollTo({ top: Math.max(0, top), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

/** Client-side paging for lists that are already fully loaded. */
export function useClientPaging<T>(list: Ref<T[]>, perPage = 20, key = 'page') {
  const page = usePageQuery(key);
  const total = computed(() => list.value.length);
  const pages = computed(() => Math.max(1, Math.ceil(total.value / perPage)));
  const current = computed(() => Math.min(page.value, pages.value));
  const items = computed(() => list.value.slice((current.value - 1) * perPage, current.value * perPage));
  const anchor = ref<HTMLElement | null>(null);
  function setPage(p: number) { page.value = p; scrollToList(anchor.value); }
  // When filters shrink the list, fall back to the last available page.
  watch(pages, (n) => { if (page.value > n) page.value = n; });
  return { page: current, pages, total, items, perPage, setPage, anchor };
}
