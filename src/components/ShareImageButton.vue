<template>
  <button type="button" class="ghost share-img-btn" :disabled="busy" @click.stop.prevent="go">
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="9" cy="10" r="1.8" fill="currentColor"/><path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>
    {{ busy ? 'Making image…' : label }}
  </button>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { shareCardImage, type ShareCard } from '../utils/shareImage';
import { useToast } from '../composables/feedback';

const props = withDefaults(defineProps<{ card: ShareCard; link?: string; label?: string }>(), { label: 'Share image' });
const busy = ref(false);
const { show: toast } = useToast();
async function go() {
  busy.value = true;
  try {
    const r = await shareCardImage(props.card, props.link ? new URL(props.link, location.origin).toString() : location.href);
    if (r === 'downloaded') toast('Image saved. Post it to your WhatsApp status or socials.', 'success', 'Share image');
  } catch { toast('The image could not be created on this device.', 'error', 'Share image'); }
  finally { busy.value = false; }
}
</script>

<style scoped>
.share-img-btn { min-height: 38px; padding: 0 14px; font-size: 13.5px; }
</style>
