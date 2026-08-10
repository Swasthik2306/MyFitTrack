import { FormEvent, useEffect, useState } from 'react';
import { workoutSchedule } from '../utils/workoutData';
import Modal from './Modal';

interface ExerciseModalProps {
  open: boolean;
  selectedDay: string;
  selectedExercise: string;
  onClose: () => void;
  onSave: (payload: { exercise: string; sets: number; reps: number; weight: number }) => void;
}

export default function ExerciseModal({ open, selectedDay, selectedExercise, onClose, onSave }: ExerciseModalProps) {
  const [exercise, setExercise] = useState(selectedExercise);
  const [sets, setSets] = useState(3);
  const [reps, setReps] = useState(10);
  const [weight, setWeight] = useState(0);

  useEffect(() => {
    setExercise(selectedExercise);
    setSets(3);
    setReps(10);
    setWeight(0);
  }, [selectedExercise, selectedDay, open]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSave({ exercise, sets, reps, weight });
  }

  return (
    <Modal
      open={open}
      title={`Add exercise for ${selectedDay}`}
      onClose={onClose}
      footer={
        <button className="primary-button" type="button" onClick={() => onSave({ exercise, sets, reps, weight })}>
          Save Exercise
        </button>
      }
    >
      <form className="modal-form" onSubmit={handleSubmit}>
        <label>
          Exercise
          <select value={exercise} onChange={(event) => setExercise(event.target.value)}>
            {workoutSchedule[selectedDay]?.exercises.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <label>
          Sets
          <input type="number" min="1" value={sets} onChange={(event) => setSets(Number(event.target.value))} />
        </label>

        <label>
          Reps
          <input type="number" min="1" value={reps} onChange={(event) => setReps(Number(event.target.value))} />
        </label>

        <label>
          Weight
          <input type="number" min="0" value={weight} onChange={(event) => setWeight(Number(event.target.value))} />
        </label>
      </form>
    </Modal>
  );
}
