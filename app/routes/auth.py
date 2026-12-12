"""
Маршруты аутентификации: регистрация, вход, выход.
"""
from flask import Blueprint, render_template, redirect, url_for, flash, request
from flask_login import login_user, logout_user, login_required, current_user
from werkzeug.security import generate_password_hash, check_password_hash
from app import db
from app.models import User
from app.forms import RegistrationForm, LoginForm
from app.models import User

auth_bp = Blueprint('auth', __name__)


@auth_bp.route('/register', methods=['GET', 'POST'])
def register():
    """Страница регистрации нового пользователя."""
    if current_user.is_authenticated:
        return redirect(url_for('main.index'))

    form = RegistrationForm()
    if form.validate_on_submit():
        user = User(
            username=form.username.data,
            email=form.email.data,
            password_hash=generate_password_hash(form.password.data),
            role='user'
        )
        db.session.add(user)
        db.session.commit()
        flash('Регистрация прошла успешно. Войдите в систему.', 'success')
        return redirect(url_for('auth.login'))

    return render_template('auth/register_modern.html', form=form)


@auth_bp.route('/login', methods=['GET', 'POST'])
def login():
    """Страница входа в систему."""
    if current_user.is_authenticated:
        return redirect(url_for('main.index'))

    form = LoginForm()
    if form.validate_on_submit():
        user = User.query.filter_by(email=form.email.data).first()
        if user and check_password_hash(user.password_hash, form.password.data):
            login_user(user, remember=form.remember.data)
            next_page = request.args.get('next')
            flash('Вы успешно вошли.', 'success')
            return redirect(next_page or url_for('main.index'))
        flash('Неверный email или пароль.', 'danger')

    return render_template('auth/login_modern.html', form=form)


@auth_bp.route('/logout')
@login_required
def logout():
    """Выход из системы."""
    logout_user()
    flash('Вы вышли из системы.', 'info')
    return redirect(url_for('main.index'))


# ============================================================
# Демо-вход — быстрый вход без пароля для тестирования
# ============================================================

DEMO_ACCOUNTS = {
    'demo_user': {
        'username': 'user1',
        'email': 'user1@example.com',
        'role': 'user',
        'label': '👤 Житель (user1)',
        'desc': 'Обычный житель — может подавать жалобы'
    },
    'demo_admin': {
        'username': 'admin',
        'email': 'admin@example.com',
        'role': 'admin',
        'label': '🛡 Администратор (admin)',
        'desc': 'Админ — управляет жалобами и статистикой'
    }
}


@auth_bp.route('/demo/<account_key>')
def demo_login(account_key):
    """Демо-вход: авторизует предопределённого пользователя без пароля."""
    if account_key not in DEMO_ACCOUNTS:
        flash('Неизвестный демо-аккаунт.', 'danger')
        return redirect(url_for('auth.login'))

    demo = DEMO_ACCOUNTS[account_key]
    user = User.query.filter_by(email=demo['email']).first()

    if user is None:
        flash('Пользователь не найден. Создайте его через create_admin.py', 'danger')
        return redirect(url_for('auth.login'))

    login_user(user)
    flash(f'Демо-вход выполнен как «{demo["label"]}».', 'success')
    return redirect(url_for('main.index'))
