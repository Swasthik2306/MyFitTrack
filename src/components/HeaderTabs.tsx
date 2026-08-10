import '../styles/header-tabs.css';
import { User } from '../utils/types';

interface HeaderTabsProps {
  activeTab: 'Workout Plan' | 'Schedule';
  onTabClick: (tab: 'Workout Plan' | 'Schedule') => void;
  user: User | null;
  onLogin: () => void;
  onLogout: () => void;
}

export default function HeaderTabs({ activeTab, onTabClick, user, onLogin, onLogout }: HeaderTabsProps) {
  return (
    <div className="header-row">
      <div>
        <h1>MyFitTrack</h1>
      </div>

      <nav className="tab-nav">
        {(['Schedule','Workout Plan'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            className={tab === activeTab ? 'tab-button active' : 'tab-button'}
            onClick={() => onTabClick(tab)}
          >
            {tab}
          </button>
        ))}
      </nav>

      <div className="profile-panel">
        {user ? (
          <div className="profile-chip">SA</div>
        ) : (
          <button className="primary-button" type="button" onClick={onLogin}>
            Sign in with Google
          </button>
        )}
        {user && (
          <button className="secondary-button" type="button" onClick={onLogout}>
            Sign out
          </button>
        )}
      </div>
    </div>
  );
}
