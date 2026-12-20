import logging

from flask import Flask, jsonify
from flask_cors import CORS

from config import Config
from firebase_admin_setup import init_firebase
from routes.auth_routes import auth_bp
from routes.match_routes import match_bp
from routes.claim_routes import claim_bp
from routes.admin_routes import admin_bp
from routes.notification_routes import notification_bp
from routes.analytics_routes import analytics_bp
from routes.security_routes import security_bp
from services.scheduler import start_scheduler

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    CORS(app, origins=[Config.FRONTEND_ORIGIN])

    init_firebase()
    app.register_blueprint(auth_bp, url_prefix="/api")
    app.register_blueprint(match_bp, url_prefix="/api")
    app.register_blueprint(claim_bp, url_prefix="/api")
    app.register_blueprint(admin_bp, url_prefix="/api")
    app.register_blueprint(notification_bp, url_prefix="/api")
    app.register_blueprint(analytics_bp, url_prefix="/api")
    app.register_blueprint(security_bp, url_prefix="/api")

    @app.get("/api/health")
    def health():
        return jsonify(status="ok")

    @app.errorhandler(404)
    def not_found(_):
        return jsonify(error="Not found."), 404

    @app.errorhandler(500)
    def server_error(_):
        return jsonify(error="Internal server error."), 500

    return app


if __name__ == "__main__":
    flask_app = create_app()
    start_scheduler()  # hourly automatic expiry of old reports
    flask_app.run(host="127.0.0.1", port=5000, debug=True, use_reloader=False)
