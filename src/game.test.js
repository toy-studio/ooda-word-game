import { describe, it, expect } from 'vitest'
import {
  scoreGuess,
  getAnswerForDay,
  getDayNumber,
  isValidGuess,
  mergeKeyboardStatuses,
} from './game.js'
import { ANSWERS } from './words.js'

describe('scoreGuess', () => {
  it('marks all correct for exact match', () => {
    expect(scoreGuess('crane', 'crane')).toEqual([
      'correct',
      'correct',
      'correct',
      'correct',
      'correct',
    ])
  })

  it('marks all absent when no letters match', () => {
    expect(scoreGuess('fghij', 'wordy')).toEqual([
      'absent',
      'absent',
      'absent',
      'absent',
      'absent',
    ])
  })

  it('marks present for misplaced letters', () => {
    // answer "abbey", guess "beach": b present, e present, a present, c absent, h absent
    expect(scoreGuess('beach', 'abbey')).toEqual([
      'present', // b in abbey (positions 2,3)
      'present', // e in abbey (position 4)
      'present', // a in abbey (position 0)
      'absent', // c not in abbey
      'absent', // h not in abbey
    ])
  })

  it('handles duplicate letters in the guess correctly', () => {
    // answer has one "l"; guess "llama" -> first l present, second l absent
    expect(scoreGuess('lolly', 'litany')).toEqual([
      'correct', // l matches position 0
      'absent', // o not present
      'absent', // second l: only one l in answer, already used
      'absent', // second l
      'present', // y present in litany
    ])
  })

  it('does not over-count present letters beyond answer frequency', () => {
    // answer "eaten" (e,a,t,e,n); guess "sheer" (s,h,e,e,r):
    // s absent, h absent, e present, e correct (exact match at index 3), r absent
    expect(scoreGuess('sheer', 'eaten')).toEqual([
      'absent',
      'absent',
      'present',
      'correct',
      'absent',
    ])
  })
})

describe('daily word selection', () => {
  it('is deterministic for a given day', () => {
    expect(getAnswerForDay(5)).toBe(getAnswerForDay(5))
  })

  it('handles negative day numbers without crashing', () => {
    expect(typeof getAnswerForDay(-3)).toBe('string')
    expect(getAnswerForDay(-3)).toHaveLength(5)
  })

  it('cycles through the answer list', () => {
    expect(getAnswerForDay(0)).toBe(getAnswerForDay(ANSWERS.length))
  })

  it('always returns a valid 5-letter answer', () => {
    for (let d = 0; d < 30; d++) {
      const w = getAnswerForDay(d)
      expect(w).toHaveLength(5)
      expect(ANSWERS).toContain(w)
    }
  })

  it('increments day number by one per calendar day', () => {
    const d1 = getDayNumber(new Date(Date.UTC(2024, 0, 1)))
    const d2 = getDayNumber(new Date(Date.UTC(2024, 0, 2)))
    expect(d2 - d1).toBe(1)
  })
})

describe('isValidGuess', () => {
  it('accepts answer words', () => {
    expect(isValidGuess('crane')).toBe(true)
  })

  it('is case-insensitive', () => {
    expect(isValidGuess('CRANE')).toBe(true)
  })

  it('rejects nonsense', () => {
    expect(isValidGuess('zzzzz')).toBe(false)
    expect(isValidGuess('')).toBe(false)
    expect(isValidGuess('abc')).toBe(false)
  })
})

describe('mergeKeyboardStatuses', () => {
  it('upgrades a letter status but never downgrades', () => {
    let s = {}
    s = mergeKeyboardStatuses(s, 'aaaaa', [
      'absent',
      'absent',
      'absent',
      'absent',
      'absent',
    ])
    expect(s.a).toBe('absent')
    s = mergeKeyboardStatuses(s, 'aaaaa', [
      'correct',
      'absent',
      'absent',
      'absent',
      'absent',
    ])
    expect(s.a).toBe('correct')
    // Should not downgrade back to present/absent.
    s = mergeKeyboardStatuses(s, 'aaaaa', [
      'present',
      'present',
      'present',
      'present',
      'present',
    ])
    expect(s.a).toBe('correct')
  })
})
