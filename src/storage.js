// LocalStorage-backed persistence for game state and the leaderboard.
// A leaderboard entry records a player's completion of a given day's puzzle.

const LEADERBOARD_KEY = 'ooda:leaderboard'
const NAME_KEY = 'ooda:playerName'
const STATE_PREFIX = 'ooda:state:'

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore quota / private-mode errors.
  }
}

export function getPlayerName() {
  try {
    return localStorage.getItem(NAME_KEY) || ''
  } catch {
    return ''
  }
}

export function setPlayerName(name) {
  try {
    localStorage.setItem(NAME_KEY, name)
  } catch {
    // ignore
  }
}

// --- Per-day game state (so refreshing keeps your progress) ---

export function loadGameState(dayNumber) {
  return read(STATE_PREFIX + dayNumber, null)
}

export function saveGameState(dayNumber, state) {
  write(STATE_PREFIX + dayNumber, state)
}

// Clears saved progress for a day so the board starts fresh on next load.
export function clearGameState(dayNumber) {
  try {
    localStorage.removeItem(STATE_PREFIX + dayNumber)
  } catch {
    // ignore
  }
}

// --- Leaderboard ---

export function getLeaderboard() {
  const entries = read(LEADERBOARD_KEY, [])
  return Array.isArray(entries) ? entries : []
}

// Records a completion. Prevents duplicate entries for the same name+day.
export function addLeaderboardEntry({ name, dayNumber, guesses, won, timeMs }) {
  const entries = getLeaderboard()
  const cleanName = (name || 'Anonymous').trim().slice(0, 20) || 'Anonymous'
  const existingIndex = entries.findIndex(
    (e) => e.name.toLowerCase() === cleanName.toLowerCase() && e.dayNumber === dayNumber,
  )
  const entry = {
    name: cleanName,
    dayNumber,
    guesses, // number of guesses used (only meaningful when won)
    won,
    timeMs, // time to complete in ms
    at: new Date().toISOString(),
  }
  if (existingIndex >= 0) {
    entries[existingIndex] = entry
  } else {
    entries.push(entry)
  }
  write(LEADERBOARD_KEY, entries)
  return entries
}

// Returns entries for a given day, ranked: winners first (fewer guesses, then
// faster), then non-winners.
export function getRankedLeaderboard(dayNumber) {
  return getLeaderboard()
    .filter((e) => e.dayNumber === dayNumber)
    .sort((a, b) => {
      if (a.won !== b.won) return a.won ? -1 : 1
      if (a.won && b.won) {
        if (a.guesses !== b.guesses) return a.guesses - b.guesses
        return (a.timeMs || 0) - (b.timeMs || 0)
      }
      return 0
    })
}
