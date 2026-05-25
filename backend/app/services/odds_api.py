from datetime import datetime, timedelta, timezone
import httpx
from sqlalchemy.orm import Session
from ..config import settings
from ..models import Bookmaker, Game, OddsSnapshot


def american_to_implied_probability(price: int) -> float:
    if price > 0:
        return round(100 / (price + 100), 4)
    return round(abs(price) / (abs(price) + 100), 4)


def _parse_dt(value: str) -> datetime:
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


def mock_odds_payload(sport_key: str):
    now = datetime.now(timezone.utc)
    return [
        {
            "id": "mock-knicks-celtics",
            "sport_key": sport_key,
            "home_team": "Boston Celtics",
            "away_team": "New York Knicks",
            "commence_time": (now + timedelta(days=1)).isoformat().replace("+00:00", "Z"),
            "bookmakers": [
                {"key": "draftkings", "title": "DraftKings", "markets": [{"key": "h2h", "outcomes": [{"name": "Boston Celtics", "price": -145}, {"name": "New York Knicks", "price": 125}]}]},
                {"key": "fanduel", "title": "FanDuel", "markets": [{"key": "h2h", "outcomes": [{"name": "Boston Celtics", "price": -138}, {"name": "New York Knicks", "price": 118}]}]},
            ],
        },
        {
            "id": "mock-lakers-warriors",
            "sport_key": sport_key,
            "home_team": "Los Angeles Lakers",
            "away_team": "Golden State Warriors",
            "commence_time": (now + timedelta(days=2)).isoformat().replace("+00:00", "Z"),
            "bookmakers": [
                {"key": "draftkings", "title": "DraftKings", "markets": [{"key": "h2h", "outcomes": [{"name": "Los Angeles Lakers", "price": 105}, {"name": "Golden State Warriors", "price": -125}]}]},
                {"key": "betmgm", "title": "BetMGM", "markets": [{"key": "h2h", "outcomes": [{"name": "Los Angeles Lakers", "price": 110}, {"name": "Golden State Warriors", "price": -130}]}]},
            ],
        },
    ]


async def fetch_moneyline_odds_from_api(sport_key: str):
    if settings.use_mock_odds or not settings.odds_api_key:
        return mock_odds_payload(sport_key)

    url = f"{settings.odds_api_base_url}/sports/{sport_key}/odds"
    params = {
        "apiKey": settings.odds_api_key,
        "regions": "us",
        "markets": "h2h",
        "oddsFormat": "american",
    }
    async with httpx.AsyncClient(timeout=20) as client:
        response = await client.get(url, params=params)
        response.raise_for_status()
        return response.json()


async def fetch_and_store_moneyline_odds(db: Session, sport_key: str) -> dict:
    payload = await fetch_moneyline_odds_from_api(sport_key)
    batch_fetched_at = datetime.now(timezone.utc)
    snapshots_inserted = 0
    games_upserted = 0

    for event in payload:
        game = db.query(Game).filter(Game.external_game_id == event["id"]).first()
        if not game:
            game = Game(
                external_game_id=event["id"],
                sport_key=event.get("sport_key", sport_key),
                home_team=event["home_team"],
                away_team=event["away_team"],
                commence_time=_parse_dt(event["commence_time"]),
            )
            db.add(game)
            db.flush()
        else:
            game.home_team = event["home_team"]
            game.away_team = event["away_team"]
            game.commence_time = _parse_dt(event["commence_time"])
        games_upserted += 1

        for book in event.get("bookmakers", []):
            bookmaker = db.query(Bookmaker).filter(Bookmaker.key == book["key"]).first()
            if not bookmaker:
                bookmaker = Bookmaker(key=book["key"], title=book["title"], region="us")
                db.add(bookmaker)
                db.flush()
            for market in book.get("markets", []):
                if market.get("key") != "h2h":
                    continue
                for outcome in market.get("outcomes", []):
                    snapshot = OddsSnapshot(
                        game_id=game.id,
                        bookmaker_id=bookmaker.id,
                        market="h2h",
                        outcome_name=outcome["name"],
                        price=int(outcome["price"]),
                        fetched_at=batch_fetched_at,
                    )
                    db.add(snapshot)
                    snapshots_inserted += 1

    db.commit()
    return {"games_upserted": games_upserted, "snapshots_inserted": snapshots_inserted}
