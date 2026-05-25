import asyncio
from apscheduler.schedulers.background import BackgroundScheduler
from ..config import settings
from ..database import SessionLocal
from ..services.odds_api import fetch_and_store_moneyline_odds

scheduler = BackgroundScheduler()

def scheduled_fetch():
    db = SessionLocal()
    try:
        asyncio.run(fetch_and_store_moneyline_odds(db, settings.default_sport_key))
    finally:
        db.close()

def start_scheduler():
    if scheduler.running:
        return
    scheduler.add_job(
        scheduled_fetch,
        "interval",
        minutes=settings.fetch_interval_minutes,
        id="fetch_moneyline_odds",
        replace_existing=True,
    )
    scheduler.start()

def stop_scheduler():
    if scheduler.running:
        scheduler.shutdown()
