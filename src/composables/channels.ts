import { ref } from 'vue'
import { api } from '../services/api'

/** Telegram / WhatsApp links set by the admin (Admin > Marketing). Loaded once and shared. */
export type Channels = { telegram: string | null; whatsapp: string | null }
const channels = ref<Channels | null>(null)
let loading: Promise<void> | null = null

export function useChannels() {
  if (!loading) loading = api.get('/channels').then((r: any) => { channels.value = r?.data || { telegram: null, whatsapp: null } }).catch(() => { channels.value = { telegram: null, whatsapp: null } })
  return channels
}
