<template>
  <section v-if="ch && (ch.telegram || ch.whatsapp)" class="wrap bt-section chs" aria-label="Join our channels">
    <div class="chs-box">
      <div><b>Get today's tips on your phone</b><span>Free match-day updates, goals and results.</span></div>
      <div class="chs-btns"><a v-if="ch.telegram" class="tg" :href="ch.telegram" target="_blank" rel="noopener noreferrer">Join on Telegram</a><a v-if="ch.whatsapp" class="wa" :href="ch.whatsapp" target="_blank" rel="noopener noreferrer">Follow on WhatsApp</a></div>
    </div>
  </section>
</template>
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { api } from '../services/api'
const ch = ref<any>(null)
onMounted(async () => { try { ch.value = (await api.get('/channels')).data } catch { /* optional */ } })
</script>
<style scoped>
.chs-box { display: flex; flex-wrap: wrap; gap: 14px; justify-content: space-between; align-items: center; border: 1px solid var(--line); border-radius: 16px; padding: 16px 18px; background: var(--paper); } .chs-box div:first-child { display: grid; } .chs-box span { color: var(--muted); font-size: 14px; }
.chs-btns { display: flex; gap: 8px; flex-wrap: wrap; } .chs-btns a { color: #fff; text-decoration: none; font-weight: 700; font-size: 14px; padding: 10px 16px; border-radius: 10px; } .tg { background: #229ed9; } .wa { background: #25a244; }
</style>
