import { WORD_LENGTH, MAX_GUESSES } from '../game.js'

const statusClasses = {
  correct: 'bg-correct border-correct text-white',
  present: 'bg-present border-present text-white',
  absent: 'bg-absent border-absent text-white',
}

function Tile({ letter, status, revealed, index, isError }) {
  const filled = letter && !status
  const base =
    'flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 border-2 text-2xl sm:text-3xl font-bold uppercase select-none rounded'
  const colors = status
    ? statusClasses[status]
    : filled
      ? 'border-zinc-500 text-zinc-900 dark:text-white'
      : 'border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white'
  return (
    <div
      className={`${base} ${colors} ${revealed ? 'animate-flip' : ''} ${
        filled ? 'animate-pop' : ''
      }`}
      style={revealed ? { animationDelay: `${index * 120}ms` } : undefined}
    >
      {letter}
    </div>
  )
}

export default function Board({ guesses, statuses, current, errorRow }) {
  const rows = []
  for (let r = 0; r < MAX_GUESSES; r++) {
    const isCurrent = r === guesses.length
    const guess = guesses[r] || (isCurrent ? current : '')
    const rowStatus = statuses[r]
    const cells = []
    for (let c = 0; c < WORD_LENGTH; c++) {
      cells.push(
        <Tile
          key={c}
          letter={guess[c] || ''}
          status={rowStatus ? rowStatus[c] : null}
          revealed={!!rowStatus}
          index={c}
        />,
      )
    }
    rows.push(
      <div
        key={r}
        className={`flex gap-1.5 ${errorRow === r ? 'animate-shake' : ''}`}
      >
        {cells}
      </div>,
    )
  }
  return <div className="flex flex-col gap-1.5">{rows}</div>
}
