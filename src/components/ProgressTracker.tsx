import '../styles/progress-tracker.css';
import { WorkoutDay, WorkoutEntry } from '../utils/types';

interface ProgressTrackerProps {
  selectedDay: string;
  workoutDay: WorkoutDay;
  selectedExercise: string;
  selectedSets: number;
  selectedReps: number;
  selectedWeight: number;
  currentAmount: number;
  note: string;
  lastAmount: number;
  lastDate: string;
  onExerciseChange: (value: string) => void;
  onAmountChange: (value: number) => void;
  onNoteChange: (value: string) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  disabled: boolean;
}

export default function ProgressTracker({
  selectedDay,
  workoutDay,
  selectedExercise,
  selectedSets,
  selectedReps,
  selectedWeight,
  currentAmount,
  note,
  lastAmount,
  lastDate,
  onExerciseChange,
  onAmountChange,
  onNoteChange,
  onSubmit,
  disabled,
}: ProgressTrackerProps) {
  return (
    <section className="tracker-panel">
      <div className="tracker-header">
        <div>
          <h2>{selectedDay}</h2>
          <p>{workoutDay.bodyParts}</p>
        </div>
        <div className="latest-summary">
          <p><strong>Last workout:</strong> {lastDate}</p>
          <p><strong>Last amount:</strong> {lastAmount}</p>
        </div>
      </div>

      <form className="entry-form" onSubmit={onSubmit}>
        <div className="exercise-details-row">
          <label>
            Exercise
            <select value={selectedExercise} onChange={(event) => onExerciseChange(event.target.value)}>
              {workoutDay.exercises.map((exercise) => (
                <option key={exercise} value={exercise}>
                  {exercise}
                </option>
              ))}
            </select>
          </label>

          <label>
            Sets
            <input type="number" min="1" value={selectedSets} readOnly />
          </label>

          <label>
            Reps
            <input type="number" min="1" value={selectedReps} readOnly />
          </label>

          <label>
            Weight
            <input type="number" min="0" value={selectedWeight} readOnly />
          </label>
        </div>

        <label>
          Today&apos;s amount
          <input
            type="number"
            min="0"
            value={currentAmount}
            onChange={(event) => onAmountChange(Number(event.target.value))}
            placeholder="Enter weight, reps, or score"
            required
          />
        </label>

        <label>
          Optional note
          <input
            type="text"
            value={note}
            onChange={(event) => onNoteChange(event.target.value)}
            placeholder="e.g. 4 sets, strong finish"
          />
        </label>

        <div className="summary-row">
          <p>Increase from last: <strong>{currentAmount - lastAmount}</strong></p>
        </div>

        <button type="submit" disabled={disabled}>
          Save progress
        </button>
      </form>
    </section>
  );
}
