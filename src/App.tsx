import { useEffect, useMemo, useState } from 'react';

type WorkoutDay = {
  label: string;
  bodyParts: string;
  exercises: string[];
};

type WorkoutEntry = {
  id: number;
  day: string;
  exercise: string;
  amount: number;
  diff: number;
  note: string;
  createdAt: string;
};

type User = {
  id: number;
  name: string;
  email: string;
};

type WorkoutHistory = Record<string, WorkoutEntry[]>;

const workoutSchedule: Record<string, WorkoutDay> = {
  Monday: {
    label: 'Chest + Triceps',
    bodyParts: 'Chest / Triceps',
    exercises: ['Bench Press', 'Incline Dumbbell Press', 'Tricep Dips', 'Cable Fly'],
  },
  Tuesday: {
    label: 'Back + Biceps',
    bodyParts: 'Back / Biceps',
    exercises: ['Pull-ups', 'Barbell Row', 'Bicep Curl', 'Lat Pulldown'],
  },
  Wednesday: {
    label: 'Shoulders + Abs',
    bodyParts: 'Shoulders / Abs',
    exercises: ['Overhead Press', 'Lateral Raise', 'Plank', 'Cable Crunch'],
  },
  Thursday: {
    label: 'Legs',
    bodyParts: 'Legs',
    exercises: ['Squat', 'Deadlift', 'Leg Press', 'Walking Lunge'],
  },
  Friday: {
    label: 'Upper Body',
    bodyParts: 'Upper Body',
    exercises: ['Push Ups', 'Pull Ups', 'Dumbbell Row', 'Incline Bench'],
  },
  Saturday: {
    label: 'Arms',
    bodyParts: 'Arms',
    exercises: ['Hammer Curl', 'Tricep Extension', 'Concentration Curl', 'Skull Crushers'],
  },
};

