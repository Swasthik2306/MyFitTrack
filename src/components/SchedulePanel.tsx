import '../styles/schedule-panel.css';
import { workoutSchedule } from '../utils/workoutData';

interface SchedulePanelProps {
  selectedDay: string;
  restDays: string[];
  dayMuscleSelections: Record<string, string[]>;
  onCardClick: (day: string) => void;
}

export default function SchedulePanel({ selectedDay, restDays, dayMuscleSelections, onCardClick }: SchedulePanelProps) {
  return (
    <section className="schedule-panel">
      <h2>Weekly Schedule</h2>
      <div className="day-grid">
        {Object.keys(workoutSchedule).map((day) => {
          const isRest = restDays.includes(day);
          const isActive = day === selectedDay;
          const muscleText = dayMuscleSelections[day]?.length
            ? `(${dayMuscleSelections[day].join(' + ')})`
            : '';
          return (
            <button
              key={day}
              type="button"
              className={`day-card${isActive ? ' active' : ''}${isRest ? ' rest-day' : ''}`}
              onClick={() => onCardClick(day)}
            >
              <strong>{day}</strong>
              {isRest ? <small>Rest Day</small> : muscleText ? <small>{muscleText}</small> : null}
            </button>
          );
        })}
      </div>
    </section>
  );
}
