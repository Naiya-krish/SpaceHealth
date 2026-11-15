/**
 * App shell: "Orbital Scan" v2.
 *
 * Applies theme, palette, text scale and motion preferences to <html>, then
 * renders the slim mission bar, the icon rail, the current view and the
 * persistent footer disclaimer.
 *
 * Trends and Guide are lazy-loaded so the first load stays small.
 */
import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import type { MetricKey } from './content/types';
import { useAppStore, useLatestEvaluation } from './store/store';
import { MissionBar } from './components/MissionBar';
import { NavRail } from './components/NavRail';
import { DashboardView } from './components/DashboardView';
import { BodyView } from './components/BodyView';
import { CheckInForm } from './components/CheckInForm';
import { SettingsPanel } from './components/SettingsPanel';
import { ActionsList } from './components/ActionsList';
import { ReportCard } from './components/ReportCard';
import { FooterDisclaimer } from './components/FooterDisclaimer';
import { Card } from './components/Card';
import './styles/base.css';
import './styles/cards.css';
import './styles/layout.css';
// Scanner, callout, chart, form and table styles carried over from Phase 5.
import './styles/hud.css';
import './styles/motion.css';
import './styles/themes.css';

const TrendsView = lazy(() =>
  import('./components/TrendsView').then((m) => ({ default: m.TrendsView })),
);
const GuideView = lazy(() =>
  import('./components/GuideView').then((m) => ({ default: m.GuideView })),
);

export function App() {
  const theme = useAppStore((s) => s.theme);
  const palette = useAppStore((s) => s.palette);
  const textScale = useAppStore((s) => s.textScale);
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const scanlines = useAppStore((s) => s.scanlines);
  const view = useAppStore((s) => s.view);
  const setView = useAppStore((s) => s.setView);
  const goToBodyScan = useAppStore((s) => s.goToBodyScan);
  const addCheckIn = useAppStore((s) => s.addCheckIn);
  const announcement = useAppStore((s) => s.announcement);
  const completed = useAppStore((s) => s.completedActions);
  const toggleAction = useAppStore((s) => s.toggleAction);
  const history = useAppStore((s) => s.history);
  const evaluation = useLatestEvaluation();
  const [drawerMetric, setDrawerMetric] = useState<MetricKey | null>(null);

  // /body is a real URL: a reload or a bookmark on the Body page lands there,
  // and the back/forward buttons move between views. A plain static host with
  // no rewrites still works, because the server only ever serves index.html.
  useEffect(() => {
    const fromPath = (): void => {
      const path = window.location.pathname.replace(/\/+$/, '');
      if (path === '/body' || path.endsWith('/body')) setView('body');
    };
    fromPath();
    const onPop = () => fromPath();
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [setView]);

  // Apply preferences to the document root.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.palette = palette;
    root.dataset.motion = reducedMotion ? 'reduced' : 'full';
    root.style.setProperty('--fs-scale', String(textScale / 100));
  }, [theme, palette, reducedMotion, textScale]);

  const day = String(history[history.length - 1]?.day ?? 0);
  const doneToday = completed[day] ?? [];

  const openDrawer = useCallback((metric: MetricKey) => setDrawerMetric(metric), []);
  const closeDrawer = useCallback(() => setDrawerMetric(null), []);

  const onMeasure = useCallback(
    (metric: MetricKey) => {
      // Deep-link to the check-in; the stepper focuses the requested metric.
      setView('checkin');
      setDrawerMetric(null);
      window.setTimeout(() => {
        const el = document.getElementById(`step-${metric}`);
        el?.focus();
      }, 0);
    },
    [setView],
  );

  // The dashboard is the only view that must fit without scrolling.
  const noScroll = view === 'dashboard';

  return (
    <div className="app" data-scanlines={scanlines ? 'on' : 'off'}>
      <MissionBar />
      <NavRail />

      <main className="main" id="main" data-scroll={noScroll ? 'off' : 'on'}>
        {/* Live region: announces scan results and status changes. */}
        <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {announcement}
        </div>

        {/*
         * Settings and Guide do not need a check-in, so they stay reachable when
         * the history is empty. Only the data views fall back to the prompt —
         * otherwise clearing the history made Import impossible to reach.
         */}
        {view === 'body' && evaluation ? (
          <BodyView evaluation={evaluation} onSelectMetric={openDrawer} />
        ) : view === 'settings' ? (
          <SettingsPanel />
        ) : view === 'guide' ? (
          <Suspense fallback={<div className="view-loading">Loading guide…</div>}>
            <GuideView />
          </Suspense>
        ) : !evaluation ? (
          <Card title="No data yet">
            <p className="empty">
              There is no check-in data yet. Add today&apos;s values, import a saved file, or reset to
              the synthetic demo.
            </p>
            <div className="row" style={{ marginTop: 12 }}>
              <button type="button" className="btn btn--primary" onClick={() => setView('checkin')}>
                Go to check-in
              </button>
              <button type="button" className="btn" onClick={() => setView('settings')}>
                Import a saved file
              </button>
            </div>
          </Card>
        ) : view === 'dashboard' ? (
          <DashboardView
            evaluation={evaluation}
            onOpenDrawer={openDrawer}
            onMeasure={onMeasure}
            onOpenReport={() => setView('report')}
            onOpenBodyScan={goToBodyScan}
          />
        ) : view === 'checkin' ? (
          <div className="view">
            <div>
              <h1 className="view__title">Daily check-in</h1>
              <p className="view__sub">
                Enter what you measured. Leave a field alone if you did not measure it. Missing is
                not treated as zero.
              </p>
            </div>
            <CheckInForm
              onSubmit={(values, note) => {
                addCheckIn(values, note);
                setView('dashboard');
              }}
              onCancel={() => setView('dashboard')}
            />
          </div>
        ) : view === 'trends' ? (
          <Suspense fallback={<div className="view-loading">Loading trends…</div>}>
            <TrendsView evaluation={evaluation} />
          </Suspense>
        ) : view === 'actions' ? (
          <div className="view">
            <div>
              <h1 className="view__title">Today&apos;s actions</h1>
              <p className="view__sub">
                Completing actions is optional. Reporting how you feel never costs you progress.
              </p>
            </div>
            <ActionsList
              evaluation={evaluation}
              completed={doneToday}
              onToggle={toggleAction}
              showNote
            />
          </div>
        ) : view === 'report' ? (
          <div className="view">
            <div>
              <h1 className="view__title">Flight surgeon report</h1>
              <p className="view__sub">
                Copy the summary or queue it until a link is available. A reply cannot arrive in
                less than twice the one-way delay.
              </p>
            </div>
            <ReportCard evaluation={evaluation} />
          </div>
        ) : (
          <DashboardView
            evaluation={evaluation}
            onOpenDrawer={openDrawer}
            onMeasure={onMeasure}
            onOpenReport={() => setView('report')}
            onOpenBodyScan={goToBodyScan}
          />
        )}
      </main>

      <FooterDisclaimer />

      {/* The detail drawer (section 11) is the next step; until it lands, a
          selected metric opens the trend view so the click still does something. */}
      {drawerMetric ? (
        <button
          type="button"
          className="sr-only"
          tabIndex={-1}
          onClick={() => {
            closeDrawer();
            setView('trends');
          }}
        >
          View details
        </button>
      ) : null}
    </div>
  );
}
