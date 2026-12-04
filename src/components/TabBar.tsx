export type Tab = 'today' | 'history';

interface Props {
  tab: Tab;
  onChange: (tab: Tab) => void;
  todayLabel: string;
}

export function TabBar({ tab, onChange, todayLabel }: Props) {
  return (
    <nav className="tabbar" aria-label="Main">
      <button
        type="button"
        className={tab === 'today' ? 'tab tab--active' : 'tab'}
        onClick={() => onChange('today')}
        aria-current={tab === 'today' ? 'page' : undefined}
      >
        <span className="tab-icon" aria-hidden="true">
          🍺
        </span>
        {todayLabel}
      </button>
      <button
        type="button"
        className={tab === 'history' ? 'tab tab--active' : 'tab'}
        onClick={() => onChange('history')}
        aria-current={tab === 'history' ? 'page' : undefined}
      >
        <span className="tab-icon" aria-hidden="true">
          📜
        </span>
        History
      </button>
    </nav>
  );
}
