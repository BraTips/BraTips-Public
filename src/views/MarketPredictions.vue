<template>
  <div class="pro-page">
    <div class="wrap">
      <header class="bt-page-head">
        <div><h1>{{ meta.title }}</h1><p>{{ meta.description }}</p></div>
        <nav class="bt-segment" aria-label="Markets">
          <RouterLink v-for="m in markets" :key="m.to" :to="m.to" :class="{ active: route.path === m.to }">{{ m.label }}</RouterLink>
        </nav>
      </header>

      <div ref="anchor" class="bt-list" aria-live="polite">
        <template v-if="loading"><div v-for="i in 8" :key="i" class="bt-row"><span class="bt-skel" style="width:40px"></span><span class="bt-skel" style="width:60%"></span><span class="bt-skel" style="width:70%"></span><span class="bt-skel" style="width:40px"></span></div></template>
        <div v-else-if="error" class="bt-empty"><b>Couldn't load these tips</b>{{ error }} <button class="ghost" type="button" style="margin-top:12px" @click="load">Try again</button></div>
        <template v-else>
          <PickRow v-for="p in rows" :key="p._id" :p="p" />
          <div v-if="!rows.length" class="bt-empty"><b>No {{ meta.title.toLowerCase() }} right now</b>New picks in this market appear here as the models publish them.</div>
        </template>
      </div>
      <Pagination :page="page" :pages="pages" :total="total" :per-page="perPage" @change="goPage" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { api } from '../services/api';
import PickRow from '../components/PickRow.vue';
import Pagination from '../components/Pagination.vue';
import { scrollToList } from '../composables/pagination';

const props = defineProps<{ market: string }>();
const route = useRoute(), router = useRouter();
const perPage = 20;
const META: Record<string, { title: string; description: string }> = {
  'over-2-5': { title: 'Over 2.5 goals', description: 'Matches our models expect to finish with three or more goals.' },
  btts: { title: 'Both teams to score', description: 'Games where both sides are expected to find the net.' },
  corners: { title: 'Corners', description: 'Corner-market picks from available prices and model signals.' },
  'double-chance': { title: 'Double chance', description: '1X, X2 and 12 picks for a safer read of the result.' }
};
const markets = [
  { to: '/over-2-5-tips', label: 'Over 2.5' }, { to: '/btts-tips', label: 'BTTS' },
  { to: '/double-chance-tips', label: 'Double chance' }, { to: '/corners-tips', label: 'Corners' }
];
const meta = computed(() => META[props.market] || { title: 'Market tips', description: 'Picks for this market.' });
const page = computed(() => Math.max(1, Number(route.query.page) || 1));
const rows = ref<any[]>([]), total = ref(0), pages = ref(1), loading = ref(true), error = ref('');
const anchor = ref<HTMLElement | null>(null);

function goPage(p: number) { router.push({ query: { ...route.query, page: p > 1 ? String(p) : undefined } }); scrollToList(anchor.value); }
async function load() {
  loading.value = true; error.value = '';
  try {
    const q = new URLSearchParams({ limit: String(perPage), page: String(page.value), market: props.market });
    const r = await api.get(`/predictions?${q.toString()}`);
    rows.value = r.data || []; total.value = Number(r.pagination?.total || 0); pages.value = Math.max(1, Number(r.pagination?.pages || 1));
  } catch (e: any) { error.value = e?.message || 'Please check your connection and try again.'; }
  finally { loading.value = false; }
}
watch(() => [props.market, route.query.page], load, { immediate: true });
</script>
