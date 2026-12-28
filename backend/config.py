import os
from dotenv import load_dotenv

load_dotenv()


class Config:
    MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/kerala_lotto_intelligence")
    MONGO_DB_NAME = os.getenv("MONGO_DB_NAME", "kerala_lotto_intelligence")
    USE_MONGOMOCK_FALLBACK = os.getenv("USE_MONGOMOCK_FALLBACK", "true").lower() in ("1", "true", "yes")
    PORT = int(os.getenv("PORT", "5000"))
    CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "*").split(",") if o.strip()]
    OFFICIAL_BASE_URL = os.getenv("OFFICIAL_BASE_URL", "https://statelottery.kerala.gov.in/")
    REQUEST_TIMEOUT_SECONDS = int(os.getenv("REQUEST_TIMEOUT_SECONDS", "20"))


LOTTERY_SCHEMES = [
    "Sthree Sakthi",
    "Bhagyathara",
    "Samrudhi",
    "Karunya",
    "Suvarna Keralam",
    "Karunya Plus",
    "Dhanalekshmi",
    "Special Bumper",
]

PRIZE_CATEGORIES = [
    "first",
    "second",
    "third",
    "fourth",
    "fifth",
    "sixth",
    "seventh",
    "consolation",
]
