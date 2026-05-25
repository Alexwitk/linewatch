import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { Game } from '../types';
import { SPORTS, DEFAULT_SPORT_KEY } from '../constants/sports';

const USER_TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

function parseDate(value: string) {
  const hasTimezone = value.endsWith('Z') || /[+-]\d{2}:\d{2}$/.test(value);
  return new Date(hasTimezone ? value : `${value}Z`);
}

function formatLocalDateTime(value: string) {
  return parseDate(value).toLocaleString('en-US', {
    timeZone: USER_TIME_ZONE,
    month: 'numeric',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short'
  });
}

export default function Games() {
  const [games, setGames] = useState<Game[]>([]);
  const [error, setError] = useState('');
  const [selectedSport, setSelectedSport] = useState(
    localStorage.getItem('preferredSport') || DEFAULT_SPORT_KEY
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadGames() {
      try {
        setLoading(true);
        setError('');

        const data = await api<Game[]>(`/games?sport=${selectedSport}`);
        setGames(data);

        if (data.length === 0) {
          const label = SPORTS.find((sport) => sport.key === selectedSport)?.label ?? 'this sport';
          setError(`No games found for ${label}. Refresh odds from the dashboard first.`);
        }
      } catch {
        setGames([]);
        setError('No games found. Refresh odds from the dashboard first.');
      } finally {
        setLoading(false);
      }
    }

    loadGames();
  }, [selectedSport]);

  const selectedSportLabel =
    SPORTS.find((sport) => sport.key === selectedSport)?.label ?? 'Selected sport';

  return (
    <section>
      <div className="section-header">
        <div>
          <h1>Upcoming Games</h1>
          <p className="muted">{selectedSportLabel} games currently stored in LineWatch.</p>
        </div>

        <Link className="secondary-button" to="/dashboard">
          Refresh odds
        </Link>
      </div>

      <div className="page-controls">
        <label className="select-label">
          Sport
          <select
            value={selectedSport}
            onChange={(event) => {
              setSelectedSport(event.target.value);
              localStorage.setItem('preferredSport', event.target.value);
            }}         
           >
            {SPORTS.map((sport) => (
              <option key={sport.key} value={sport.key}>
                {sport.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading && <p className="status">Loading games...</p>}
      {error && <p className="status">{error}</p>}

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Matchup</th>
              <th>Start Time</th>
              <th></th>
            </tr>
          </thead>

          <tbody>
            {games.map((g) => (
              <tr key={g.id}>
                <td>
                  <strong>{g.away_team}</strong> at <strong>{g.home_team}</strong>
                </td>
                <td>{formatLocalDateTime(g.commence_time)}</td>
                <td>
                  <Link to={`/games/${g.id}`}>Open</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}