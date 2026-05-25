from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User
from ..schemas.common import TokenOut, UserCreate, UserOut, UserPreferencesOut, UserPreferencesUpdate
from ..services.auth import create_access_token, get_current_user, hash_password, verify_password
router = APIRouter(prefix="/auth", tags=["auth"])

@router.post("/register", response_model=UserOut)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email is already registered")
    user = User(email=payload.email.lower(), hashed_password=hash_password(payload.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

@router.post("/login", response_model=TokenOut)
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == form.username.lower()).first()
    if not user or not verify_password(form.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect email or password")
    return TokenOut(access_token=create_access_token(user.email))

@router.get("/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)):
    return current_user

@router.get("/me/preferences", response_model=UserPreferencesOut)
def get_preferences(current_user: User = Depends(get_current_user)):
    return current_user

@router.patch("/me/preferences", response_model=UserPreferencesOut)
def update_preferences(
    preferences: UserPreferencesUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if preferences.preferred_sport is not None:
        current_user.preferred_sport = preferences.preferred_sport

    if preferences.preferred_bookmaker is not None:
        current_user.preferred_bookmaker = preferences.preferred_bookmaker

    db.add(current_user)
    db.commit()
    db.refresh(current_user)

    return current_user