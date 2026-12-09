import { sportLabel } from './sports'
export const statusLabel = (v: string) => (v === 'published' ? 'Live' : v === 'won' ? 'Won' : v === 'lost' ? 'Lost' : v === 'void' ? 'Void' : 'In review')
export const isSettled = (p: any) => ['won', 'lost', 'void'].includes(p.status)
export const isLive = (p: any) => p.status === 'published'
export const isPending = (p: any) => ['pending', 'under_review'].includes(p.status)
export const pickLink = (p: any) => (p.gameId ? `/predictions/${p._id}` : p.matchId ? `/matches/${p.matchId}` : `/predictions/${p._id}`)
export const sportTag = (p: any) => (p.sport && p.sport !== 'football' ? sportLabel(p.sport) : 'Football')
export const winRate = (w: number, l: number) => (w + l ? Math.round((w / (w + l)) * 100) : 0)
