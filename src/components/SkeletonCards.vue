<script setup lang="ts">
/** Quiet placeholder shapes shown while data loads, instead of a "Loading…" message. */
withDefaults(defineProps<{ count?: number; variant?: 'cards' | 'list' | 'detail' }>(), { count: 6, variant: 'cards' });
</script>

<template>
  <template v-if="variant === 'cards'">
    <div v-for="i in count" :key="i" class="sk-card" aria-hidden="true">
      <div class="sk-row"><span class="bt-skel" style="width:38%"></span><span class="bt-skel" style="width:16%"></span></div>
      <div class="sk-team"><span class="bt-skel sk-logo"></span><span class="bt-skel" style="width:52%"></span></div>
      <div class="sk-team"><span class="bt-skel sk-logo"></span><span class="bt-skel" style="width:44%"></span></div>
      <span class="bt-skel" style="width:90%;height:8px"></span>
      <span class="bt-skel" style="width:60%"></span>
    </div>
  </template>
  <div v-else-if="variant === 'list'" class="sk-list" aria-hidden="true">
    <div v-for="i in count" :key="i" class="sk-line"><span class="bt-skel sk-logo"></span><span class="bt-skel" :style="{ width: 40 + ((i * 17) % 35) + '%' }"></span><span class="bt-skel" style="width:60px;margin-left:auto"></span></div>
  </div>
  <div v-else class="sk-detail" aria-hidden="true">
    <span class="bt-skel" style="width:34%;height:12px"></span>
    <span class="bt-skel" style="width:70%;height:30px"></span>
    <div class="sk-team"><span class="bt-skel sk-logo"></span><span class="bt-skel" style="width:30%"></span><span class="bt-skel sk-logo" style="margin-left:auto"></span><span class="bt-skel" style="width:30%"></span></div>
    <span class="bt-skel" style="width:100%;height:90px"></span>
    <span class="bt-skel" style="width:88%"></span><span class="bt-skel" style="width:76%"></span>
  </div>
</template>

<style scoped>
.sk-card,.sk-detail,.sk-list{display:grid;gap:12px;padding:16px;border:1px solid var(--line);border-radius:16px;background:var(--surface);box-shadow:var(--shadow-panel)}
.sk-list{gap:6px;padding:8px}
.sk-row,.sk-team,.sk-line{display:flex;align-items:center;gap:10px}
.sk-line{padding:10px 8px}
.sk-card .sk-team{padding:8px 10px;border-radius:12px;background:var(--surface-2)}
.sk-logo{width:32px;height:32px;border-radius:50%;flex:none}
</style>
