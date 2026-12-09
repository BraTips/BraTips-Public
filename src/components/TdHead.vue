<template>
  <header class="tx-head">
    <div class="tx-head-copy">
      <span class="tx-eyebrow">{{ eyebrow }}</span>
      <h1>{{ title }}</h1>
      <p v-if="text">{{ text }}</p>
    </div>
    <div v-if="$slots.default" class="tx-head-actions"><slot /></div>
  </header>
</template>
<script setup lang="ts">
import '../tipster-ui.css'
defineProps<{ eyebrow: string; title: string; text?: string }>()
</script>
