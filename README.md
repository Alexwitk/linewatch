# LineWatch

LineWatch is a full-stack sports moneyline tracking app for monitoring sportsbook odds, comparing prices across books, and tracking line movement over time.

The app supports live odds through The Odds API.

## Features

1. Multi-sport moneyline tracking for NBA, NFL, MLB, NHL, and UFC/MMA
2. Live sportsbook odds integration through The Odds API
3. Demo/mock mode for development without consuming API credits
4. Historical odds snapshots stored in a database
5. Odds history chart with sportsbook and metric controls
6. Best available line cards for each team
7. Current moneyline comparison sorted by best available price
8. Opening vs current line movement
9. Pregame market movers dashboard
10. User authentication
11. Favorite games/watchlist
12. Preferred sport and sportsbook settings

## Screenshots

### Dashboard

![LineWatch dashboard](screenshots/dashboard.png)

### Current Moneylines

![Current moneylines](screenshots/current-moneylines.png)

![Current moneylines continued](screenshots/current-moneylines-continued.png)

### Odds History

![Odds history chart](screenshots/odds-history.png)

## Tech Stack

### Frontend

- React
- TypeScript
- Vite
- Recharts
- CSS

### Backend

- FastAPI
- SQLAlchemy
- SQLite
- Pydantic
- JWT authentication

### External API

- The Odds API

## Project Structure

```text
linewatch/
  backend/
    app/
      routes/
      services/
      jobs/
      models.py
      database.py
      main.py
    tests/
    requirements.txt
    .env.example
  frontend/
    src/
      api/
      components/
      constants/
      pages/
      types/
      App.tsx
      styles.css
    package.json
  screenshots/
  README.md
  docker-compose.yml
```

## How to Run Locally

### Backend

From the project root:

```bash
cd backend
python -m venv .venv
source .venv/Scripts/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload
```

The backend runs at:

```text
http://localhost:8000
```

API docs are available at:

```text
http://localhost:8000/docs
```

### Frontend

Open a second terminal from the project root:

```bash
cd frontend
npm install
npm run dev
```

The frontend runs at:

```text
http://localhost:5173
```

## Environment Variables

Create a `.env` file inside the `backend` folder.

Example:

```env
ODDS_API_KEY=your_api_key_here
DEFAULT_SPORT_KEY=basketball_nba
```

Do not commit the real `.env` file to GitHub. Use `.env.example` to show required variables without exposing secrets.

## Demo Mode vs Live Mode

LineWatch supports two modes:

1. **Demo mode**: Runs locally with mock odds data and does not use API credits.
2. **Live mode**: Uses The Odds API to fetch real sportsbook moneyline odds when an API key is configured.

This allows the app to be tested and reviewed without requiring a live API key.

## Main Pages

### Dashboard

The dashboard shows a sport selector, odds refresh action, and pregame market movers. Market movers are based on stored odds snapshots and are filtered to avoid live-game odds dominating the results.

### Games

The games page lists upcoming games for the selected sport and lets users open a detailed moneyline view.

### Game Detail

The game detail page includes:

- Best available line cards
- Current moneyline table sorted by best price
- Best available badges
- Opening vs current movement table
- Odds history chart
- Sportsbook selector
- American odds / implied probability metric toggle
- Favorite button

### Preferences

Logged-in users can save a preferred sport and sportsbook. These preferences are used as defaults across the app.

## Why I Built This

I built LineWatch to create a practical full-stack project around a domain I find interesting. The project focuses on real API integration, backend data modeling, user authentication, historical data tracking, and dashboard-style frontend design.

## Future Improvements

1. CSV export for odds history
2. Scheduled background refresh jobs
3. More backend tests for odds calculations and protected routes
