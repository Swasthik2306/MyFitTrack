import { MuscleGroup } from '../utils/types';
import Modal from './Modal';

interface ScheduleModalProps {
  open: boolean;
  selectedDay: string;
  selectedMuscles: MuscleGroup[];
  isRestDay: boolean;
  onMuscleToggle: (muscle: MuscleGroup) => void;
  onRestDayToggle: (isRest: boolean) => void;
  onSave: () => void;
  onClose: () => void;
}

export default function ScheduleModal({
  open,
  selectedDay,
  selectedMuscles,
  isRestDay,
  onMuscleToggle,
  onRestDayToggle,
  onSave,
  onClose,
}: ScheduleModalProps) {
  return (
    <Modal
      open={open}
      title={`Edit schedule for ${selectedDay}`}
      onClose={onClose}
      footer={
        <button className="primary-button" type="button" onClick={onSave}>
          Save Schedule
        </button>
      }
    >
      <p>Select muscles to focus on and choose your rest day for this schedule.</p>
      <div className="modal-section">
        <span className="modal-label">Muscle groups</span>
        <div className="modal-grid">
          {(
            [
              'Chest',
              'Back',
              'Shoulders',
              'Leg',
              'Core',
              'Abs',
              'Biceps',
              'Triceps',
              'Arms',
              'Forearms',
            ] as MuscleGroup[]
          ).map((muscle) => (
            <label key={muscle} className={selectedMuscles.includes(muscle) ? 'modal-chip selected' : 'modal-chip'}>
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

      <div className="modal-section">
        <label className="modal-checkbox-label">
          <input
            type="checkbox"
            checked={isRestDay}
            onChange={(event) => onRestDayToggle(event.target.checked)}
          />
          Set this day as Rest Day
        </label>
      </div>
    </Modal>
  );
}
