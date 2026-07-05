import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Board from "./components/Board.jsx";
import Keyboard from "./components/Keyboard.jsx";
import Leaderboard from "./components/Leaderboard.jsx";
import {
  WORD_LENGTH,
  MAX_GUESSES,
  getDayNumber,
  getTodaysAnswer,
  isValidGuess,
  scoreGuess,
  mergeKeyboardStatuses,
} from "./game.js";
import {
  loadGameState,
  saveGameState,
  clearGameState,
  getPlayerName,
  setPlayerName,
  addLeaderboardEntry,
} from "./storage.js";

const EMOJI = { correct: "🟩", present: "🟨", absent: "⬛" };

function TrophyIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z" />
      <path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3" />
    </svg>
  );
}

function ChartIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  );
}

function ResetIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

export default function App() {
  const dayNumber = useMemo(() => getDayNumber(), []);
  const answer = useMemo(() => getTodaysAnswer(), []);
  const dateLabel = useMemo(
    () =>
      new Date().toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    [],
  );

  const [guesses, setGuesses] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [current, setCurrent] = useState("");
  const [gameStatus, setGameStatus] = useState("playing"); // playing | won | lost
  const [keyStatuses, setKeyStatuses] = useState({});
  const [toast, setToast] = useState("");
  const [errorRow, setErrorRow] = useState(null);
  const [name, setName] = useState(getPlayerName());
  const [showResult, setShowResult] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [leaderboardKey, setLeaderboardKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const startedAtRef = useRef(null);

  // Load saved state for today on mount.
  useEffect(() => {
    const saved = loadGameState(dayNumber);
    if (saved) {
      setGuesses(saved.guesses || []);
      setStatuses(saved.statuses || []);
      setGameStatus(saved.status || "playing");
      startedAtRef.current = saved.startedAt || null;
      let merged = {};
      (saved.guesses || []).forEach((g, i) => {
        merged = mergeKeyboardStatuses(merged, g, saved.statuses[i]);
      });
      setKeyStatuses(merged);
      if (saved.status && saved.status !== "playing") {
        setShowResult(true);
      }
    }
  }, [dayNumber]);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 1600);
  }, []);

  const persist = useCallback(
    (next) => {
      saveGameState(dayNumber, next);
    },
    [dayNumber],
  );

  const submitGuess = useCallback(() => {
    if (gameStatus !== "playing") return;
    if (current.length !== WORD_LENGTH) {
      showToast("Not enough letters");
      setErrorRow(guesses.length);
      setTimeout(() => setErrorRow(null), 500);
      return;
    }
    if (!isValidGuess(current)) {
      showToast("Not in word list");
      setErrorRow(guesses.length);
      setTimeout(() => setErrorRow(null), 500);
      return;
    }

    const rowStatus = scoreGuess(current, answer);
    const nextGuesses = [...guesses, current];
    const nextStatuses = [...statuses, rowStatus];
    const nextKeyStatuses = mergeKeyboardStatuses(
      keyStatuses,
      current,
      rowStatus,
    );

    const won = current.toLowerCase() === answer.toLowerCase();
    const lost = !won && nextGuesses.length >= MAX_GUESSES;
    const nextStatus = won ? "won" : lost ? "lost" : "playing";

    setGuesses(nextGuesses);
    setStatuses(nextStatuses);
    setKeyStatuses(nextKeyStatuses);
    setCurrent("");
    setGameStatus(nextStatus);

    const finishedAt = nextStatus !== "playing" ? Date.now() : null;
    persist({
      guesses: nextGuesses,
      statuses: nextStatuses,
      status: nextStatus,
      startedAt: startedAtRef.current,
      finishedAt,
    });

    if (nextStatus !== "playing") {
      const timeMs =
        startedAtRef.current && finishedAt
          ? finishedAt - startedAtRef.current
          : null;
      addLeaderboardEntry({
        name: getPlayerName(),
        dayNumber,
        guesses: nextGuesses.length,
        won,
        timeMs,
      });
      setLeaderboardKey((k) => k + 1);
      setTimeout(
        () => setShowResult(true),
        won ? WORD_LENGTH * 120 + 400 : 300,
      );
      if (won)
        showToast(
          [
            "Genius!",
            "Magnificent!",
            "Impressive!",
            "Splendid!",
            "Great!",
            "Phew!",
          ][nextGuesses.length - 1],
        );
    }
  }, [
    answer,
    current,
    dayNumber,
    gameStatus,
    guesses,
    keyStatuses,
    persist,
    showToast,
    statuses,
  ]);

  // Resets the board back to a fresh game for today. The leaderboard is left
  // untouched — only this device's in-progress/finished board is cleared.
  const resetBoard = useCallback(() => {
    if (guesses.length > 0 && gameStatus === "playing") {
      const ok = window.confirm(
        "Reset the board? Your current guesses will be cleared.",
      );
      if (!ok) return;
    }
    setGuesses([]);
    setStatuses([]);
    setCurrent("");
    setGameStatus("playing");
    setKeyStatuses({});
    setErrorRow(null);
    setShowResult(false);
    startedAtRef.current = null;
    clearGameState(dayNumber);
  }, [dayNumber, gameStatus, guesses.length]);

  const handleKey = useCallback(
    (key) => {
      if (gameStatus !== "playing") return;
      if (startedAtRef.current === null) {
        startedAtRef.current = Date.now();
      }
      if (key === "enter") {
        submitGuess();
      } else if (key === "backspace") {
        setCurrent((c) => c.slice(0, -1));
      } else if (/^[a-z]$/.test(key) && current.length < WORD_LENGTH) {
        setCurrent((c) => (c.length < WORD_LENGTH ? c + key : c));
      }
    },
    [current.length, gameStatus, submitGuess],
  );

  // Physical keyboard support.
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // Don't hijack typing while a form field (e.g. the name input) is focused.
      const el = e.target;
      if (
        el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.isContentEditable)
      ) {
        return;
      }
      const k = e.key.toLowerCase();
      if (k === "enter" || k === "backspace" || /^[a-z]$/.test(k)) {
        e.preventDefault();
        handleKey(k);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleKey]);

  const handleNameChange = (e) => {
    const v = e.target.value.slice(0, 20);
    setName(v);
    setPlayerName(v);
  };

  // If the game finished before a name existed, keep the leaderboard entry's
  // name in sync when the player types one in the result modal.
  const saveNameToEntry = () => {
    if (gameStatus === "playing") return;
    const timeMs = startedAtRef.current
      ? (loadGameState(dayNumber)?.finishedAt || Date.now()) -
        startedAtRef.current
      : null;
    addLeaderboardEntry({
      name,
      dayNumber,
      guesses: guesses.length,
      won: gameStatus === "won",
      timeMs,
    });
    setLeaderboardKey((k) => k + 1);
  };

  const shareText = useMemo(() => {
    const header = `Word Game #${dayNumber} ${
      gameStatus === "won" ? guesses.length : "X"
    }/${MAX_GUESSES}`;
    const grid = statuses
      .map((row) => row.map((s) => EMOJI[s]).join(""))
      .join("\n");
    return `${header}\n\n${grid}`;
  }, [dayNumber, gameStatus, guesses.length, statuses]);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast("Copy failed");
    }
  };

  return (
    <div className="min-h-full bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white flex flex-col">
      <header className="border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight whitespace-nowrap">
            Wordo
          </h1>
          <div className="flex items-center gap-2 min-w-0">
            <input
              value={name}
              onChange={handleNameChange}
              placeholder="Your name"
              className="w-28 sm:w-40 px-2 py-1.5 text-sm rounded border border-zinc-300 dark:border-zinc-700 bg-transparent focus:outline-none focus:ring-2 focus:ring-correct"
              maxLength={20}
            />
            <button
              onClick={resetBoard}
              title="Reset board"
              aria-label="Reset board"
              className="shrink-0 p-1.5 rounded border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-correct"
            >
              <ResetIcon />
            </button>
            <button
              onClick={() => setShowLeaderboard(true)}
              title="Leaderboard"
              aria-label="Leaderboard"
              className="shrink-0 p-1.5 rounded border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-correct"
            >
              <ChartIcon />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-4 flex flex-col items-center gap-6">
        {toast && (
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 px-4 py-2 rounded font-semibold text-sm shadow-lg">
            {toast}
          </div>
        )}

        <Board
          guesses={guesses}
          statuses={statuses}
          current={current}
          errorRow={errorRow}
        />

        {gameStatus !== "playing" && !showResult && (
          <button
            onClick={() => setShowResult(true)}
            className="text-sm font-semibold underline text-zinc-600 dark:text-zinc-300"
          >
            View results
          </button>
        )}

        <div className="w-full mt-auto">
          <Keyboard onKey={handleKey} keyStatuses={keyStatuses} />
        </div>
      </main>

      {showResult && (
        <div
          className="fixed inset-0 z-30 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setShowResult(false)}
        >
          <div
            className="bg-white dark:bg-zinc-800 rounded-xl max-w-md w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="text-xl font-bold">
                  {gameStatus === "won"
                    ? "You got it!"
                    : "Better luck tomorrow"}
                </h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
                  The word was{" "}
                  <span className="font-bold uppercase text-correct">
                    {answer}
                  </span>
                </p>
              </div>
              <button
                onClick={() => setShowResult(false)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 text-2xl leading-none"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            {!getPlayerName() && (
              <div className="mb-4 p-3 bg-zinc-100 dark:bg-zinc-700/50 rounded-lg">
                <label className="block text-sm font-medium mb-1.5">
                  Add your name to the leaderboard
                </label>
                <div className="flex gap-2">
                  <input
                    value={name}
                    onChange={handleNameChange}
                    placeholder="Your name"
                    className="flex-1 px-2 py-1.5 text-sm rounded border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-correct"
                    maxLength={20}
                  />
                  <button
                    onClick={saveNameToEntry}
                    className="px-3 py-1.5 text-sm font-semibold rounded bg-correct text-white"
                  >
                    Save
                  </button>
                </div>
              </div>
            )}

            <div className="flex gap-2 mb-5">
              <button
                onClick={handleShare}
                className="flex-1 py-2.5 rounded-lg bg-correct text-white font-semibold"
              >
                {copied ? "Copied to clipboard!" : "Share result"}
              </button>
              <button
                onClick={resetBoard}
                className="shrink-0 px-4 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-600 font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-700"
              >
                Play again
              </button>
            </div>

            <Leaderboard dayNumber={dayNumber} refreshKey={leaderboardKey} />
          </div>
        </div>
      )}

      {showLeaderboard && (
        <div
          className="fixed inset-0 z-30 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setShowLeaderboard(false)}
        >
          <div
            className="bg-white dark:bg-zinc-800 rounded-xl max-w-md w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start -mt-2 -mr-2 mb-3">
              <div>
                <div className="text-sm tracking-wide text-zinc-600 dark:text-zinc-400 uppercase">
                  Puzzle #{dayNumber}
                </div>
                <div className="text-xs text-zinc-500 dark:text-zinc-500">
                  {dateLabel}
                </div>
              </div>
              <button
                onClick={() => setShowLeaderboard(false)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 text-2xl leading-none"
                aria-label="Close"
              >
                ×
              </button>
            </div>
            <Leaderboard dayNumber={dayNumber} refreshKey={leaderboardKey} />
          </div>
        </div>
      )}
    </div>
  );
}
