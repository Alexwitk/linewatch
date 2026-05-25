import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { SPORTS, DEFAULT_SPORT_KEY } from '../constants/sports';
import type { UserPreferences } from '../types';

const COMMON_BOOKMAKERS = [
  'DraftKings',
  'FanDuel',
  'BetMGM',
  'Caesars',
  'BetRivers',
  'Bovada',
  'BetOnline.ag',
  'BetUS',
  'MyBookie.ag',
  'LowVig.ag'
];

export default function Preferences() {
  const [preferredSport, setPreferredSport] = useState(DEFAULT_SPORT_KEY);
  const [preferredBookmaker, setPreferredBookmaker] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    api<UserPreferences>('/auth/me/preferences')
      .then((data) => {
        setPreferredSport(data.preferred_sport || DEFAULT_SPORT_KEY);
        setPreferredBookmaker(data.preferred_bookmaker || '');
      })
      .catch(() => {
        setMessage('Log in to save preferences.');
      });
  }, []);

  async function savePreferences() {
    try {
      await api<UserPreferences>('/auth/me/preferences', {
        method: 'PATCH',
        body: JSON.stringify({
          preferred_sport: preferredSport,
          preferred_bookmaker: preferredBookmaker || null
        })
      });

      localStorage.setItem('preferredSport', preferredSport);
      localStorage.setItem('preferredBookmaker', preferredBookmaker);

      setMessage('Preferences saved.');
    } catch {
      setMessage('Could not save preferences. Make sure you are logged in.');
    }
  }

  return (
    <section>
      <div className="section-header">
        <div>
          <h1>Preferences</h1>
          <p className="muted">
            Choose your default sport and sportsbook for LineWatch.
          </p>
        </div>
      </div>

      <div className="settings-card">
        <label className="select-label">
          Preferred Sport
          <select
            value={preferredSport}
            onChange={(event) => setPreferredSport(event.target.value)}
          >
            {SPORTS.map((sport) => (
              <option key={sport.key} value={sport.key}>
                {sport.label}
              </option>
            ))}
          </select>
        </label>

        <label className="select-label">
          Preferred Sportsbook
          <select
            value={preferredBookmaker}
            onChange={(event) => setPreferredBookmaker(event.target.value)}
          >
            <option value="">No preference</option>
            {COMMON_BOOKMAKERS.map((bookmaker) => (
              <option key={bookmaker} value={bookmaker}>
                {bookmaker}
              </option>
            ))}
          </select>
        </label>

        <button onClick={savePreferences}>Save Preferences</button>

        {message && <p className="status">{message}</p>}
      </div>
    </section>
  );
}