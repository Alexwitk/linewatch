import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { api } from '../api/client';
import type { CurrentOdd, Game, HistoryPoint } from '../types';
import OddsBadge from '../components/OddsBadge';

const COLORS = ['#36d399', '#60a5fa'];

const USER_TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

type ChartMetric = 'probability' | 'price';

type ChartRow = {
  time: string;
  rawTime: string;
  [key: string]: string | number;
};

function parseDate(value: string) {
  const hasTimezone = value.endsWith('Z') || /[+-]\d{2}:\d{2}$/.test(value);
  return new Date(hasTimezone ? value : `${value}Z`);
}

function formatGameStartTime(value: string) {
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

function formatLocalDateTime(value: string) {
  return parseDate(value).toLocaleString('en-US', {
    timeZone: USER_TIME_ZONE,
    month: 'numeric',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short'
  });
}

function formatChartLabel(value: string) {
  return parseDate(value).toLocaleString('en-US', {
    timeZone: USER_TIME_ZONE,
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short'
  });
}

function americanToImpliedProbability(price: number) {
  if (price > 0) {
    return 100 / (price + 100);
  }

  return Math.abs(price) / (Math.abs(price) + 100);
}

function bucketToSecond(value: string) {
  const date = parseDate(value);
  date.setMilliseconds(0);
  return date.toISOString();
}

export default function GameDetail() {
  const { id } = useParams();
  const [game, setGame] = useState<Game | null>(null);
  const [current, setCurrent] = useState<CurrentOdd[]>([]);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [message, setMessage] = useState('');
  const [selectedBookmaker, setSelectedBookmaker] = useState(
    localStorage.getItem('preferredBookmaker') || ''
  );
  const [chartMetric, setChartMetric] = useState<ChartMetric>('probability');
  const [visibleSeries, setVisibleSeries] = useState<Record<string, boolean>>({});

  const bestLines = useMemo(() => {
  const grouped = new Map<string, CurrentOdd[]>();

  for (const odd of current) {
    if (!grouped.has(odd.outcome_name)) {
      grouped.set(odd.outcome_name, []);
    }

    grouped.get(odd.outcome_name)!.push(odd);
  }

  return Array.from(grouped.entries()).map(([team, odds]) => {
    const bestPrice = Math.max(...odds.map((odd) => odd.price));

    const books = odds
      .filter((odd) => odd.price === bestPrice)
      .map((odd) => odd.bookmaker);

    return {
      team,
      price: bestPrice,
      books
    };
  });
  }, [current]);

  useEffect(() => {
    if (!id) return;

    api<Game>(`/games/${id}`).then(setGame);
    api<CurrentOdd[]>(`/games/${id}/odds/current`).then(setCurrent);
    api<HistoryPoint[]>(`/games/${id}/odds/history`).then(setHistory);
  }, [id]);

  const bookmakers = useMemo(() => {
    return Array.from(new Set(history.map((point) => point.bookmaker))).sort();
  }, [history]);

  useEffect(() => {
    if (bookmakers.length === 0) return;

    const preferredBookmaker = localStorage.getItem('preferredBookmaker');

    if (
      preferredBookmaker &&
      bookmakers.includes(preferredBookmaker) &&
      selectedBookmaker !== preferredBookmaker
    ) {
      setSelectedBookmaker(preferredBookmaker);
      return;
    }

    if (!selectedBookmaker || !bookmakers.includes(selectedBookmaker)) {
      setSelectedBookmaker(bookmakers[0]);
    }
  }, [bookmakers, selectedBookmaker]);

  const filteredHistory = useMemo(() => {
    if (!selectedBookmaker) return [];
    return history.filter((point) => point.bookmaker === selectedBookmaker);
  }, [history, selectedBookmaker]);

  const seriesKeys = useMemo(() => {
    return Array.from(
      new Set(filteredHistory.map((point) => point.outcome_name))
    ).sort();
  }, [filteredHistory]);

  const movementRows = useMemo(() => {
  return seriesKeys
    .map((team) => {
      const teamPoints = filteredHistory
        .filter((point) => point.outcome_name === team)
        .sort(
          (a, b) =>
            parseDate(a.fetched_at).getTime() -
            parseDate(b.fetched_at).getTime()
        );

      const opening = teamPoints[0];
      const latest = teamPoints[teamPoints.length - 1];

      if (!opening || !latest) {
        return null;
      }

      return {
        team,
        openingPrice: opening.price,
        currentPrice: latest.price,
        movement: latest.price - opening.price
      };
    })
    .filter(Boolean);
  }, [filteredHistory, seriesKeys]);

  useEffect(() => {
    setVisibleSeries((previous) => {
      const next: Record<string, boolean> = {};

      for (const key of seriesKeys) {
        next[key] = previous[key] ?? true;
      }

      return next;
    });
  }, [seriesKeys]);

  const chartData = useMemo<ChartRow[]>(() => {
    const rows = new Map<string, ChartRow>();

    for (const point of filteredHistory) {
      const bucket = bucketToSecond(point.fetched_at);
      const seriesKey = point.outcome_name;

      if (!rows.has(bucket)) {
        rows.set(bucket, {
          time: formatChartLabel(bucket),
          rawTime: bucket
        });
      }

      const row = rows.get(bucket);

      if (row) {
        row[seriesKey] =
          chartMetric === 'price'
            ? point.price
            : Number((americanToImpliedProbability(point.price) * 100).toFixed(1));
      }
    }

    return Array.from(rows.values()).sort((a, b) => {
      return parseDate(a.rawTime).getTime() - parseDate(b.rawTime).getTime();
    });
  }, [filteredHistory, chartMetric]);

  const visiblePrices = useMemo(() => {
    const prices: number[] = [];

    for (const row of chartData) {
      for (const key of seriesKeys) {
        const value = row[key];

        if (visibleSeries[key] && typeof value === 'number') {
          prices.push(value);
        }
      }
    }

    return prices;
  }, [chartData, seriesKeys, visibleSeries]);

  const yAxisDomain = useMemo<[number, number]>(() => {
    if (visiblePrices.length === 0) {
      return chartMetric === 'probability' ? [0, 100] : [-300, 300];
    }

    const min = Math.min(...visiblePrices);
    const max = Math.max(...visiblePrices);

    if (chartMetric === 'probability') {
      if (min === max) {
        return [
          Math.max(0, Math.floor(min - 5)),
          Math.min(100, Math.ceil(max + 5))
        ];
      }

      const padding = Math.max(2, (max - min) * 0.3);

      return [
        Math.max(0, Math.floor(min - padding)),
        Math.min(100, Math.ceil(max + padding))
      ];
    }

    if (min === max) {
      const padding = Math.max(20, Math.abs(min) * 0.15);
      return [Math.floor(min - padding), Math.ceil(max + padding)];
    }

    const range = max - min;
    const padding = Math.max(15, range * 0.25);

    return [Math.floor(min - padding), Math.ceil(max + padding)];
  }, [visiblePrices, chartMetric]);

    const chartStats = useMemo(() => {
    if (filteredHistory.length === 0) {
      return {
        lastUpdated: null,
        snapshots: 0,
        teams: 0
      };
    }

    const latest = filteredHistory
      .map((point) => parseDate(point.fetched_at).getTime())
      .sort((a, b) => b - a)[0];

    return {
      lastUpdated: new Date(latest).toISOString(),
      snapshots: new Set(filteredHistory.map((point) => bucketToSecond(point.fetched_at))).size,
      teams: new Set(filteredHistory.map((point) => point.outcome_name)).size
    };
  }, [filteredHistory]);

    const groupedCurrentOdds = useMemo(() => {
    const grouped = new Map<string, CurrentOdd[]>();

    for (const odd of current) {
      if (!grouped.has(odd.outcome_name)) {
        grouped.set(odd.outcome_name, []);
      }

      grouped.get(odd.outcome_name)!.push(odd);
    }

    return Array.from(grouped.entries()).map(([team, odds]) => ({
      team,
      odds: odds.sort((a, b) => b.price - a.price)
    }));
  }, [current]);
  async function favorite() {
    if (!id) return;

    try {
      await api(`/favorites/${id}`, { method: 'POST' });
      setMessage('Added to favorites.');
    } catch {
      setMessage('Login first to favorite games.');
    }
  }

  function toggleSeries(key: string) {
    setVisibleSeries((previous) => ({
      ...previous,
      [key]: !previous[key]
    }));
  }

  function showAllSeries() {
    const next: Record<string, boolean> = {};

    for (const seriesKey of seriesKeys) {
      next[seriesKey] = true;
    }

    setVisibleSeries(next);
  }

  function hideAllSeries() {
    const next: Record<string, boolean> = {};

    for (const seriesKey of seriesKeys) {
      next[seriesKey] = false;
    }

    setVisibleSeries(next);
  }

  if (!game) return <p>Loading...</p>;

  return (
    <section>
      <div className="section-header">
        <div>
          <h1>
            {game.away_team} at {game.home_team}
          </h1>
          <p>Game start: {formatGameStartTime(game.commence_time)}</p>
        </div>

        <button onClick={favorite}>Favorite</button>
      </div>

      {message && <p className="status">{message}</p>}
          <div className="best-lines-grid">
        {bestLines.map((line) => (
          <div className="best-line-card" key={line.team}>
            <p className="muted">Best available line</p>
            <h3>{line.team}</h3>

            <div className="best-line-main">
              <OddsBadge price={line.price} />
              <span>{line.books.join(', ')}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="table-card">
        <h2>Current Moneylines</h2>

        <table>
          <thead>
            <tr>
              <th>Book</th>
              <th>Team</th>
              <th>Price</th>
              <th>Implied Probability</th>
              <th>Fetched</th>
            </tr>
          </thead>

<tbody>
  {groupedCurrentOdds.map((group) => (
    <>
      <tr key={`${group.team}-header`} className="team-row-header">
        <td colSpan={5}>{group.team}</td>
      </tr>

      {group.odds.map((odd, index) => (
        <tr key={`${odd.bookmaker}-${odd.outcome_name}-${index}`}>
          <td>{odd.bookmaker}</td>
          <td>{odd.outcome_name}</td>
          <td>
            <div className="price-cell">
              <OddsBadge price={odd.price} />
              {index === 0 && <span className="best-line-badge">Best Available</span>}
            </div>
          </td>
          <td>{(odd.implied_probability * 100).toFixed(1)}%</td>
          <td>{formatLocalDateTime(odd.fetched_at)}</td>
        </tr>
      ))}
    </>
  ))}
</tbody>
        </table>
      </div>

      <div className="chart-card">
        <div className="chart-header">
          <div>
            <h2>Odds History</h2>
            <p className="muted">
              View one sportsbook at a time and switch between implied probability or American odds.
            </p>
          </div>

          <div className="chart-controls">
            <label className="select-label">
              Sportsbook
              <select
                value={selectedBookmaker}
                onChange={(event) => {
                  setSelectedBookmaker(event.target.value);
                  localStorage.setItem('preferredBookmaker', event.target.value);
                }}              
                >
                {bookmakers.map((bookmaker) => (
                  <option key={bookmaker} value={bookmaker}>
                    {bookmaker}
                  </option>
                ))}
              </select>
            </label>

            <label className="select-label">
              Metric
              <select
                value={chartMetric}
                onChange={(event) =>
                  setChartMetric(event.target.value as ChartMetric)
                }
              >
                <option value="probability">Implied probability (%)</option>
                <option value="price">American odds</option>
              </select>
            </label>
          </div>
        </div>

        <div className="toggle-row">
          <button className="secondary-button" onClick={showAllSeries}>
            Show all
          </button>

          <button className="secondary-button" onClick={hideAllSeries}>
            Hide all
          </button>

          {seriesKeys.map((key, index) => (
            <button
              key={key}
              className={visibleSeries[key] ? 'toggle-pill active' : 'toggle-pill'}
              onClick={() => toggleSeries(key)}
            >
              <span
                className="series-dot"
                style={{ backgroundColor: COLORS[index % COLORS.length] }}
              />
              {key}
            </button>
          ))}
        </div>
        <div className="info-card">
          <h3>Opening vs Current</h3>

          <table>
            <thead>
              <tr>
                <th>Team</th>
                <th>Open</th>
                <th>Current</th>
                <th>Move</th>
              </tr>
            </thead>

            <tbody>
              {movementRows.map((row) =>
                row ? (
                  <tr key={row.team}>
                    <td>{row.team}</td>
                    <td>
                      <OddsBadge price={row.openingPrice} />
                    </td>
                    <td>
                      <OddsBadge price={row.currentPrice} />
                    </td>
                    <td>
                      {row.movement > 0 ? '+' : ''}
                      {row.movement}
                    </td>
                  </tr>
                ) : null
              )}
            </tbody>
          </table>
        </div>
        <div className="stat-grid">
  <div className="stat-card">
    <p className="muted">Selected Book</p>
    <h3>{selectedBookmaker || 'None'}</h3>
  </div>

  <div className="stat-card">
    <p className="muted">Last Updated</p>
    <h3>
      {chartStats.lastUpdated
        ? formatLocalDateTime(chartStats.lastUpdated)
        : 'No data'}
    </h3>
  </div>

  <div className="stat-card">
    <p className="muted">Snapshots</p>
    <h3>{chartStats.snapshots}</h3>
  </div>

  <div className="stat-card">
    <p className="muted">Teams Tracked</p>
    <h3>{chartStats.teams}</h3>
  </div>
</div>
        <ResponsiveContainer width="100%" height={360}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" />
            <YAxis
              domain={yAxisDomain}
              tickFormatter={(value) =>
                chartMetric === 'probability' ? `${value}%` : String(value)
              }
            />
            <Tooltip
              formatter={(value) =>
                chartMetric === 'probability' ? `${value}%` : value
              }
            />

            {seriesKeys.map((key, index) =>
              visibleSeries[key] ? (
                <Line
                  key={key}
                  type="monotone"
                  dataKey={key}
                  name={key}
                  stroke={COLORS[index % COLORS.length]}
                  strokeWidth={3}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                  connectNulls
                />
              ) : null
            )}
          </LineChart>
        </ResponsiveContainer>

        <p className="muted">
          Displaying {chartMetric === 'probability' ? 'implied probability' : 'American odds'} in your browser timezone: {USER_TIME_ZONE}.
        </p>
      </div>
    </section>
  );
}