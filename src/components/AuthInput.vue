<template>
  <div class="ax-field" :class="{ 'ax-bad': invalid }">
    <div class="ax-label-row"><label :for="id">{{ label }}</label><slot name="hint" /></div>
    <div class="ax-input">
      <svg class="ax-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <template v-if="icon === 'mail'"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 8 8 6 8-6" /></template>
        <template v-else-if="icon === 'lock'"><rect x="5" y="11" width="14" height="9" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></template>
        <template v-else-if="icon === 'user'"><circle cx="12" cy="8" r="3.6" /><path d="M5 20c.8-3.6 3.6-5.4 7-5.4s6.2 1.8 7 5.4" /></template>
        <template v-else-if="icon === 'at'"><circle cx="12" cy="12" r="3.4" /><path d="M15.4 12v1.2a2.4 2.4 0 0 0 4.8 0V12a8.2 8.2 0 1 0-3.2 6.5" /></template>
        <template v-else-if="icon === 'pin'"><path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 0 0-13 0C5.5 15.4 12 21 12 21z" /><circle cx="12" cy="10" r="2.4" /></template>
        <template v-else-if="icon === 'star'"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z" /></template>
        <template v-else><circle cx="12" cy="12" r="8" /></template>
      </svg>
      <input :id="id" v-bind="$attrs" :value="modelValue" :type="reveal && show ? 'text' : type" @input="onInput" />
      <button v-if="reveal" type="button" class="ax-eye" :aria-label="show ? 'Hide password' : 'Show password'" @click="show = !show">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="2.8" /><path v-if="show" d="M4 20 20 4" /></svg>
      </button>
    </div>
    <small v-if="help" class="ax-help">{{ help }}</small>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{ modelValue: string | number; label: string; icon?: string; type?: string; reveal?: boolean; help?: string; invalid?: boolean }>(), { icon: 'dot', type: 'text' })
const emit = defineEmits<{ (e: 'update:modelValue', v: string | number): void }>()
const id = `ax-${Math.random().toString(36).slice(2, 8)}`
const show = ref(false)
function onInput(e: Event) {
  const v = (e.target as HTMLInputElement).value
  emit('update:modelValue', props.type === 'number' ? (v === '' ? '' : Number(v)) : v)
}
</script>
