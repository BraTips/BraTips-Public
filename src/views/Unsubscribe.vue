<template>
  <div class="pro-page">
    <div class="wrap unsub">
      <div class="pro-panel">
        <h1>{{ state === 'done' ? 'You\'re unsubscribed' : state === 'error' ? 'Link not valid' : 'Unsubscribing…' }}</h1>
        <p v-if="state === 'done'">You won't get the morning email any more. You can turn it back on from your dashboard at any time.</p>
        <p v-else-if="state === 'error'">{{ error }} You can also turn the morning email off from your dashboard.</p>
        <RouterLink to="/" class="btn">Back to BraTipsters</RouterLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { api } from '../services/api';

const route = useRoute();
const state = ref<'working' | 'done' | 'error'>('working'), error = ref('');
onMounted(async () => {
  try { await api.post('/unsubscribe', { u: String(route.query.u || ''), t: String(route.query.t || '') }); state.value = 'done'; }
  catch (e: any) { error.value = e?.message || 'This unsubscribe link has expired or was changed.'; state.value = 'error'; }
});
</script>

<style scoped>
.unsub { max-width: 560px; padding-top: 48px; }
.unsub .pro-panel { padding: 28px; }
.unsub p { color: var(--muted); margin: 0 0 18px; }
</style>
