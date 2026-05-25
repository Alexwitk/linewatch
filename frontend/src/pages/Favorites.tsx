import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { Game } from '../types';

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

export default function Favorites() {
  const [favorites, setFavorites] = useState<Game[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadFavorites() {
      const token = localStorage.getItem('linewatch_token');

      if (!token) {
        setMessage('Log in to view your favorite games.');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setMessage('');

        const data = await api<Game[]>('/favorites');
        setFavorites(data);

        if (data.length === 0) {
          setMessage('No favorites yet. Open a game and click Favorite.');
        }
      } catch {
        setMessage('Could not load favorites. Try logging in again.');
      } finally {
        setLoading(false);
      }
    }

    loadFavorites();
  }, []);

  return (
    <section>
      <div className="section-header">
        <div>
          <h1>Favorite Games</h1>
          <p className="muted">Track games you want to watch closely.</p>
        </div>

        <Link className="secondary-button" to="/games">
          Browse Games
        </Link>
      </div>

      {loading && <p className="status">Loading favorites...</p>}
      {message && <p className="status">{message}</p>}

      <div className="game-card-grid">
        {favorites.map((game) => (
          <Link to={`/games/${game.id}`} className="game-card" key={game.id}>
            <p className="muted">Favorite Game</p>

            <h3>
              {game.away_team} at {game.home_team}
            </h3>

            <p>Start: {formatLocalDateTime(game.commence_time)}</p>

            <span className="open-link">Open Game →</span>
          </Link>
        ))}
      </div>
    </section>
  );
}