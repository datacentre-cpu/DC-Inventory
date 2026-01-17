from flask import Flask
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from config import Config
from models import db
from auth import auth_bp

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    # Initialize Extensions
    db.init_app(app)
    CORS(app)
    JWTManager(app)

    # Register Blueprints
    app.register_blueprint(auth_bp)
    
    from routes.asset_routes import asset_bp
    from routes.location_routes import location_bp
    from routes.import_routes import import_bp
    from routes.category_routes import category_bp
    
    app.register_blueprint(asset_bp)
    app.register_blueprint(location_bp)
    app.register_blueprint(import_bp)
    app.register_blueprint(category_bp)
    
    from routes.user_routes import user_bp
    from routes.maintenance_routes import maintenance_bp
    from routes.report_routes import report_bp
    from routes.admin_routes import admin_bp
    app.register_blueprint(user_bp)
    app.register_blueprint(maintenance_bp)
    app.register_blueprint(report_bp)
    app.register_blueprint(admin_bp)

    with app.app_context():
        db.create_all()
        
        # Seed default categories if empty
        from models import Category
        if not Category.query.first():
            defaults = [
                {'name': 'Computer', 'fields': ['cpu', 'ram1', 'ram2', 'hdd1', 'hdd2', 'mb_make', 'lcd', 'graphic_card', 'kb_mouse']},
                {'name': 'NetworkSwitch', 'fields': ['ports', 'speed', 'mac']},
                {'name': 'PrinterScanner', 'fields': ['type', 'network_enabled']},
                {'name': 'SmartBoard', 'fields': ['lcd', 'mac', 'ip', 'serial', 'gmail']}
            ]
            import json
            for d in defaults:
                db.session.add(Category(name=d['name'], fields=json.dumps(d['fields'])))
            db.session.commit()

    return app

if __name__ == '__main__':
    app = create_app()
    app.run(host='0.0.0.0', port=5001, debug=True)