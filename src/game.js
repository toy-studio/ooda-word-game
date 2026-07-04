import { ANSWERS, VALID_GUESSES } from './words.js'

export const WORD_LENGTH = 5
export const MAX_GUESSES = 6

// Epoch for the daily puzzle. Day 0 = the first puzzle.
const EPOCH = Date.UTC(2024, 0, 1)

// Returns the puzzle number (days since epoch) for a given date.
export function getDayNumber(date = new Date()) {
  const today = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  return Math.floor((today - EPOCH) / 86400000)
}

// Deterministically selects the answer for a given day number.
export function getAnswerForDay(dayNumber) {
  const index = ((dayNumber % ANSWERS.length) + ANSWERS.length) % ANSWERS.length
  return ANSWERS[index]
}

export function getTodaysAnswer(date = new Date()) {
  return getAnswerForDay(getDayNumber(date))
}

export function isValidGuess(word) {
  return typeof word === 'string' && VALID_GUESSES.has(word.toLowerCase())
}

// Scores a guess against the answer.
// Returns an array of 'correct' | 'present' | 'absent', handling duplicate
// letters the same way Wordle does (a letter can't be marked "present" more
// times than it appears in the answer).
export function scoreGuess(guess, answer) {
  guess = guess.toLowerCase()
  answer = answer.toLowerCase()
  const result = new Array(WORD_LENGTH).fill('absent')
  const counts = {}

  for (const ch of answer) {
    counts[ch] = (counts[ch] || 0) + 1
  }

  // First pass: exact matches.
  for (let i = 0; i < WORD_LENGTH; i++) {
    if (guess[i] === answer[i]) {
      result[i] = 'correct'
      counts[guess[i]]--
    }
  }

  // Second pass: present-but-misplaced.
  for (let i = 0; i < WORD_LENGTH; i++) {
    if (result[i] === 'correct') continue
    const ch = guess[i]
    if (counts[ch] > 0) {
      result[i] = 'present'
      counts[ch]--
    }
  }

  return result
}

// Merges letter statuses for the on-screen keyboard, keeping the best status
// seen so far (correct > present > absent).
export function mergeKeyboardStatuses(existing, guess, statuses) {
  const rank = { correct: 3, present: 2, absent: 1 }
  const next = { ...existing }
  guess = guess.toLowerCase()
  for (let i = 0; i < guess.length; i++) {
    const ch = guess[i]
    const status = statuses[i]
    if (!next[ch] || rank[status] > rank[next[ch]]) {
      next[ch] = status
    }
  }
  return next
}
