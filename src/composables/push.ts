import { ref } from 'vue'
import { api } from '../services/api'

export type PushState = 'unsupported' | 'unavailable' | 'denied' | 'off' | 'on'
const state = ref<PushState>('off')
const busy = ref(false)

function b64ToKey(b64: string) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}
export const pushSupported = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

async function registration() {
  return (await navigator.serviceWorker.getRegistration('/')) || (await navigator.serviceWorker.register('/sw.js'))
}

/** Works out whether this browser is currently subscribed. */
export async function refreshPushState(): Promise<PushState> {
  if (!pushSupported()) return (state.value = 'unsupported')
  try {
    const key = await api.get('/push/key')
    if (!key?.data?.enabled) return (state.value = 'unavailable')
  } catch { return (state.value = 'unavailable') }
  if (Notification.permission === 'denied') return (state.value = 'denied')
  try {
    const reg = await navigator.serviceWorker.getRegistration('/')
    const sub = await reg?.pushManager.getSubscription()
    state.value = sub && Notification.permission === 'granted' ? 'on' : 'off'
  } catch { state.value = 'off' }
  return state.value
}

export async function enablePush(): Promise<PushState> {
  if (!pushSupported()) return (state.value = 'unsupported')
  busy.value = true
  try {
    const key = (await api.get('/push/key'))?.data
    if (!key?.enabled || !key.publicKey) return (state.value = 'unavailable')
    const perm = await Notification.requestPermission()
    if (perm !== 'granted') return (state.value = perm === 'denied' ? 'denied' : 'off')
    const reg = await registration()
    await navigator.serviceWorker.ready
    let sub = await reg.pushManager.getSubscription()
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToKey(key.publicKey) })
    await api.post('/me/push/subscribe', sub.toJSON())
    return (state.value = 'on')
  } finally { busy.value = false }
}

export async function disablePush(): Promise<PushState> {
  busy.value = true
  try {
    const reg = await navigator.serviceWorker.getRegistration('/')
    const sub = await reg?.pushManager.getSubscription()
    if (sub) { try { await api.post('/me/push/unsubscribe', { endpoint: sub.endpoint }) } catch { /* ignore */ } await sub.unsubscribe() }
    return (state.value = 'off')
  } finally { busy.value = false }
}

/**
 * Alerts on by default: once a member is signed in, a browser that already allowed notifications is subscribed silently,
 * and one that was never asked gets the browser prompt on their first tap (browsers only allow the prompt after a tap).
 */
export async function autoEnablePush() {
  if (!pushSupported()) return
  const st = await refreshPushState()
  if (st === 'on') { try { const sub = await (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription(); if (sub) await api.post('/me/push/subscribe', sub.toJSON()) } catch { /* ignore */ } return }
  if (st === 'unavailable' || st === 'denied' || st === 'unsupported') return
  if (Notification.permission === 'granted') { try { await enablePush() } catch { /* ignore */ } return }
  let asked = false
  try { asked = localStorage.getItem('bt_push_asked') === '1' } catch { /* ignore */ }
  if (asked) return
  const once = () => { document.removeEventListener('click', once); try { localStorage.setItem('bt_push_asked', '1') } catch { /* ignore */ } void enablePush().catch(() => {}) }
  document.addEventListener('click', once, { once: true })
}

export const usePush = () => ({ state, busy, refreshPushState, enablePush, disablePush })
