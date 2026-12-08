/** Display names for the sports served by /sports/:sport. */
export const SPORT_LABELS: Record<string, string> = { nba: 'NBA', nfl: 'NFL', mlb: 'MLB', nhl: 'NHL', tennis: 'Tennis', mma: 'UFC' }
export const sportLabel = (s: string) => SPORT_LABELS[String(s).toLowerCase()] || String(s).toUpperCase()
/** One-on-one sports show players, not home and away. */
export const isDuel = (s: string) => ['tennis', 'mma'].includes(String(s).toLowerCase())
