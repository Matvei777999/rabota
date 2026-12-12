"""
Фабрика Flask-приложения.
Инициализирует расширения, регистрирует blueprints, создаёт таблицы БД.
"""
import os
from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager
from flask_wtf import CSRFProtect

# Глобальные экземпляры расширений
db = SQLAlchemy()
login_manager = LoginManager()
csrf = CSRFProtect()


def create_app():
    """Создаёт и настраивает Flask-приложение."""
    app = Flask(__name__)

    # --- Конфигурация ---
    app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'dev-secret-key-change-in-production')
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///app.db'
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['UPLOAD_FOLDER'] = os.path.join(app.root_path, '..', 'uploads')
    app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16 MB

    # --- Инициализация расширений ---
    db.init_app(app)
    login_manager.init_app(app)
    login_manager.login_view = 'auth.login'
    login_manager.login_message_category = 'info'
    csrf.init_app(app)

    # --- CSRF-токен и User доступны в каждом шаблоне ---
    from flask_wtf.csrf import generate_csrf
    from app.models import User
    @app.context_processor
    def inject_globals():
        return dict(csrf_token=generate_csrf, User=User)

    # --- Создание директории для загрузок ---
    os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

    # --- Загрузчик пользователя для Flask-Login ---
    @login_manager.user_loader
    def load_user(user_id):
        from app.models import User
        return User.query.get(int(user_id))

    # --- Регистрация blueprints ---
    from app.routes.auth import auth_bp
    from app.routes.main import main_bp
    from app.routes.complaints import complaints_bp
    from app.routes.admin import admin_bp
    from app.routes.api import api_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(main_bp)
    app.register_blueprint(complaints_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(api_bp, url_prefix='/api')

    # --- Создание таблиц БД и демо-пользователей ---
    with app.app_context():
        db.create_all()
        
        # Создаём демо-пользователей, если их нет
        from werkzeug.security import generate_password_hash
        from app.models import User
        
        # Демо-житель
        if not User.query.filter_by(email='user1@example.com').first():
            demo_user = User(
                username='user1',
                email='user1@example.com',
                password_hash=generate_password_hash('user123'),
                role='user'
            )
            db.session.add(demo_user)
            print('✅ Создан демо-пользователь: user1@example.com (пароль: user123)')
        
        # Демо-администратор
        if not User.query.filter_by(email='admin@example.com').first():
            demo_admin = User(
                username='admin',
                email='admin@example.com',
                password_hash=generate_password_hash('admin123'),
                role='admin'
            )
            db.session.add(demo_admin)
            print('✅ Создан демо-администратор: admin@example.com (пароль: admin123)')
        
        db.session.commit()

    return app
