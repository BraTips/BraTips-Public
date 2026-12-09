<template>
  <div v-if="auth.isLoggedIn" ref="notificationRoot" class="notif-wrap">
    <button class="notification notification-trigger" type="button" :aria-expanded="open" aria-label="Notifications" title="Notifications" @click.stop="open = !open">
      <svg class="notification-glyph" :class="{ ring: unread }" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="bell-body" d="M12 3.2a6 6 0 0 0-6 6v3c0 .7-.2 1.4-.7 2l-1.2 1.6c-.6.8-.1 1.9.9 1.9h14c1 0 1.5-1.1.9-1.9l-1.2-1.6c-.5-.6-.7-1.3-.7-2v-3a6 6 0 0 0-6-6z" fill="currentColor" fill-opacity=".1" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M9.6 19.6a2.6 2.6 0 0 0 4.8 0M12 3.2V2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg><span v-if="unread" class="notif-count">{{ unread > 9 ? '9+' : unread }}</span>
    </button>
    <Transition name="notification-popover">
      <div v-if="open" class="notif-pop" role="dialog" aria-label="Notifications" @click.stop>
        <div class="notif-head"><div><span class="notif-kicker">ACCOUNT UPDATES</span><b>Notifications</b></div><button v-if="unread" class="notif-mark-read" type="button" @click="markAll">Mark all read</button></div>
        <div v-if="items.length" class="notif-list"><button v-for="n in items" :key="n._id" type="button" class="notice" :class="{unread:!n.read}" @click="read(n)"><span class="notice-mark">{{ n.read ? '✓' : '•' }}</span><span class="notice-copy"><b>{{ n.title }}</b><span>{{ n.message }}</span><small>{{ formatDateTime(n.createdAt) }}</small></span><span class="notice-arrow">›</span></button></div>
        <EmptyState v-else title="No notifications yet" message="New account, prediction and result updates will appear here." icon="•" compact />
        <AlertsPanel />
        <RouterLink class="notif-footer-link" :to="auth.isTipster ? '/tipster-dashboard/notifications' : '/dashboard/notifications'" @click="open = false">View all notifications →</RouterLink>
      </div>
    </Transition>
  </div>
</template>
<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useAuth } from '../stores/auth'
import { api } from '../services/api'
import { formatDateTime } from '../utils/formatters'
import { useToast } from '../composables/feedback'
import EmptyState from './EmptyState.vue'
import AlertsPanel from './AlertsPanel.vue'
const auth=useAuth(),open=ref(false),notificationRoot=ref<HTMLElement|null>(null),items=ref<any[]>([]),unread=ref(0),{show:toast}=useToast()
async function load(){try{const d=await api.get('/me/notifications');items.value=d.data||[];unread.value=d.unread||0}catch{toast('Notifications could not be loaded.','error','Notifications')}}
async function read(n:any){if(!n.read){try{await api.patch(`/me/notifications/${n._id}/read`,{});n.read=true;unread.value=Math.max(0,unread.value-1)}catch{toast('We could not mark this notification as read.','error','Notification')}}}
async function markAll(){try{await api.patch('/me/notifications/read-all',{});items.value.forEach(n=>n.read=true);unread.value=0}catch{toast('We could not update your notifications.','error','Notifications')}}
function closeOnOutside(event:MouseEvent){if(open.value&&notificationRoot.value&&!notificationRoot.value.contains(event.target as Node))open.value=false}
function closeOnEscape(event:KeyboardEvent){if(event.key==='Escape')open.value=false}
// If a different account signs in, drop the previous account's list straight away and reload.
watch(()=>auth.user?._id||auth.user?.id||auth.user?.email,(now,before)=>{if(now!==before){items.value=[];unread.value=0;if(now)load()}})
onMounted(()=>{load();document.addEventListener('click',closeOnOutside);document.addEventListener('keydown',closeOnEscape)})
onUnmounted(()=>{document.removeEventListener('click',closeOnOutside);document.removeEventListener('keydown',closeOnEscape)})
</script>
<style scoped>
.notification-glyph{width:21px;height:21px;display:block;border:0;border-radius:0;background:none;font-size:inherit;overflow:visible;transform-origin:50% 8%}
.notification-glyph::before,.notification-glyph::after{content:none;display:none}
.notification-glyph path{vector-effect:none}
.notification-glyph.ring{animation:bt-bell 1.4s ease-in-out 1s 2}
.notification-trigger:hover .notification-glyph{animation:bt-bell .9s ease-in-out 1}
.notification-trigger:has(.notif-count) .bell-body{fill:var(--signal);fill-opacity:.16;stroke:var(--signal)}
.notification-trigger:has(.notif-count){color:var(--signal)}
@keyframes bt-bell{0%,100%{transform:rotate(0)}15%{transform:rotate(14deg)}30%{transform:rotate(-12deg)}45%{transform:rotate(9deg)}60%{transform:rotate(-6deg)}75%{transform:rotate(3deg)}}
@media (prefers-reduced-motion:reduce){.notification-glyph.ring,.notification-trigger:hover .notification-glyph{animation:none}}
</style>
