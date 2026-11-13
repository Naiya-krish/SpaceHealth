/**
 * NavRail: the left icon rail (a bottom tab bar on mobile).
 * Icons plus visible labels; every item is a real button with aria-current.
 */
import type { View } from '../store/store';
import { useAppStore } from '../store/store';
import {
  ActionsIcon,
  BodyIcon,
  GridIcon,
  GuideIcon,
  ReportIcon,
  ScanIcon,
  SettingsIcon,
  TrendIcon,
} from './icons';

const ITEMS: Array<{ view: View; label: string; Icon: typeof GridIcon }> = [
  { view: 'dashboard', label: 'Dashboard', Icon: GridIcon },
  { view: 'checkin', label: 'Check-in', Icon: ScanIcon },
  { view: 'body', label: 'Body', Icon: BodyIcon },
  { view: 'trends', label: 'Trends', Icon: TrendIcon },
  { view: 'actions', label: 'Actions', Icon: ActionsIcon },
  { view: 'report', label: 'Report', Icon: ReportIcon },
  { view: 'guide', label: 'Guide', Icon: GuideIcon },
  { view: 'settings', label: 'Settings', Icon: SettingsIcon },
];

export function NavRail() {
  const view = useAppStore((s) => s.view);
  const setView = useAppStore((s) => s.setView);

  return (
    <nav className="nav-rail" aria-label="Main sections">
      {ITEMS.map(({ view: itemView, label, Icon }) => (
        <button
          key={itemView}
          type="button"
          className="nav-rail__item"
          aria-current={view === itemView ? 'page' : undefined}
          onClick={() => setView(itemView)}
        >
          <Icon size={20} />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
