const ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['enter', 'z', 'x', 'c', 'v', 'b', 'n', 'm', 'backspace'],
]

const statusClasses = {
  correct: 'bg-correct text-white',
  present: 'bg-present text-white',
  absent: 'bg-absent text-white',
}

export default function Keyboard({ onKey, keyStatuses }) {
  return (
    <div className="flex flex-col gap-1.5 w-full max-w-lg mx-auto">
      {ROWS.map((row, i) => (
        <div key={i} className="flex gap-1.5 justify-center">
          {row.map((key) => {
            const isAction = key === 'enter' || key === 'backspace'
            const status = keyStatuses[key]
            const label =
              key === 'backspace' ? '⌫' : key === 'enter' ? 'Enter' : key
            return (
              <button
                key={key}
                onClick={() => onKey(key)}
                aria-label={key}
                className={`${
                  isAction ? 'px-2.5 text-xs sm:text-sm flex-[1.5]' : 'flex-1'
                } h-12 sm:h-14 rounded font-semibold uppercase select-none transition-colors ${
                  status
                    ? statusClasses[status]
                    : 'bg-zinc-300 dark:bg-zinc-600 text-zinc-900 dark:text-white hover:bg-zinc-400 dark:hover:bg-zinc-500'
                }`}
              >
                {label}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}
