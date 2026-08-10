import '../styles/plan-editor.css';
import { muscleGroups, getExercisesForDay, splitOptions } from '../utils/workoutData';
import { MuscleGroup, PlanDay, SplitOption } from '../utils/types';

interface PlanEditorProps {
  selectedSplit: SplitOption;
  selectedMuscles: MuscleGroup[];
  planDays: PlanDay[];
  onSplitChange: (value: SplitOption) => void;
  onMuscleToggle: (muscle: MuscleGroup) => void;
  onSavePlan: () => void;
  addExerciseRow: (dayIndex: number) => void;
  removeExerciseRow: (dayIndex: number, exerciseIndex: number) => void;
  updateExercise: (dayIndex: number, exerciseIndex: number, field: keyof PlanDay['exercises'][0], value: string | number) => void;
  planSaved: boolean;
  disabled: boolean;
}

export default function PlanEditor({
  selectedSplit,
  selectedMuscles,
  planDays,
  onSplitChange,
  onMuscleToggle,
  onSavePlan,
  addExerciseRow,
  removeExerciseRow,
  updateExercise,
  planSaved,
  disabled,
}: PlanEditorProps) {
  return (
    <section className="plan-panel">
      <div className="plan-header">
        <div>
          <h2>Workout Split & Plan</h2>
          <p>Select a split, choose goal muscles, then customize exercises for each training day.</p>
        </div>
      </div>

      <div className="plan-settings">
        <label>
          Split option
          <select value={selectedSplit} onChange={(event) => onSplitChange(event.target.value as SplitOption)}>
            {splitOptions.map((split) => (
              <option key={split} value={split}>
                {split}
              </option>
            ))}
          </select>
        </label>

        <div className="muscle-selector">
          <span>Focus muscles</span>
          <div className="muscle-grid">
            {muscleGroups.map((muscle) => (
              <label key={muscle} className={selectedMuscles.includes(muscle) ? 'muscle-chip selected' : 'muscle-chip'}>
                <input
                  type="checkbox"
                  checked={selectedMuscles.includes(muscle)}
                  onChange={() => onMuscleToggle(muscle)}
                />
                {muscle}
              </label>
            ))}
          </div>
        </div>
      </div>

      {planDays.map((planDay, dayIndex) => {
        const dayOptions = getExercisesForDay(planDay.day, selectedMuscles);
        return (
          <div key={planDay.day} className="plan-day-card">
            <div className="plan-day-header">
              <h3>{planDay.day}</h3>
              <button type="button" className="secondary-button" onClick={() => addExerciseRow(dayIndex)}>
                + Add exercise
              </button>
            </div>

            {selectedMuscles.length > 0 && dayOptions.length === 0 && (
              <p className="plan-hint">No day-specific exercises match your selected muscles. Default day options are shown below.</p>
            )}

            <div className="plan-day-grid">
              {planDay.exercises.map((exercise, exerciseIndex) => {
                const optionNames = dayOptions.includes(exercise.name) ? dayOptions : [...dayOptions, exercise.name];
                return (
                  <div key={`${planDay.day}-${exerciseIndex}`} className="exercise-row">
                    <label>
                      Exercise
                      <select
                        value={exercise.name}
                        onChange={(event) => updateExercise(dayIndex, exerciseIndex, 'name', event.target.value)}
                      >
                        {optionNames.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      Sets
                      <input
                        type="number"
                        min="1"
                        value={exercise.sets}
                        onChange={(event) => updateExercise(dayIndex, exerciseIndex, 'sets', Number(event.target.value))}
                      />
                    </label>

                    <label>
                      Reps
                      <input
                        type="number"
                        min="1"
                        value={exercise.reps}
                        onChange={(event) => updateExercise(dayIndex, exerciseIndex, 'reps', Number(event.target.value))}
                      />
                    </label>

                    <label>
                      Weight
                      <input
                        type="number"
                        min="0"
                        value={exercise.weight}
                        onChange={(event) => updateExercise(dayIndex, exerciseIndex, 'weight', Number(event.target.value))}
                      />
                    </label>

                    <button
                      type="button"
                      className="secondary-button remove-button"
                      disabled={planDay.exercises.length === 1}
                      onClick={() => removeExerciseRow(dayIndex, exerciseIndex)}
                    >
                      Remove
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      <div className="plan-actions">
        <button type="button" className="primary-button" disabled={disabled} onClick={onSavePlan}>
          Save workout plan
        </button>
        {planSaved && <span className="success-text">Plan saved successfully.</span>}
      </div>
    </section>
  );
}
