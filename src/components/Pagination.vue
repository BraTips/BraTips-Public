<template>
  <nav v-if="pages > 1" class="bt-pagination" aria-label="Pagination">
    <button type="button" :disabled="page <= 1" @click="$emit('change', page - 1)">←</button>
    <button v-for="p in visiblePages" :key="p" type="button" :class="{active:p===page}" @click="$emit('change', p)">{{ p }}</button>
    <button type="button" :disabled="page >= pages" @click="$emit('change', page + 1)">→</button>
  </nav>
</template>
<script setup lang="ts">
import {computed} from 'vue';
const props=defineProps<{page:number,pages:number}>();defineEmits<{change:[page:number]}>();
const visiblePages=computed(()=>{const out:number[]=[];const start=Math.max(1,props.page-2),end=Math.min(props.pages,start+4);for(let i=start;i<=end;i++)out.push(i);return out});
</script>
<style scoped>
.bt-pagination{display:flex;justify-content:center;align-items:center;gap:7px;margin:28px 0 8px}.bt-pagination button{min-width:38px;height:38px;border:1px solid #dfe5ed;background:#fff;border-radius:10px;font-weight:800;cursor:pointer}.bt-pagination button.active{background:#ed275f;color:#fff;border-color:#ed275f}.bt-pagination button:disabled{opacity:.4;cursor:not-allowed}
</style>
