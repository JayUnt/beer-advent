import { useCallback, useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { APP_TITLE, SHEET_URL } from './config';
import { beerFor, participantForDay } from './data/participants';
import { AdminModal } from './components/AdminModal';
import { BeerPhotoModal } from './components/BeerPhotoModal';
import { RateBeerModal } from './components/RateBeerModal';
import { ratingsForDay } from './lib/ratings';
import { Countdown } from './components/Countdown';
import { DevPanel } from './components/DevPanel';
import { HistoryList } from './components/HistoryList';
import { ScratchCard } from './components/ScratchCard';
import { Snow } from './components/Snow';
import { TabBar, type Tab } from './components/TabBar';
import { useSheetData } from './hooks/useSheetData';
import { currentOverride, getEventState, getNow } from './lib/dates';
import { loadRevealed, saveRevealed } from './lib/storage';
import { hasUnwrappedPhoto } from './lib/unwrapped';

const preview = currentOverride() !== null;

function useNow(intervalMs: number): Date {
  const [now, setNow] = useState(getNow);
  useEffect(() => {
    const id = setInterval(() => setNow(getNow()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export default function App() {
  const { data, loading, refresh } = useSheetData();
  const { event, participants, prep } = data;

  const [revealed, setRevealed] = useState<number[]>(() => loadRevealed(preview));
  const [tab, setTab] = useState<Tab>('today');
  const [devOpen, setDevOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [photoDay, setPhotoDay] = useState<number | null>(null);
  const [rateDay, setRateDay] = useState<number | null>(null);
  const taps = useRef({ count: 0, last: 0 });

  // Tick every second while counting down, otherwise just watch for midnight.
  const [fast, setFast] = useState(true);
  const now = useNow(fast ? 1000 : 30_000);
  const state = getEventState(now, event);
  useEffect(() => setFast(state.phase === 'before'), [state.phase]);

  const markRevealed = useCallback((day: number) => {
    setRevealed((prev) => {
      if (prev.includes(day)) return prev;
      const next = [...prev, day];
      saveRevealed(preview, next);
      return next;
    });
  }, []);

  // Tapping any [data-dev-tap] element 5 times quickly opens the admin screen.
  function handleTap(e: MouseEvent) {
    if (!(e.target as HTMLElement).closest('[data-dev-tap]')) return;
    const t = performance.now();
    taps.current.count = t - taps.current.last < 700 ? taps.current.count + 1 : 1;
    taps.current.last = t;
    if (taps.current.count >= 5) {
      taps.current.count = 0;
      setAdminOpen(true);
    }
  }

  const person = participantForDay(state.day, participants);
  const isFinale = state.phase === 'active' && state.day === event.totalDays;

  let body;
  if (loading) {
    body = (
      <main className="screen center-screen">
        <p className="subtle">Loading…</p>
      </main>
    );
  } else if (state.phase === 'before') {
    body = <Countdown now={now} event={event} participants={participants} prep={prep} />;
  } else if (tab === 'history') {
    body = (
      <HistoryList
        currentDay={state.day}
        eventOver={state.phase === 'after' || state.phase === 'nudge'}
        revealed={revealed}
        onSelectToday={() => setTab('today')}
        onViewPhoto={setPhotoDay}
        onRate={setRateDay}
        event={event}
        participants={participants}
        ratings={data.ratings}
      />
    );
  } else if (state.phase === 'nudge') {
    body = (
      <main className="screen center-screen">
        <Snow />
        <div className="big-emoji">🍺</div>
        <h2 className="screen-title" data-dev-tap>
          It's almost that time of year already?!
        </h2>
        <p className="subtle">Maybe you should bug Jason to kick it off</p>
      </main>
    );
  } else if (state.phase === 'after') {
    body = (
      <main className="screen center-screen">
        <Snow />
        <div className="big-emoji">🎄</div>
        <h2 className="screen-title">That's a wrap!</h2>
        <p className="subtle">
          All {event.totalDays} beers have been opened. Merry Christmas! Check the history to see who
          gave what.
        </p>
      </main>
    );
  } else {
    body = (
      <main className="screen today-screen">
        <Snow count={22} />
        <header className="today-header">
          <h1 className="app-title" data-dev-tap>
            {APP_TITLE}
          </h1>
          <p className="subtle">
            {isFinale ? 'The grand finale! Open your last beer.' : 'Open your beer, then scratch to see who gave it.'}
          </p>
        </header>
        {person && (
          <ScratchCard
            key={state.day}
            day={state.day}
            number={person.number}
            name={person.name}
            revealed={revealed.includes(state.day)}
            onReveal={() => markRevealed(state.day)}
            hasPhoto={hasUnwrappedPhoto(state.day, person)}
            onViewPhoto={() => setPhotoDay(state.day)}
            onRate={SHEET_URL ? () => setRateDay(state.day) : undefined}
            ratingCount={ratingsForDay(data.ratings, state.day).length}
          />
        )}
      </main>
    );
  }

  return (
    <div className="app" onClick={handleTap}>
      {preview && (
        <button type="button" className="preview-banner" onClick={() => setDevOpen(true)}>
          Previewing {now.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} (tap to
          change)
        </button>
      )}
      {body}
      {!loading && state.phase !== 'before' && (
        <TabBar
          tab={tab}
          onChange={setTab}
          todayLabel={
            state.phase === 'nudge'
              ? 'Next Year'
              : state.phase === 'after'
                ? 'Finale'
                : `Day ${state.day}`
          }
        />
      )}
      {devOpen && <DevPanel onClose={() => setDevOpen(false)} />}
      {adminOpen && SHEET_URL && (
        <AdminModal
          participants={participants}
          defaultDay={state.phase === 'active' ? state.day : 1}
          sheetUrl={SHEET_URL}
          onSaved={refresh}
          onOpenDevPanel={() => setDevOpen(true)}
          onClose={() => setAdminOpen(false)}
        />
      )}
      {photoDay !== null && (
        <BeerPhotoModal
          day={photoDay}
          name={participantForDay(photoDay, participants)?.name}
          beer={beerFor(participantForDay(photoDay, participants))}
          participant={participantForDay(photoDay, participants)}
          onClose={() => setPhotoDay(null)}
        />
      )}
      {rateDay !== null && SHEET_URL && (
        <RateBeerModal
          day={rateDay}
          giver={participantForDay(rateDay, participants)?.name ?? `Beer ${rateDay}`}
          beer={beerFor(participantForDay(rateDay, participants))}
          ratings={ratingsForDay(data.ratings, rateDay)}
          sheetUrl={SHEET_URL}
          onSaved={refresh}
          onClose={() => setRateDay(null)}
        />
      )}
    </div>
  );
}
