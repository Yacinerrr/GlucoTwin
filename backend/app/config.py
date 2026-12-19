from pathlib import Path
from pydantic_settings import BaseSettings

# backend/.env, found regardless of the directory the server is started from
ENV_FILE = Path(__file__).resolve().parent.parent / ".env"

class Settings(BaseSettings):
    database_url: str
    secret_key: str
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30

    # TESTING ONLY. When true, requests without a token are treated as a
    # built-in dev user, and POST /auth/dev-login hands out tokens without a
    # password. Never enable on a deployed server.
    auth_disabled: bool = False
    dev_auth_role: str = "patient"  # who a token-less request is on role-agnostic routes

    class Config:
        env_file = ENV_FILE
        extra = "ignore"

settings = Settings()