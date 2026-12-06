<template>
  <span v-if="isAi" class="ai-tipster-badge" title="This tipster is run by the BraTipsters AI. Its record is tracked like any tipster's; it does not receive cash rewards.">AI TIPSTER</span>
</template>
<script setup lang="ts">defineProps<{ isAi?: boolean }>();</script>
<style scoped>.ai-tipster-badge{display:inline-block;margin-left:6px;background:#17243b;color:#fff;border-radius:6px;padding:2px 6px;font-size:9px;font-weight:900;letter-spacing:.04em;vertical-align:middle}</style>
