import { getRankedLeaderboard } from '../storage.js'

function formatTime(ms) {
  if (!ms && ms !== 0) return '—'
  const s = Math.round(ms / 1000)
  const m = Math.floor(s / 60)
  const rem = s % 60
  return m > 0 ? `${m}m ${rem}s` : `${rem}s`
}

export default function Leaderboard({ dayNumber, refreshKey }) {
  const entries = getRankedLeaderboard(dayNumber)

  return (
    <div className="w-full">
      <h2 className="text-lg font-bold mb-3 text-zinc-900 dark:text-white">
        Today's Leaderboard
      </h2>
      {entries.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          No completions yet. Be the first!
        </p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-zinc-500 dark:text-zinc-400 border-b border-zinc-200 dark:border-zinc-700">
              <th className="py-1.5 w-8">#</th>
              <th className="py-1.5">Name</th>
              <th className="py-1.5 text-center">Guesses</th>
              <th className="py-1.5 text-right">Time</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e, i) => (
              <tr
                key={`${e.name}-${e.at}`}
                className="border-b border-zinc-100 dark:border-zinc-800 text-zinc-900 dark:text-white"
              >
                <td className="py-1.5 font-semibold text-zinc-400">{i + 1}</td>
                <td className="py-1.5 font-medium truncate max-w-[8rem]">
                  {e.name}
                </td>
                <td className="py-1.5 text-center">
                  {e.won ? `${e.guesses}/6` : 'X/6'}
                </td>
                <td className="py-1.5 text-right tabular-nums text-zinc-500 dark:text-zinc-400">
                  {formatTime(e.timeMs)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
