<template>
  <section class="mc md-panel">
    <header class="md-head"><h2>Match chat</h2><span class="md-sub">{{ open ? 'Live' : 'Closed' }}</span></header>
    <div class="mc-react" role="group" aria-label="Quick reactions">
      <button v-for="e in EMOJI" :key="e" type="button" :disabled="!auth.isLoggedIn || !open" :aria-label="`React ${e}`" @click="react(e)"><span>{{ e }}</span><b class="num">{{ reactions[e] || 0 }}</b></button>
    </div>
    <div ref="box" class="mc-list" aria-live="polite">
      <p v-if="!msgs.length" class="mc-empty">No messages yet. Say something about the match.</p>
      <div v-for="m in msgs" :key="m._id" class="mc-msg">
        <div class="mc-top"><b>{{ m.name }}</b><time>{{ ago(m.createdAt) }}</time></div>
        <p>{{ m.text }}</p>
        <div class="mc-act"><button type="button" :class="{ on: liked(m) }" :disabled="!auth.isLoggedIn" @click="like(m)">♥ {{ m.likes || '' }}</button><button v-if="auth.isLoggedIn" type="button" class="rep" @click="report(m)">Report</button></div>
      </div>
    </div>
    <form v-if="auth.isLoggedIn && open" class="mc-form" @submit.prevent="send">
      <input v-model="text" maxlength="240" placeholder="Write a message (no links, be kind)" aria-label="Message" />
      <button class="btn" type="submit" :disabled="!text.trim() || sending">Send</button>
    </form>
    <p v-else-if="!auth.isLoggedIn" class="mc-note"><RouterLink to="/login">Sign in</RouterLink> to join the chat and react.</p>
    <p v-else class="mc-note">Chat for this match is closed.</p>
  </section>
</template>
<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '../services/api'
import { useAuth } from '../stores/auth'
import { useToast } from '../composables/feedback'
const props = defineProps<{ matchId: string; live?: boolean }>()
const EMOJI = ['⚽', '🔥', '😱', '👏', '😂', '😡']
const auth = useAuth(), { show: toast } = useToast()
const msgs = ref<any[]>([]), reactions = ref<Record<string, number>>({}), open = ref(true), text = ref(''), sending = ref(false), box = ref<HTMLElement | null>(null)
let timer: any = null
const myId = () => String(auth.user?._id || auth.user?.id || '')
const liked = (m: any) => (m.likedBy || []).includes(myId())
function ago(d: string) { const s = Math.max(0, (Date.now() - new Date(d).getTime()) / 1000); return s < 60 ? 'now' : s < 3600 ? `${Math.floor(s / 60)}m` : s < 86400 ? `${Math.floor(s / 3600)}h` : `${Math.floor(s / 86400)}d` }
async function poll(first = false) {
  if (document.hidden && !first) return
  try {
    const since = !first && msgs.value.length ? msgs.value[msgs.value.length - 1].createdAt : ''
    const d = (await api.get(`/matches/${props.matchId}/chat${since ? `?since=${encodeURIComponent(since)}` : ''}`)).data
    open.value = d.open; reactions.value = d.reactions || {}
    const fresh = (d.messages || []).filter((m: any) => !msgs.value.some((x) => x._id === m._id))
    if (first) msgs.value = d.messages || []; else if (fresh.length) msgs.value = [...msgs.value, ...fresh].slice(-120)
    if (first || fresh.length) { await nextTick(); if (box.value) box.value.scrollTop = box.value.scrollHeight }
  } catch { /* keep what we have */ }
}
async function send() {
  const t = text.value.trim(); if (!t) return
  sending.value = true
  try { const r = await api.post(`/me/chat/${props.matchId}`, { text: t }); text.value = ''; if (!msgs.value.some((x) => x._id === r.data._id)) msgs.value.push(r.data); await nextTick(); if (box.value) box.value.scrollTop = box.value.scrollHeight }
  catch (e: any) { toast(e?.message || 'Could not send.', 'error', 'Match chat') } finally { sending.value = false }
}
async function like(m: any) { try { const r = await api.post(`/me/chat/${props.matchId}/${m._id}/like`, {}); m.likes = r.data?.likes ?? m.likes; m.likedBy = r.data?.liked ? [...(m.likedBy || []), myId()] : (m.likedBy || []).filter((x: string) => x !== myId()) } catch { /* ignore */ } }
async function report(m: any) { try { await api.post(`/me/chat/${props.matchId}/${m._id}/report`, {}); toast('Thanks. We will review that message.', 'success', 'Match chat') } catch (e: any) { toast(e?.message || 'Could not report.', 'error', 'Match chat') } }
async function react(e: string) { reactions.value[e] = (reactions.value[e] || 0) + 1; try { const r = await api.post(`/me/reactions/${props.matchId}`, { emoji: e }); reactions.value[e] = r.data?.count ?? reactions.value[e] } catch (err: any) { reactions.value[e]--; toast(err?.message || 'Slow down a little.', 'error', 'Reactions') } }
onMounted(() => { poll(true); timer = setInterval(() => poll(), props.live ? 5000 : 20000) })
onUnmounted(() => clearInterval(timer))
</script>
<style scoped>
.mc-react { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 10px; } .mc-react button { display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--line); background: var(--paper); border-radius: 99px; padding: 6px 12px; cursor: pointer; font-size: 16px; } .mc-react button b { font-size: 12px; color: var(--muted); } .mc-react button:disabled { opacity: .55; cursor: default; } .mc-react button:active:not(:disabled) { transform: scale(1.12); }
.mc-list { max-height: 340px; overflow-y: auto; display: grid; gap: 8px; align-content: start; padding: 4px 2px; }
.mc-msg { background: var(--line); background: color-mix(in srgb, var(--line) 45%, transparent); border-radius: 10px; padding: 8px 10px; } .mc-top { display: flex; justify-content: space-between; font-size: 12px; } .mc-top time { color: var(--muted); } .mc-msg p { margin: 2px 0 4px; font-size: 14px; overflow-wrap: anywhere; }
.mc-act { display: flex; gap: 10px; } .mc-act button { border: 0; background: none; color: var(--muted); font: 600 12px var(--font-body); cursor: pointer; padding: 0; } .mc-act button.on { color: #e11d48; } .mc-act .rep { margin-left: auto; opacity: .7; }
.mc-empty, .mc-note { color: var(--muted); font-size: 13px; margin: 6px 0; }
.mc-form { display: flex; gap: 8px; margin-top: 10px; } .mc-form input { flex: 1; min-width: 0; border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; font: 14px var(--font-body); background: var(--paper); color: var(--ink); }

.md-panel { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-panel); padding: 18px; min-width: 0; }
.md-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 12px; }
.md-head h2 { font: 800 22px/1.1 var(--font-display); margin: 0; text-transform: uppercase; }
.md-sub { font-size: 12.5px; color: var(--muted); }
</style>
