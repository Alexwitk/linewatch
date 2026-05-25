from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timezone, timedelta
from ..config import settings
from ..database import get_db
from ..models import Bookmaker, FavoriteGame, Game, OddsSnapshot, User
from ..schemas.common import CurrentOddOut, GameOut, LineMoverOut, OddsHistoryPoint
from ..services.auth import get_current_user
from ..services.odds_api import american_to_implied_probability, fetch_and_store_moneyline_odds

router = APIRouter(tags=["games"])

@router.get("/sports")
def sports():
    return [
        {"key": "basketball_nba", "title": "NBA"},
        {"key": "americanfootball_nfl", "title": "NFL"},
        {"key": "baseball_mlb", "title": "MLB"},
        {"key": "icehockey_nhl", "title": "NHL"},
        {"key": "mma_mixed_martial_arts", "title": "UFC / MMA"},
    ]

@router.get("/games", response_model=list[GameOut])
def list_games(sport: str = Query(default=settings.default_sport_key), db: Session = Depends(get_db)):
    return db.query(Game).filter(Game.sport_key == sport).order_by(Game.commence_time.asc()).all()

@router.get("/games/{game_id}", response_model=GameOut)
def get_game(game_id: int, db: Session = Depends(get_db)):
    game = db.get(Game, game_id)
    if not game:
        raise HTTPException(status_code=404, detail="Game not found")
    return game

@router.post("/fetch-odds")
async def fetch_odds(sport: str = Query(default=settings.default_sport_key), db: Session = Depends(get_db)):
    return await fetch_and_store_moneyline_odds(db, sport)

@router.get("/games/{game_id}/odds/current", response_model=list[CurrentOddOut])
def current_odds(game_id: int, db: Session = Depends(get_db)):
    latest_subq = (
        db.query(
            OddsSnapshot.bookmaker_id,
            OddsSnapshot.outcome_name,
            func.max(OddsSnapshot.fetched_at).label("latest_time"),
        )
        .filter(OddsSnapshot.game_id == game_id)
        .group_by(OddsSnapshot.bookmaker_id, OddsSnapshot.outcome_name)
        .subquery()
    )
    rows = (
        db.query(OddsSnapshot, Bookmaker)
        .join(Bookmaker, Bookmaker.id == OddsSnapshot.bookmaker_id)
        .join(
            latest_subq,
            (OddsSnapshot.bookmaker_id == latest_subq.c.bookmaker_id)
            & (OddsSnapshot.outcome_name == latest_subq.c.outcome_name)
            & (OddsSnapshot.fetched_at == latest_subq.c.latest_time),
        )
        .filter(OddsSnapshot.game_id == game_id)
        .order_by(Bookmaker.title, OddsSnapshot.outcome_name)
        .all()
    )
    return [
        CurrentOddOut(
            game_id=game_id,
            bookmaker=book.title,
            bookmaker_key=book.key,
            outcome_name=snap.outcome_name,
            price=snap.price,
            implied_probability=american_to_implied_probability(snap.price),
            fetched_at=snap.fetched_at,
        )
        for snap, book in rows
    ]

@router.get("/games/{game_id}/odds/history", response_model=list[OddsHistoryPoint])
def odds_history(game_id: int, db: Session = Depends(get_db)):
    rows = (
        db.query(OddsSnapshot, Bookmaker)
        .join(Bookmaker, Bookmaker.id == OddsSnapshot.bookmaker_id)
        .filter(OddsSnapshot.game_id == game_id)
        .order_by(OddsSnapshot.fetched_at.asc())
        .all()
    )
    return [
        OddsHistoryPoint(
            bookmaker=book.title,
            outcome_name=snap.outcome_name,
            price=snap.price,
            implied_probability=american_to_implied_probability(snap.price),
            fetched_at=snap.fetched_at,
        )
        for snap, book in rows
    ]

@router.get("/line-movers", response_model=list[LineMoverOut])
def line_movers(sport: str = Query(default=settings.default_sport_key), db: Session = Depends(get_db)):
    pregame_cutoff = datetime.now(timezone.utc) + timedelta(minutes=5)

    games = (
        db.query(Game)
        .filter(Game.sport_key == sport)
        .filter(Game.commence_time > pregame_cutoff)
        .all()
    )
    movers: list[LineMoverOut] = []
    for game in games:
        combos = (
            db.query(OddsSnapshot.bookmaker_id, OddsSnapshot.outcome_name)
            .filter(OddsSnapshot.game_id == game.id)
            .group_by(OddsSnapshot.bookmaker_id, OddsSnapshot.outcome_name)
            .all()
        )
        for bookmaker_id, outcome_name in combos:
            snaps = (
                db.query(OddsSnapshot)
                .filter(
                    OddsSnapshot.game_id == game.id,
                    OddsSnapshot.bookmaker_id == bookmaker_id,
                    OddsSnapshot.outcome_name == outcome_name,
                )
                .order_by(OddsSnapshot.fetched_at.asc())
                .all()
            )
            if len(snaps) < 2:
                continue
            book = db.get(Bookmaker, bookmaker_id)
            opening, current = snaps[0], snaps[-1]
            movers.append(LineMoverOut(
                game_id=game.id,
                matchup=f"{game.away_team} at {game.home_team}",
                bookmaker=book.title if book else "Unknown",
                outcome_name=outcome_name,
                opening_price=opening.price,
                current_price=current.price,
                movement=current.price - opening.price,
            ))
    return sorted(movers, key=lambda m: abs(m.movement), reverse=True)[:10]

@router.get("/favorites", response_model=list[GameOut])
def favorites(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(Game)
        .join(FavoriteGame, FavoriteGame.game_id == Game.id)
        .filter(FavoriteGame.user_id == current_user.id)
        .order_by(Game.commence_time.asc())
        .all()
    )

@router.post("/favorites/{game_id}")
def add_favorite(game_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not db.get(Game, game_id):
        raise HTTPException(status_code=404, detail="Game not found")
    existing = db.query(FavoriteGame).filter(FavoriteGame.user_id == current_user.id, FavoriteGame.game_id == game_id).first()
    if not existing:
        db.add(FavoriteGame(user_id=current_user.id, game_id=game_id))
        db.commit()
    return {"status": "favorited"}

@router.delete("/favorites/{game_id}")
def remove_favorite(game_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    favorite = db.query(FavoriteGame).filter(FavoriteGame.user_id == current_user.id, FavoriteGame.game_id == game_id).first()
    if favorite:
        db.delete(favorite)
        db.commit()
    return {"status": "removed"}
