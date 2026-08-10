import { useEffect, useMemo, useState } from 'react';
import HeaderTabs from '../components/HeaderTabs';
import HistoryPanel from '../components/HistoryPanel';
import ScheduleModal from '../components/ScheduleModal';
import SchedulePanel from '../components/SchedulePanel';
import {
  buildPlanDays,
  parseFocusMuscles,
  splitDaysMap,
  workoutSchedule,
  exerciseLibrary,
} from '../utils/workoutData';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { MuscleGroup, PlanDay, SplitOption, User, WorkoutEntry } from '../utils/types';
import '../styles/plan-editor.css';
import '../styles/schedule-panel.css';
import '../styles/auth-panel.css';
import '../styles/progress-tracker.css';
import '../styles/history-panel.css';
import '../styles/header-tabs.css';
import '../styles/modal.css';

const defaultSplit: SplitOption = '6 days split';
const defaultDay = 'Monday';

function getHistoryKey(day: string, exercise: string) {
  return `${day}-${exercise}`;
}

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authAvailable, setAuthAvailable] = useState(true);
  const [selectedDay, setSelectedDay] = useState(defaultDay);
  const [selectedExercise, setSelectedExercise] = useState(workoutSchedule[defaultDay].exercises[0]);
  const [currentAmount, setCurrentAmount] = useState(0);
  const [note, setNote] = useState('');
  const [history, setHistory] = useState<Record<string, WorkoutEntry[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [selectedSplit, setSelectedSplit] = useState<SplitOption>(defaultSplit);
  const [selectedMuscles, setSelectedMuscles] = useState<MuscleGroup[]>([]);
  const [dayMuscleSelections, setDayMuscleSelections] = useState<Record<string, MuscleGroup[]>>({});
  const [restDays, setRestDays] = useState<string[]>(['Sunday']);
  const [planDays, setPlanDays] = useState<PlanDay[]>(buildPlanDays(defaultSplit));
  const [planSaved, setPlanSaved] = useState(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'Schedule' | 'Workout Plan'>('Workout Plan');
  const [selectedSets, setSelectedSets] = useState(3);
  const [selectedReps, setSelectedReps] = useState(10);
  const [selectedWeight, setSelectedWeight] = useState(0);

  const selectedKey = useMemo(() => getHistoryKey(selectedDay, selectedExercise), [selectedDay, selectedExercise]);
  const exerciseHistory = history[selectedKey] ?? [];
  const lastEntry = exerciseHistory[0] ?? null;
  const lastAmount = lastEntry?.amount ?? 0;
  const lastDate = lastEntry ? new Date(lastEntry.createdAt).toLocaleDateString() : 'No previous workout';

  useEffect(() => {
    const dayExercises = workoutSchedule[selectedDay].exercises;
    setSelectedExercise((prev) => (dayExercises.includes(prev) ? prev : dayExercises[0]));
    setSelectedMuscles(dayMuscleSelections[selectedDay] ?? []);
  }, [selectedDay, dayMuscleSelections]);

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
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }

    loadSession();

    const savedMuscles = localStorage.getItem('myfittrack.focusMuscles');
    const savedDayMuscleSelections = localStorage.getItem('myfittrack.dayMuscleSelections');
    const savedRestDays = localStorage.getItem('myfittrack.restDays');

    if (savedDayMuscleSelections) {
      try {
        const parsed = JSON.parse(savedDayMuscleSelections) as Record<string, MuscleGroup[]>;
        setDayMuscleSelections(parsed);
        setSelectedMuscles(parsed[defaultDay] ?? []);
      } catch {
        console.warn('Unable to load saved day muscle selections');
      }
    } else if (savedMuscles) {
      setSelectedMuscles(parseFocusMuscles(savedMuscles));
    }

    if (savedRestDays) {
      try {
        setRestDays(JSON.parse(savedRestDays));
      } catch {
        console.warn('Unable to parse saved rest days');
      }
    }
  }, []);

  useEffect(() => {
    if (!user) {
      return;
    }

    async function loadPlan() {
      try {
        const response = await fetch('/api/me/plan', { credentials: 'include' });
        if (!response.ok) {
          return;
        }

        const data = await response.json();
        if (!data) {
          return;
        }

        setSelectedSplit(data.split as SplitOption);
        setSelectedMuscles(data.focusMuscles ?? []);
        setPlanDays(
          (data.planDays ?? []).map((day: any) => ({
            day: day.day,
            exercises: (day.exercises ?? []).map((exercise: any) => ({
              name: exercise.name,
              sets: exercise.sets,
              reps: exercise.reps,
              weight: exercise.weight,
            })),
          }))
        );
      } catch (error) {
        console.error('Could not load plan', error);
      }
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
        setHistory((current) => ({
          ...current,
          [selectedKey]: entries,
        }));
      } catch (error) {
        setError('Unable to load history. Please sign in again if needed.');
      }
    }

    loadPlan();
    loadHistory();
  }, [user, selectedDay, selectedExercise, selectedKey]);

  useEffect(() => {
    setPlanDays((current) => {
      const desiredDays = splitDaysMap[selectedSplit];
      return desiredDays.map((day, index) => {
        const existing = current[index];
        return {
          day,
          exercises: existing?.exercises.length
            ? existing.exercises
            : buildPlanDays(selectedSplit, selectedMuscles)[index].exercises,
        };
      });
    });
  }, [selectedSplit, selectedMuscles]);

  function handleMuscleToggle(muscle: MuscleGroup) {
    setSelectedMuscles((current) =>
      current.includes(muscle) ? current.filter((item) => item !== muscle) : [...current, muscle]
    );
  }

  function handleRestDayToggle(isRest: boolean) {
    setRestDays((current) => {
      if (isRest) {
        return current.includes(selectedDay) ? current : [...current, selectedDay];
      }
      return current.filter((day) => day !== selectedDay);
    });
  }

  function closeScheduleModal() {
    setScheduleModalOpen(false);
  }

  function handleDayClick(day: string) {
    setSelectedDay(day);
    setScheduleModalOpen(true);
  }

  function handleSaveSchedule() {
    setDayMuscleSelections((current) => {
      const updated = selectedMuscles.length ? { ...current, [selectedDay]: selectedMuscles } : { ...current };
      if (!selectedMuscles.length) {
        delete updated[selectedDay];
      }
      localStorage.setItem('myfittrack.dayMuscleSelections', JSON.stringify(updated));
      return updated;
    });
    localStorage.setItem('myfittrack.restDays', JSON.stringify(restDays));
    setScheduleModalOpen(false);
    toast.success('Schedule saved successfully.');
  }

  async function handleSaveRecord() {
    setError(null);

    if (!user) {
      setError('Sign in with Google to save workout records.');
      return null;
    }

    if (!selectedExercise) {
      setError('Choose an exercise.');
      return null;
    }

    if (selectedSets <= 0 || selectedReps <= 0 || selectedWeight < 0) {
      setError('Sets, reps, and weight must be valid numbers.');
      return null;
    }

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
          sets: selectedSets,
          reps: selectedReps,
          weight: selectedWeight,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save workout');
      }

      const entry: WorkoutEntry = await response.json();
      setHistory((current) => ({
        ...current,
        [selectedKey]: [entry, ...(current[selectedKey] ?? [])],
      }));
      toast.success('Workout recorded.');
      return entry;
    } catch (error) {
      console.error(error);
      setError('Could not save workout.');
      return null;
    }
  }

  async function handleSavePlan() {
    setError(null);
    setPlanSaved(false);

    if (!user) {
      setError('Sign in with Google first to save your split and plan.');
      return;
    }

    try {
      const response = await fetch('/api/me/plan', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          split: selectedSplit,
          focusMuscles: selectedMuscles,
          planDays,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save plan');
      }

      setPlanSaved(true);
    } catch (error) {
      console.error(error);
      setError('Could not save workout plan.');
    }
  }

  function handleLogin() {
    window.location.href = '/auth/google';
  }

  async function handleLogout() {
    if (user && (selectedWeight > 0 || selectedSets !== 3 || selectedReps !== 10)) {
      await handleSaveRecord();
    }

    await fetch('/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
    setUser(null);
    setHistory({});
    setSelectedSets(3);
    setSelectedReps(10);
    setSelectedWeight(0);
    setSelectedExercise(workoutSchedule[selectedDay].exercises[0]);
  }

  function updateExercise(dayIndex: number, exerciseIndex: number, field: keyof PlanDay['exercises'][0], value: string | number) {
    setPlanDays((current) =>
      current.map((planDay, idx) => {
        if (idx !== dayIndex) return planDay;
        return {
          ...planDay,
          exercises: planDay.exercises.map((exercise, exIdx) =>
            exIdx !== exerciseIndex
              ? exercise
              : {
                  ...exercise,
                  [field]: field === 'name' ? String(value) : Number(value),
                }
          ),
        };
      })
    );
  }

  function addExerciseRow(dayIndex: number) {
    setPlanDays((current) =>
      current.map((planDay, idx) =>
        idx !== dayIndex
          ? planDay
          : {
              ...planDay,
              exercises: [...planDay.exercises, buildPlanDays(selectedSplit, selectedMuscles)[idx].exercises[0]],
            }
      )
    );
  }

  function removeExerciseRow(dayIndex: number, exerciseIndex: number) {
    setPlanDays((current) =>
      current.map((planDay, idx) => {
        if (idx !== dayIndex) return planDay;
        return {
          ...planDay,
          exercises: planDay.exercises.filter((_, exIdx) => exIdx !== exerciseIndex),
        };
      })
    );
  }

  if (loading) {
    return <div className="app-shell"><p>Loading…</p></div>;
  }

  return (
    <div className="app-shell">
      <header>
        <HeaderTabs
          activeTab={activeTab}
          onTabClick={setActiveTab}
          user={user}
          onLogin={handleLogin}
          onLogout={handleLogout}
        />
      </header>

      {error && <div className="message error">{error}</div>}
      <ToastContainer position="top-right" autoClose={3000} hideProgressBar closeOnClick pauseOnHover />

      <SchedulePanel
        selectedDay={selectedDay}
        restDays={restDays}
        dayMuscleSelections={dayMuscleSelections}
        onCardClick={handleDayClick}
      />

      <section className="workout-recorder">
        <h3>Record Workout</h3>
        <div className="recorder-row">
          <div>
            <div className="muted">Date</div>
            <div>{new Date().toLocaleDateString()} — {new Date().toLocaleDateString(undefined, { weekday: 'long' })}</div>
          </div>
          <div>
            <div className="muted">Muscles</div>
            <div>{selectedMuscles.length ? selectedMuscles.join(' + ') : 'None selected'}</div>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSaveRecord();
          }}
        >
          <div className="recorder-grid">
            <div>
              <label className="muted">Exercise</label>
              <input
                list="exercise-list"
                value={selectedExercise}
                onChange={(e) => setSelectedExercise(e.target.value)}
                placeholder="Search exercise..."
              />
              <datalist id="exercise-list">
                {exerciseLibrary.map((ex) => (
                  <option key={ex.name} value={ex.name} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="muted">Sets</label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={String(selectedSets)}
                onChange={(e) => {
                  const v = e.target.value.replace(/[^0-9]/g, '');
                  setSelectedSets(v ? Number(v) : 0);
                }}
              />
            </div>

            <div>
              <label className="muted">Reps</label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                list="reps-list"
                value={String(selectedReps)}
                onChange={(e) => {
                  const v = e.target.value.replace(/[^0-9]/g, '');
                  setSelectedReps(v ? Number(v) : 0);
                }}
              />
              <datalist id="reps-list">
                <option value="10" />
                <option value="12" />
                <option value="15" />
              </datalist>
            </div>

            <div>
              <label className="muted">Weight (kg)</label>
              <input
                type="text"
                inputMode="decimal"
                pattern="[0-9]*\.?[0-9]*"
                value={String(selectedWeight)}
                onChange={(e) => {
                  const v = e.target.value.replace(/[^0-9.]/g, '');
                  setSelectedWeight(v ? Number(v) : 0);
                }}
              />
            </div>
          </div>

          <div style={{ marginTop: 12 }}>
            <button className="primary-button" type="submit">Save Record</button>
          </div>
        </form>
      </section>

      <HistoryPanel
        authAvailable={authAvailable}
        user={user}
        selectedExercise={selectedExercise}
        exerciseHistory={exerciseHistory}
      />

      <ScheduleModal
        open={scheduleModalOpen}
        selectedDay={selectedDay}
        selectedMuscles={selectedMuscles}
        isRestDay={restDays.includes(selectedDay)}
        onMuscleToggle={handleMuscleToggle}
        onRestDayToggle={handleRestDayToggle}
        onSave={handleSaveSchedule}
        onClose={closeScheduleModal}
      />
    </div>
  );
}
