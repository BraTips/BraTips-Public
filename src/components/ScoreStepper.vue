<template>
  <div class="ss" role="group" :aria-label="label">
    <button type="button" :disabled="disabled || modelValue <= 0" :aria-label="`Decrease ${label}`" @click="$emit('update:modelValue', modelValue - 1)">−</button>
    <output class="num" aria-live="polite">{{ modelValue }}</output>
    <button type="button" :disabled="disabled || modelValue >= 20" :aria-label="`Increase ${label}`" @click="$emit('update:modelValue', modelValue + 1)">+</button>
  </div>
</template>
<script setup lang="ts">
defineProps<{ modelValue: number; label: string; disabled?: boolean }>()
defineEmits<{ (e: 'update:modelValue', v: number): void }>()
</script>
<style scoped>
.ss { display: inline-flex; align-items: center; border: 1px solid var(--line); border-radius: 10px; overflow: hidden; background: var(--paper); }
.ss button { width: 34px; height: 36px; border: 0; background: transparent; font: 700 18px var(--font-body); color: var(--ink); cursor: pointer; }
.ss button:disabled { opacity: .35; cursor: default; } .ss button:hover:not(:disabled) { background: var(--line); }
.ss output { min-width: 30px; text-align: center; font-weight: 800; font-size: 17px; }
</style>
