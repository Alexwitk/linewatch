from datetime import datetime
from pydantic import BaseModel, ConfigDict

class GameOut(BaseModel):
    id: int
    external_game_id: str
    sport_key: str
    home_team: str
    away_team: str
    commence_time: datetime
    model_config = ConfigDict(from_attributes=True)

class CurrentOddOut(BaseModel):
    game_id: int
    bookmaker: str
    bookmaker_key: str
    outcome_name: str
    price: int
    implied_probability: float
    fetched_at: datetime

class OddsHistoryPoint(BaseModel):
    bookmaker: str
    outcome_name: str
    price: int
    implied_probability: float
    fetched_at: datetime

class LineMoverOut(BaseModel):
    game_id: int
    matchup: str
    bookmaker: str
    outcome_name: str
    opening_price: int
    current_price: int
    movement: int

class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"

class UserCreate(BaseModel):
    email: str
    password: str

class UserOut(BaseModel):
    id: int
    email: str
    model_config = ConfigDict(from_attributes=True)

class UserPreferencesOut(BaseModel):
    preferred_sport: str
    preferred_bookmaker: str | None = None

    class Config:
        from_attributes = True


class UserPreferencesUpdate(BaseModel):
    preferred_sport: str | None = None
    preferred_bookmaker: str | None = None