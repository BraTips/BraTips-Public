<template>
  <div class="tx-page">
    <TdHead eyebrow="Updates" title="Notifications" text="Prediction reviews, results and account updates.">
      <button class="ghost" :disabled="!unread" @click="markAll">{{ unread ? `Mark all read · ${unread}` : 'All read' }}</button>
    </TdHead>
    <div class="tx-filters"><button type="button" :class="{ on: !onlyUnread }" @click="onlyUnread = false">All<i>{{ notifications.length }}</i></button><button type="button" :class="{ on: onlyUnread }" @click="onlyUnread = true">Unread<i>{{ unread }}</i></button></div>
    <section class="tx-card">
      <div v-if="shown.length" class="tx-list"><button v-for="n in shown" :key="n._id" type="button" :class="['nt', { unread: !n.read }]" @click="read(n)"><span class="dot"></span><span class="cp"><b>{{ n.title }}</b><span>{{ n.message }}</span><small>{{ formatDateTime(n.createdAt) }}</small></span></button></div>
      <div v-else class="tx-empty"><div class="ico">🔔</div><h3>{{ onlyUnread ? 'No unread notifications' : 'No notifications yet' }}</h3><p>New review, publishing and account updates will show up here.</p></div>
    </section>
    <AlertsPanel style="margin-top:16px" />
  </div>
</template>
<script setup lang="ts">import TdHead from '../components/TdHead.vue';import AlertsPanel from '../components/AlertsPanel.vue';import{computed}from'vue';import{onMounted,ref}from'vue';import{api}from'../services/api';import{formatDateTime}from'../utils/formatters';const notifications=ref<any[]>([]),unread=ref(0),onlyUnread=ref(false);const shown=computed(()=>onlyUnread.value?notifications.value.filter(n=>!n.read):notifications.value);async function load(){try{const d=await api.get('/me/notifications');notifications.value=d.data||[];unread.value=d.unread||0}catch{}}async function read(n:any){if(n.read)return;try{await api.patch(`/me/notifications/${n._id}/read`,{});n.read=true;unread.value=Math.max(0,unread.value-1)}catch{}}async function markAll(){try{await api.patch('/me/notifications/read-all',{});notifications.value.forEach(n=>n.read=true);unread.value=0}catch{}}onMounted(load)</script>
<style scoped>
.nt{display:grid;grid-template-columns:12px 1fr;gap:12px;align-items:start;text-align:left;border:0;border-top:1px solid var(--line-soft);background:none;padding:14px 4px;cursor:pointer;color:var(--ink);font:inherit;width:100%}.nt:first-child{border-top:0}.nt:hover{background:var(--surface-2)}
.nt .dot{width:10px;height:10px;border-radius:50%;margin-top:6px;background:var(--line)}.nt.unread .dot{background:var(--signal);box-shadow:0 0 0 4px rgba(232,36,92,.15)}
.cp{display:flex;flex-direction:column;gap:3px;min-width:0}.cp b{font-size:15px}.cp span{color:var(--muted);font-size:14px;line-height:1.45}.cp small{color:var(--muted);font-size:12px}.nt.unread .cp b{color:var(--ink)}
</style>
