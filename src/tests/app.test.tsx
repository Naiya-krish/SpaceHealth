import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { useAppStore } from '../store/store';
import { SARA_DAY_94, generateSaraScenario } from '../data/synthetic';

function resetStore() {
  useAppStore.setState({
    crewName: 'Sara',
    environment: 'transit',
    history: generateSaraScenario(),
    theme: 'dark',
    palette: 'default',
    textScale: 100,
    reducedMotion: true,
    scanlines: true,
    completedActions: {},
    selectedRegion: 'brain',
    view: 'dashboard',
    synthetic: true,
    storageBlocked: false,
    storageError: null,
    announcement: '',
    lastScan: null,
    autoScan: false,
  });
}

describe('App shell (Orbital Scan v2)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetStore();
  });

  it('renders the mission bar and the greeting', () => {
    render(<App />);
    expect(screen.getByText(/astronaut health/i)).toBeInTheDocument();
    // Mission day lives in the slim mission bar now.
    const bar = screen.getByRole('banner', { name: /mission bar/i });
    expect(bar).toHaveTextContent(/Mission day/i);
    expect(bar).toHaveTextContent(/94/);
    // The greeting is the page heading.
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Sara/i);
  });

  it('shows the safety disclaimer in the persistent footer', () => {
    render(<App />);
    const footer = screen.getByRole('contentinfo', { name: /safety notice/i });
    expect(footer).toHaveTextContent(/not a medical device/i);
  });

  it('labels synthetic demo data', () => {
    render(<App />);
    expect(screen.getAllByText(/synthetic demo data/i).length).toBeGreaterThan(0);
  });

  it('shows the five body regions as focusable buttons with status in the name on /body', () => {
    useAppStore.setState({ view: 'body' });
    render(<App />);
    const brain = screen.getByRole('button', { name: /^Brain, Act/i });
    const heart = screen.getByRole('button', { name: /^Heart, Watch/i });
    expect(brain).toBeInTheDocument();
    expect(heart).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Immune,/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Metabolism,/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Bones and muscles,/i })).toBeInTheDocument();
  });

  it('reproduces the Sara day-94 scenario: heart Watch, brain Act', () => {
    useAppStore.setState({ view: 'body' });
    render(<App />);
    expect(screen.getByRole('button', { name: /^Heart, Watch/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Brain, Act/i })).toBeInTheDocument();
    // The escalation message is visible in the region panel.
    expect(screen.getAllByText(/Contact the flight surgeon/i).length).toBeGreaterThan(0);
  });

  it('keeps the scanner off the dashboard and offers a still preview instead', () => {
    render(<App />);
    // No animation stage on the dashboard: the scan lives on the Body page.
    expect(document.querySelector('.dash__scanner .scanner__stage')).toBeNull();
    const preview = document.querySelector('.body-preview__img');
    expect(preview).not.toBeNull();
    expect(preview?.getAttribute('src')).toMatch(/\/body\/hologram/);
    expect(screen.getByRole('button', { name: /open body scanner/i })).toBeInTheDocument();
  });

  it('opens the Body page with the scan from the dashboard button', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /open body scanner/i }));
    expect(document.querySelector('.body-view .scanner__stage')).not.toBeNull();
    // The page owns the scan controls.
    expect(screen.getByRole('button', { name: /^(start|replay) scan$/i })).toBeInTheDocument();
  });

  it('shows the exact day-94 values in the vitals', () => {
    render(<App />);
    expect(SARA_DAY_94.values.hr).toBe(98);
    expect(screen.getByRole('button', { name: /Heart rate: 98 bpm/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sleep: 4.5 h/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Mood: 3 \/10/i })).toBeInTheDocument();
  });

  it('every status chip has an icon and a word, not colour alone', () => {
    render(<App />);
    // The "NOT MEASURED" chip is deliberately not a status: a missing reading
    // is not normal, so it carries no status icon and no status word.
    const chips = document.querySelectorAll('.status-chip:not(.status-chip--none)');
    expect(chips.length).toBeGreaterThan(0);
    for (const chip of chips) {
      // The icon is an inline SVG; the word is always present.
      expect(chip.querySelector('svg'), chip.textContent ?? '').not.toBeNull();
      expect(chip.textContent).toMatch(/NORMAL|WATCH|ACT/);
    }
  });

  it('never shows a missing reading as normal', () => {
    render(<App />);
    // SpO2, temperature, glucose and exercise are not measured on day 94.
    const none = document.querySelectorAll('.status-chip--none');
    expect(none.length).toBeGreaterThan(0);
    for (const chip of none) {
      expect(chip.textContent).toMatch(/NO DATA/);
      expect(chip.textContent).not.toMatch(/NORMAL/);
    }
  });

  it('navigates to the guide with the keyboard', async () => {
    const user = userEvent.setup();
    render(<App />);
    const guide = screen.getByRole('button', { name: /^Guide/i });
    guide.focus();
    await user.keyboard('{Enter}');
    // The Guide view is lazy-loaded, so wait for it to mount.
    expect(
      await screen.findByRole('heading', { name: /how to use this app/i }),
    ).toBeInTheDocument();
  });

  it('completes a check-in through the form', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /^Check-in$/i }));
    const hr = screen.getByLabelText(/heart rate/i);
    await user.clear(hr);
    await user.type(hr, '72');
    await user.click(screen.getByRole('button', { name: /save check-in and scan/i }));
    // Back on the dashboard, with a new day in the mission bar.
    const bar = screen.getByRole('banner', { name: /mission bar/i });
    expect(bar).toHaveTextContent(/95/);
  });

  it('rejects an impossible heart rate', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /^Check-in$/i }));
    const hr = screen.getByLabelText(/heart rate/i);
    await user.clear(hr);
    await user.type(hr, '900');
    await user.click(screen.getByRole('button', { name: /save check-in and scan/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/between 20 and 250/i);
  });

  it('shows the report with a delay notice', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /^Report$/i }));
    const textarea = screen.getByLabelText(/flight surgeon report text/i) as HTMLTextAreaElement;
    expect(textarea.value).toMatch(/FLIGHT SURGEON REPORT/);
    expect(textarea.value).toMatch(/SYNTHETIC DEMO DATA/);
    expect(screen.getAllByText(/2x the one-way delay/i).length).toBeGreaterThan(0);
  });

  it('switches theme and palette from settings', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /^Settings$/i }));
    await user.selectOptions(screen.getByLabelText(/status palette/i), 'cb-safe');
    expect(document.documentElement.dataset.palette).toBe('cb-safe');
    await user.selectOptions(screen.getByLabelText(/^theme$/i), 'light');
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('has a live region for scan announcements', () => {
    render(<App />);
    const live = document.querySelector('[role="status"][aria-live="polite"]');
    expect(live).not.toBeNull();
  });

  it('replaces the readiness score with a status donut that counts real states', () => {
    render(<App />);
    const donut = screen.getByRole('img', { name: /status overview:/i });
    // The donut must agree with the engine, not invent a score.
    const label = donut.getAttribute('aria-label') ?? '';
    expect(label).toMatch(/act/i);
    expect(label).toMatch(/watch/i);
    expect(label).toMatch(/normal/i);
    expect(label).toMatch(/no data/i);
    expect(document.querySelector('.ring')).toBeNull();
  });

  it('keeps the nav rail items labelled', () => {
    render(<App />);
    const nav = screen.getByRole('navigation', { name: /main sections/i });
    for (const label of [
      'Dashboard',
      'Check-in',
      'Body',
      'Trends',
      'Actions',
      'Report',
      'Guide',
      'Settings',
    ]) {
      expect(within(nav).getByRole('button', { name: new RegExp(`^${label}$`, 'i') })).toBeInTheDocument();
    }
  });
});
