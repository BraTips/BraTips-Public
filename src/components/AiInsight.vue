<template>
  <div v-if="prediction?.aiControlled && !prediction?.locked" class="ai-insight">
    <div class="ai-insight-head">
      <span class="ai-badge">AI ANALYST</span>
      <small>Selected by AI from live form, odds movement and model data</small>
    </div>
    <ul v-if="prediction.keyFactors?.length" class="ai-factors">
      <li v-for="factor in prediction.keyFactors" :key="factor">{{ factor }}</li>
    </ul>
    <div v-if="prediction.aiReview?.verdict" :class="['ai-review', prediction.aiReview.verdict]">
      <b>{{ prediction.aiReview.verdict === 'caution' ? 'Lineup check: caution' : 'Lineup check: confirmed' }}</b>
      <span>{{ prediction.aiReview.note }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ prediction: any }>();
</script>

<style scoped>
.ai-insight{margin-top:14px;padding:14px;border:1px solid #e3e8f0;border-radius:12px;background:#f8fafc}
.ai-insight-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.ai-insight-head small{color:var(--muted,#6b778c);font-size:11px}
.ai-badge{background:#17243b;color:#fff;border-radius:6px;padding:3px 8px;font-size:10px;font-weight:900;letter-spacing:.04em}
.ai-factors{margin:10px 0 0;padding-left:18px;display:grid;gap:4px;font-size:13px;color:#17243b}
.ai-review{margin-top:10px;display:flex;flex-direction:column;gap:2px;padding:9px 11px;border-radius:9px;font-size:12px}
.ai-review.confirmed{background:#eaf7ef;color:#1d6b3a}
.ai-review.caution{background:#fff4e5;color:#8a4b00}
</style>
