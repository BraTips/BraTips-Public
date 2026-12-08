import { ref } from 'vue'
import { api } from '../services/api'

/** Telegram / WhatsApp links set by the admin (Admin > Marketing). Loaded once and shared. */
export type Channels = { telegram: string | null; whatsapp: string | null }
const DEFAULT_TELEGRAM = import.meta.env.VITE_TELEGRAM_URL || 'https://t.me/bratipsters'
const channels = ref<Channels | null>(null)
let loading: Promise<void> | null = null

export function useChannels() {
  if (!loading) loading = api.get('/channels').then((r: any) => { const d = r?.data || {}; channels.value = { telegram: d.telegram || DEFAULT_TELEGRAM, whatsapp: d.whatsapp || null } }).catch(() => { channels.value = { telegram: DEFAULT_TELEGRAM, whatsapp: null } })
  return channels
}
