import logging
from datetime import datetime, timezone
from pymongo import MongoClient, ASCENDING, DESCENDING
from pymongo.errors import PyMongoError
import mongomock
from config import Config

logger = logging.getLogger(__name__)

_client = None
_db = None
_using_mock = False


def get_db():
    """Return the MongoDB database instance, falling back to mongomock if configured and unreachable."""
    global _client, _db, _using_mock
    if _db is not None:
        return _db

    try:
        client = MongoClient(Config.MONGO_URI, serverSelectionTimeoutMS=2500)
        client.admin.command("ping")
        _client = client
        _db = client[Config.MONGO_DB_NAME]
        _using_mock = False
        logger.info("Connected to MongoDB at %s", Config.MONGO_URI)
    except PyMongoError as exc:
        if not Config.USE_MONGOMOCK_FALLBACK:
            raise RuntimeError(f"Failed to connect to MongoDB: {exc}") from exc
        logger.warning("MongoDB unreachable (%s). Falling back to in-memory mongomock.", exc)
        _client = mongomock.MongoClient()
        _db = _client[Config.MONGO_DB_NAME]
        _using_mock = True

    ensure_indexes(_db)
    ensure_default_config(_db)
    return _db


def is_using_mock() -> bool:
    if _db is None:
        get_db()
    return _using_mock


def ensure_indexes(db):
    """Create indexes across all five required collections."""
    db.lottery_draws.create_index(
        [("lottery_name", ASCENDING), ("draw_number", ASCENDING), ("draw_date", ASCENDING)],
        unique=True,
        name="uniq_draw_identity",
    )
    db.lottery_draws.create_index([("draw_date", DESCENDING)], name="idx_draw_date")

    db.lottery_results.create_index([("draw_date", DESCENDING)], name="idx_res_draw_date")
    db.lottery_results.create_index([("lottery_name", ASCENDING)], name="idx_res_lottery")
    db.lottery_results.create_index([("prize_category", ASCENDING)], name="idx_res_prize")
    db.lottery_results.create_index([("four_digit", ASCENDING)], name="idx_res_four_digit")
    db.lottery_results.create_index(
        [("draw_id", ASCENDING), ("prize_category", ASCENDING), ("ticket_number", ASCENDING)],
        unique=True,
        name="uniq_result_entry",
    )

    db.analysis_cache.create_index([("cache_key", ASCENDING)], unique=True, name="uniq_cache_key")
    db.import_logs.create_index([("created_at", DESCENDING)], name="idx_import_created")
    db.model_configurations.create_index([("config_name", ASCENDING)], unique=True, name="uniq_config_name")


def ensure_default_config(db):
    """Initialize default scoring weights and application settings if absent."""
    if db.model_configurations.find_one({"config_name": "default"}) is None:
        db.model_configurations.insert_one({
            "config_name": "default",
            "weights": {
                "digit_frequency": 0.25,
                "positional_frequency": 0.30,
                "ending_frequency": 0.25,
                "digit_sum_fit": 0.20,
            },
            "generator_defaults": {
                "num_candidates": 10,
                "allow_repeated_digits": True,
                "allow_consecutive_digits": True,
                "method": "combined",
            },
            "updated_at": datetime.now(timezone.utc).isoformat(),
        })


def invalidate_analysis_cache(db=None):
    target_db = db or get_db()
    target_db.analysis_cache.delete_many({})
