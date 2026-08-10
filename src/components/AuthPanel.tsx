import '../styles/auth-panel.css';
import { User } from '../utils/types';

interface AuthPanelProps {
  user: User | null;
  onLogin: () => void;
  onLogout: () => void;
}

export default function AuthPanel({ user, onLogin, onLogout }: AuthPanelProps) {
  return (
    <div className="auth-panel">
      {user ? (
        <>
          <div className="auth-info">
            <span>Signed in as</span>
            <strong>{user.name}</strong>
          </div>
          <button className="secondary-button" onClick={onLogout} type="button">
            Sign out
          </button>
        </>
      ) : (
        <button className="primary-button" onClick={onLogin} type="button">
          Sign in with Google
        </button>
      )}
    </div>
  );
}
