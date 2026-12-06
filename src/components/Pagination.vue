<template>
  <nav v-if="pages > 1 || (total && showInfo)" class="bt-pager" aria-label="Pagination">
    <p v-if="total" class="bt-pager-info">Showing <b>{{ from }}–{{ to }}</b> of <b>{{ total }}</b></p>
    <div v-if="pages > 1" class="bt-pager-controls">
      <button type="button" :disabled="page <= 1" aria-label="Previous page" @click="go(page - 1)">
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M8.5 3 4.5 7l4 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <span class="sr-only">Previous</span>
      </button>
      <template v-for="item in items" :key="String(item)">
        <span v-if="item === 'gap-l' || item === 'gap-r'" class="gap" aria-hidden="true">…</span>
        <button v-else type="button" class="pg-num" :aria-current="item === page ? 'page' : undefined" :aria-label="`Page ${item}`" @click="go(item as number)">{{ item }}</button>
      </template>
      <button type="button" :disabled="page >= pages" aria-label="Next page" @click="go(page + 1)">
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M5.5 3 9.5 7l-4 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <span class="sr-only">Next</span>
      </button>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(defineProps<{ page: number; pages: number; total?: number; perPage?: number; showInfo?: boolean }>(), { showInfo: true });
const emit = defineEmits<{ change: [page: number] }>();

const from = computed(() => (props.total ? (props.page - 1) * (props.perPage || 20) + 1 : 0));
const to = computed(() => Math.min(props.total || 0, props.page * (props.perPage || 20)));

/** First, last, current ±1, with gaps: 1 … 4 5 6 … 12 */
const items = computed<(number | 'gap-l' | 'gap-r')[]>(() => {
  const { page, pages } = props;
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const out: (number | 'gap-l' | 'gap-r')[] = [1];
  const start = Math.max(2, page - 1), end = Math.min(pages - 1, page + 1);
  if (start > 2) out.push('gap-l');
  for (let i = start; i <= end; i++) out.push(i);
  if (end < pages - 1) out.push('gap-r');
  out.push(pages);
  return out;
});

function go(p: number) {
  if (p < 1 || p > props.pages || p === props.page) return;
  emit('change', p);
}
</script>
