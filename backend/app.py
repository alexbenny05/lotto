import os
import sys

# Ensure backend root is on sys.path for both `python app.py` and `gunicorn app:app`
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from flask import Flask
from flask_cors import CORS

from config import Config
from db import get_db
from routes.analytics import analytics_bp
from routes.backtest import backtest_bp
from routes.generator import generator_bp
from routes.health import health_bp
from routes.imports import imports_bp
from routes.results import results_bp
from routes.settings import settings_bp


def create_app():
    app = Flask(__name__)
    CORS(app, resources={r"/api/*": {"origins": Config.CORS_ORIGINS}})

    # Initialize DB & indexes on startup
    get_db()

    app.register_blueprint(health_bp, url_prefix="/api")
    app.register_blueprint(results_bp, url_prefix="/api")
    app.register_blueprint(imports_bp, url_prefix="/api")
    app.register_blueprint(analytics_bp, url_prefix="/api")
    app.register_blueprint(generator_bp, url_prefix="/api")
    app.register_blueprint(backtest_bp, url_prefix="/api")
    app.register_blueprint(settings_bp, url_prefix="/api")

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=Config.PORT, debug=os.getenv("FLASK_DEBUG", "false").lower() == "true")