function getHistoryKey(day: string, exercise: string) {
  return `${day}-${exercise}`;
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authAvailable, setAuthAvailable] = useState<boolean>(true);
  const [selectedDay, setSelectedDay] = useState<keyof typeof workoutSchedule>('Monday');
  const [selectedExercise, setSelectedExercise] = useState<string>(workoutSchedule.Monday.exercises[0]);
  const [currentAmount, setCurrentAmount] = useState<number>(0);
  const [note, setNote] = useState<string>('');
  const [history, setHistory] = useState<WorkoutHistory>({});
  const [error, setError] = useState<string | null>(null);

  const selectedKey = getHistoryKey(selectedDay, selectedExercise);

  const exerciseHistory = useMemo(() => history[selectedKey] ?? [], [history, selectedKey]);
  const lastEntry = exerciseHistory[0] ?? null;
  const lastAmount = lastEntry ? lastEntry.amount : 0;
  const lastDate = lastEntry ? new Date(lastEntry.createdAt).toLocaleDateString() : 'No previous workout';

  useEffect(() => {
    const exercises = workoutSchedule[selectedDay].exercises;
    setSelectedExercise((prev) => (exercises.includes(prev) ? prev : exercises[0]));
  }, [selectedDay]);

  useEffect(() => {
    async function loadSession() {
      try {
        const response = await fetch('/auth/session', { credentials: 'include' });
        if (response.status === 501) {
          setAuthAvailable(false);
          return;
        }

        const data = await response.json();
        if (data.user) {
          setUser(data.user);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    loadSession();
  }, []);

  useEffect(() => {
    if (!user) {
      return;
    }

    async function loadHistory() {
      try {
        const response = await fetch(
          `/api/me/history?day=${encodeURIComponent(selectedDay)}&exercise=${encodeURIComponent(selectedExercise)}`,
          { credentials: 'include' }
        );
        if (!response.ok) {
          throw new Error('Failed to fetch history');
        }

        const entries: WorkoutEntry[] = await response.json();
        setHistory((prev) => ({
          ...prev,
          [selectedKey]: entries,
        }));
      } catch (err) {
        setError('Unable to load history. Please sign in again if needed.');
      }
    }

    loadHistory();
  }, [user, selectedDay, selectedExercise, selectedKey]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!user) {
      setError(authAvailable ? 'Please sign in with Google to save your workout progress.' : 'Authentication is not configured. Please verify backend settings.');
      return;
    }

    const diff = currentAmount - lastAmount;

    try {
      const response = await fetch('/api/me/history', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          day: selectedDay,
          exercise: selectedExercise,
          amount: currentAmount,
          diff,
          note,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save workout');
      }

      const entry: WorkoutEntry = await response.json();
      setHistory((prev) => ({
        ...prev,
        [selectedKey]: [entry, ...(prev[selectedKey] ?? [])],
      }));
      setCurrentAmount(0);
      setNote('');
    } catch (err) {
      console.error(err);
      setError('Could not save workout progress.');
    }
  }

  function handleLogin() {
    window.location.href = '/auth/google';
  }

  async function handleLogout() {
    await fetch('/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
    setUser(null);
    setHistory({});
  }

  if (loading) {
    return <div className="app-shell"><p>Loading…</p></div>;
  }

  return (
    <div className="app-shell">
      <header>
        <div className="top-row">
          <div>
            <h1>MyFitTrack</h1>
            <p>Track your gym progress with Google sign-in and store your workouts in Postgres.</p>
          </div>
          <div className="auth-panel">
            {user ? (
              <>
                <p>Signed in as <strong>{user.name}</strong></p>
                <button className="secondary-button" onClick={handleLogout}>Sign out</button>
              </>
            ) : (
              <button className="primary-button" onClick={handleLogin}>Sign in with Google</button>
            )}
          </div>
        </div>
      </header>

      {error && <div className="message error">{error}</div>}

      <section className="schedule-panel">
        <h2>Weekly Schedule</h2>
        <div className="day-grid">
          {Object.entries(workoutSchedule).map(([day, workout]) => (
            <button
              key={day}
              className={day === selectedDay ? 'day-card active' : 'day-card'}
              onClick={() => setSelectedDay(day as keyof typeof workoutSchedule)}
            >
              <strong>{day}</strong>
              <span>{workout.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="tracker-panel">
        <div className="tracker-header">
          <div>
            <h2>{selectedDay}</h2>
            <p>{workoutSchedule[selectedDay].bodyParts}</p>
          </div>
          <div className="latest-summary">
            <p><strong>Last workout:</strong> {lastDate}</p>
            <p><strong>Last amount:</strong> {lastAmount}</p>
          </div>
        </div>

        <form className="entry-form" onSubmit={handleSubmit}>
          <label>
            Exercise
            <select value={selectedExercise} onChange={(e) => setSelectedExercise(e.target.value)}>
              {workoutSchedule[selectedDay].exercises.map((exercise) => (
                <option key={exercise} value={exercise}>
                  {exercise}
                </option>
              ))}
            </select>
          </label>

          <label>
            Today&apos;s amount
            <input
              type="number"
              min="0"
              value={currentAmount}
              onChange={(e) => setCurrentAmount(Number(e.target.value))}
              placeholder="Enter weight, reps, or score"
              required
            />
          </label>

          <label>
            Optional note
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. 4 sets, strong finish"
            />
          </label>

          <div className="summary-row">
            <p>Increase from last: <strong>{currentAmount - lastAmount}</strong></p>
          </div>

          <button type="submit" disabled={!user}>Save progress</button>
        </form>
      </section>

      <section className="history-panel">
        <h2>Exercise History</h2>
        {!authAvailable ? (
          <p>Authentication is not configured. Please set your Google OAuth client ID and secret in the backend.</p>
        ) : !user ? (
          <p>Sign in to see your saved workout history.</p>
        ) : exerciseHistory.length === 0 ? (
          <p>No records yet for {selectedExercise}. Add your first entry above.</p>
        ) : (
          <div className="history-list">
            {exerciseHistory.map((entry) => (
              <article key={entry.id} className="history-entry">
                <div>
                  <strong>{new Date(entry.createdAt).toLocaleDateString()}</strong>
                  <span>{entry.exercise}</span>
                </div>
                <div>
                  <p>Amount: {entry.amount}</p>
                  <p>Change: {entry.diff >= 0 ? '+' : ''}{entry.diff}</p>
                  {entry.note && <p className="note">{entry.note}</p>}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default App;
