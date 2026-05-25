import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { LineMover } from '../types';
import OddsBadge from '../components/OddsBadge';
import { SPORTS, DEFAULT_SPORT_KEY } from '../constants/sports';

export default function Dashboard() {
  const [movers, setMovers] = useState<LineMover[]>([]);
  const [message, setMessage] = useState('');
  const [selectedSport, setSelectedSport] = useState(
    localStorage.getItem('preferredSport') || DEFAULT_SPORT_KEY
  );
  const [isRefreshing, setIsRefreshing] = useState(false);

  async function load(sportKey = selectedSport) {
    const data = await api<LineMover[]>(`/line-movers?sport=${sportKey}`);
    setMovers(data);
  }

  async function refreshOdds() {
    try {
      setIsRefreshing(true);
      setMessage('Fetching odds...');

      await api(`/fetch-odds?sport=${selectedSport}`, {
        method: 'POST'
      });

      setMessage('Odds refreshed. Fetch again later to create more movement history.');
      await load(selectedSport);
    } catch {
      setMessage('Could not fetch odds. Check your API key or try another sport.');
    } finally {
      setIsRefreshing(false);
    }
  }

  useEffect(() => {
    load(selectedSport).catch(() => {
      setMovers([]);
      setMessage('No odds yet. Click Refresh Odds to load mock/API data.');
    });
  }, [selectedSport]);

  const selectedSportLabel =
    SPORTS.find((sport) => sport.key === selectedSport)?.label ?? 'Selected sport';

  return (
    <section>
      <div className="hero">
        <div>
          <p className="eyebrow">Moneyline Tracker</p>
          <h1>Track sportsbook movement over time.</h1>
          <p>
            Store odds snapshots, compare books, and see which teams are moving before game time.
          </p>

          <div className="hero-actions">
            <label className="select-label">
              Sport
              <select
                value={selectedSport}
                onChange={(event) => {
                  setSelectedSport(event.target.value);
                  localStorage.setItem('preferredSport', event.target.value);
                  setMessage('');
                }}
              >
                {SPORTS.map((sport) => (
                  <option key={sport.key} value={sport.key}>
                    {sport.label}
                  </option>
                ))}
              </select>
            </label>

            <button onClick={refreshOdds} disabled={isRefreshing}>
              {isRefreshing ? 'Refreshing...' : `Refresh ${selectedSportLabel} Odds`}
            </button>

            <Link className="secondary-button" to="/games">
              View Games
            </Link>
          </div>

          {message && <p className="status">{message}</p>}
        </div>
      </div>

      <div className="section-header">
        <h2>Pregame Market Movers</h2>
        <span>
          {selectedSportLabel} · {movers.length} tracked moves
        </span>
      </div>

      <div className="card-grid">
        {movers.length === 0 && (
          <div className="card">
            No movement yet for {selectedSportLabel}. Fetch odds twice at different times to create movement history.
          </div>
        )}

        {movers.map((m) => (
          <Link
            to={`/games/${m.game_id}`}
            className="card"
            key={`${m.game_id}-${m.bookmaker}-${m.outcome_name}`}
          >
            <h3>{m.matchup}</h3>
            <p>
              {m.bookmaker} · {m.outcome_name}
            </p>

            <div className="movement-row">
              <OddsBadge price={m.opening_price} />
              <span>→</span>
              <OddsBadge price={m.current_price} />
            </div>

            <strong>
              {m.movement > 0 ? '+' : ''}
              {m.movement} movement
            </strong>
          </Link>
        ))}
      </div>
    </section>
  );
}