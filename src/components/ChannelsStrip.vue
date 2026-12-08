<template>
  <section v-if="ch && (ch.telegram || ch.whatsapp)" class="wrap bt-section chs" aria-label="Join our channels">
    <div class="chs-box">
      <div><b>Join the BraTipsters community</b><span>Free tips, goals and results the moment they happen.</span></div>
      <div class="chs-btns">
        <a v-if="ch.telegram" class="tg" :href="ch.telegram" target="_blank" rel="noopener noreferrer"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.5 3.3 2.8 10.5c-1.3.5-1.3 1.2-.2 1.5l4.8 1.5 1.9 5.8c.2.6.1.8.7.8.5 0 .7-.2 1-.5l2.3-2.3 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.8c.3-1.3-.5-1.9-1.4-1.4ZM8.5 13l9.6-6c.5-.3.9-.1.5.2l-7.8 7.1-.3 3.3-2-4.6Z"/></svg>Join on Telegram</a>
        <a v-if="ch.whatsapp" class="wa" :href="ch.whatsapp" target="_blank" rel="noopener noreferrer">Follow on WhatsApp</a>
      </div>
    </div>
  </section>
</template>
<script setup lang="ts">
import { useChannels } from '../composables/channels'
const ch = useChannels()
</script>
<style scoped>
.chs-box { display: flex; flex-wrap: wrap; gap: 14px; justify-content: space-between; align-items: center; border-radius: 16px; padding: 16px 18px; color: #fff; background: radial-gradient(120% 160% at 0% 0%, #1d3358 0%, #0e1a30 60%); border: 1px solid rgba(232, 36, 92, .45); }
.chs-box div:first-child { display: grid; gap: 2px; } .chs-box b { font-size: 16px; } .chs-box span { color: rgba(255,255,255,.75); font-size: 14px; }
.chs-btns { display: flex; gap: 8px; flex-wrap: wrap; } .chs-btns a { display: inline-flex; align-items: center; gap: 8px; color: #fff; text-decoration: none; font-weight: 700; font-size: 14px; padding: 10px 16px; border-radius: 10px; } .tg { background: #229ed9; } .wa { background: #25a244; }
</style>
