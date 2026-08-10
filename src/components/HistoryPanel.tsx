import '../styles/history-panel.css';
import { User, WorkoutEntry } from '../utils/types';

interface HistoryPanelProps {
  authAvailable: boolean;
  user: User | null;
  selectedExercise: string;
  exerciseHistory: WorkoutEntry[];
}

export default function HistoryPanel({ authAvailable, user, selectedExercise, exerciseHistory }: HistoryPanelProps) {
  return (
    <section className="history-panel">
      <h2>Exercise History</h2>

      {!authAvailable ? (
        <p>Authentication is not configured. Please set up Google OAuth on the backend.</p>
      ) : !user ? (
        <p>Sign in to see your saved workout history.</p>
      ) : exerciseHistory.length === 0 ? (
        <p>No records yet for {selectedExercise}. Add your first entry above.</p>
      ) : (
        <div className="history-list">
          {exerciseHistory.map((entry) => (
            <article key={entry.id} className="history-entry">
              <div className="history-entry-top">
                <strong>{new Date(entry.createdAt).toLocaleDateString()}</strong>
                <span>{entry.exercise}</span>
              </div>
              <div className="history-entry-values">
                <p>Amount: {entry.amount}</p>
                <p>Change: {entry.diff >= 0 ? '+' : ''}{entry.diff}</p>
                {entry.note && <p className="note">{entry.note}</p>}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
