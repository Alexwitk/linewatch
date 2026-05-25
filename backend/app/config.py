from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    database_url: str = "sqlite:///./linewatch.db"
    odds_api_key: str = ""
    odds_api_base_url: str = "https://api.the-odds-api.com/v4"
    default_sport_key: str = "basketball_nba"
    fetch_interval_minutes: int = 60
    secret_key: str = "change-this-secret-key"
    access_token_expire_minutes: int = 1440
    use_mock_odds: bool = False
    
    odds_sport_key: str = "basketball_nba"
    odds_region: str = "us"
    odds_market: str = "h2h"
    odds_format: str = "american"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

settings = Settings()
