"""
Маршруты админ-панели: дашборд, управление жалобами, статистика, пользователи.
"""
from datetime import datetime
from flask import Blueprint, render_template, redirect, url_for, flash, request
from flask_login import login_required, current_user
from werkzeug.security import generate_password_hash
from app import db
from app.models import Complaint, Notification, User
from app.forms import AdminComplaintForm, CreateUserForm, CreateDemoAccountForm
from app.utils.decorators import admin_required
from sqlalchemy import func

admin_bp = Blueprint('admin', __name__)


def create_notification(user_id, complaint_id, message):
    """Создаёт уведомление для пользователя."""
    notification = Notification(
        user_id=user_id,
        complaint_id=complaint_id,
        message=message,
        is_read=False
    )
    db.session.add(notification)


@admin_bp.route('/admin')
@login_required
@admin_required
def admin_dashboard():
    """Панель администратора со сводкой."""
    total = Complaint.query.count()
    pending = Complaint.query.filter_by(status='принято').count()
    in_progress = Complaint.query.filter_by(status='в работе').count()
    resolved = Complaint.query.filter_by(status='решено').count()

    # Горячие категории — топ-3 по количеству жалоб
    hot_categories = db.session.query(
        Complaint.category,
        func.count(Complaint.id).label('count')
    ).filter(
        Complaint.status != 'решено'
    ).group_by(Complaint.category).order_by(
        func.count(Complaint.id).desc()
    ).limit(3).all()

    # Последние 5 жалоб
    recent = Complaint.query.order_by(
        Complaint.created_at.desc()
    ).limit(5).all()

    return render_template('admin/dashboard.html',
                           total=total, pending=pending,
                           in_progress=in_progress, resolved=resolved,
                           hot_categories=hot_categories,
                           recent=recent)


@admin_bp.route('/admin/complaints')
@login_required
@admin_required
def admin_complaints():
    """Список всех жалоб для администратора."""
    page = request.args.get('page', 1, type=int)
    status = request.args.get('status')
    category = request.args.get('category')

    query = Complaint.query.order_by(Complaint.created_at.desc())
    if status:
        query = query.filter_by(status=status)
    if category:
        query = query.filter_by(category=category)

    pagination = query.paginate(page=page, per_page=15, error_out=False)
    return render_template('admin/complaints.html', pagination=pagination)


@admin_bp.route('/admin/complaints/<int:id>/accept', methods=['POST'])
@login_required
@admin_required
def accept_complaint(id):
    """Принять жалобу в обработку (перевод из 'принято' в 'в работе')."""
    complaint = Complaint.query.get_or_404(id)

    if complaint.status != 'принято':
        flash('Эта жалоба уже не в статусе "Принято".', 'warning')
        return redirect(url_for('admin.admin_complaints'))

    complaint.status = 'в работе'
    complaint.updated_at = datetime.utcnow()
    db.session.flush()

    # Уведомление автору
    create_notification(
        user_id=complaint.author_id,
        complaint_id=complaint.id,
        message='Жалоба "{}" принята в обработку. Статус изменён на «В работу».'.format(complaint.title)
    )
    db.session.commit()

    flash('Жалоба "{}" принята в обработку.'.format(complaint.title), 'success')
    return redirect(url_for('admin.admin_complaints'))


@admin_bp.route('/admin/complaints/<int:id>/resolve', methods=['POST'])
@login_required
@admin_required
def resolve_complaint(id):
    """Отметить жалобу как решённую."""
    complaint = Complaint.query.get_or_404(id)

    if complaint.status == 'решено':
        flash('Эта жалоба уже решена.', 'info')
        return redirect(url_for('admin.admin_complaints'))

    complaint.status = 'решено'
    complaint.updated_at = datetime.utcnow()
    db.session.flush()

    # Уведомление автору
    create_notification(
        user_id=complaint.author_id,
        complaint_id=complaint.id,
        message='Жалоба "{}" решена! Проблема устранена. Спасибо за обращение.'.format(complaint.title)
    )
    db.session.commit()

    flash('Жалоба "{}" отмечена как решённая.'.format(complaint.title), 'success')
    return redirect(url_for('admin.admin_complaints'))


@admin_bp.route('/admin/complaints/<int:id>/update', methods=['POST'])
@login_required
@admin_required
def update_complaint_status(id):
    """Смена статуса жалобы администратором."""
    complaint = Complaint.query.get_or_404(id)
    form = AdminComplaintForm()

    if form.validate_on_submit():
        new_status = form.status.data
        old_status = complaint.status

        if new_status == old_status:
            flash('Статус уже установлен на «{}».'.format(new_status), 'info')
            return redirect(url_for('admin.admin_complaints'))

        complaint.status = new_status
        complaint.updated_at = datetime.utcnow()
        db.session.flush()

        # Уведомление автору с названием жалобы
        status_messages = {
            'принято': 'Жалоба "{}" принята к рассмотрению.'.format(complaint.title),
            'в работе': 'Жалоба "{}" принята в обработку. Работы начаты.'.format(complaint.title),
            'решено': 'Жалоба "{}" решена! Проблема устранена. Спасибо за ваше обращение.'.format(complaint.title),
        }
        create_notification(
            user_id=complaint.author_id,
            complaint_id=complaint.id,
            message=status_messages.get(new_status, 'Статус жалобы изменён на «{}».'.format(new_status))
        )
        db.session.commit()

        flash('Статус жалобы "{}" изменён на «{}».'.format(complaint.title, new_status), 'success')
    else:
        flash('Не удалось обновить статус.', 'danger')

    return redirect(url_for('admin.admin_complaints'))


@admin_bp.route('/admin/complaints/bulk-action', methods=['POST'])
@login_required
@admin_required
def bulk_action():
    """Массовое действие над жалобами."""
    action = request.form.get('action')
    complaint_ids = request.form.getlist('complaint_ids[]')

    if not complaint_ids or not action:
        flash('Выберите жалобы и действие.', 'warning')
        return redirect(url_for('admin.admin_complaints'))

    count = 0
    for cid in complaint_ids:
        complaint = Complaint.query.get(cid)
        if complaint:
            if action == 'accept':
                complaint.status = 'в работе'
            elif action == 'resolve':
                complaint.status = 'решено'
            elif action == 'pending':
                complaint.status = 'принято'

            complaint.updated_at = datetime.utcnow()
            db.session.flush()

            # Уведомление автору
            action_messages = {
                'accept': 'Жалоба "{}" принята в обработку.'.format(complaint.title),
                'resolve': 'Жалоба "{}" решена! Проблема устранена.'.format(complaint.title),
                'pending': 'Жалоба "{}" возвращена на рассмотрение.'.format(complaint.title),
            }
            create_notification(
                user_id=complaint.author_id,
                complaint_id=complaint.id,
                message=action_messages.get(action, 'Статус жалобы изменён.')
            )
            count += 1

    db.session.commit()
    action_labels = {
        'accept': 'приняты в обработку',
        'resolve': 'отмечены как решённые',
        'pending': 'возвращены на рассмотрение',
    }
    flash('Жалоб {} — {}'.format(count, action_labels.get(action, '')), 'success')
    return redirect(url_for('admin.admin_complaints'))


@admin_bp.route('/admin/statistics')
@login_required
@admin_required
def statistics():
    """Страница статистики и аналитики."""
    # Статистика по категориям
    raw_category = db.session.query(
        Complaint.category,
        func.count(Complaint.id).label('total'),
        func.count(db.case((Complaint.status == 'решено', 1)).label('resolved'))
    ).group_by(Complaint.category).all()

    category_stats = []
    for row in raw_category:
        category_stats.append({
            'category': row[0],
            'total': row[1],
            'resolved': row[2] or 0
        })

    # Статистика по статусам
    raw_status = db.session.query(
        Complaint.status,
        func.count(Complaint.id).label('count')
    ).group_by(Complaint.status).all()

    status_stats = [{'status': row[0], 'count': row[1]} for row in raw_status]

    # Последние жалобы
    recent = Complaint.query.order_by(
        Complaint.created_at.desc()
    ).limit(10).all()

    # Горячие точки — категории с наибольшим количеством нерешённых жалоб
    hot_spots = db.session.query(
        Complaint.category,
        func.count(Complaint.id).label('count')
    ).filter(
        Complaint.status != 'решено'
    ).group_by(Complaint.category).order_by(
        func.count(Complaint.id).desc()
    ).all()

    # Статистика по авторам — топ жалобщиков
    top_authors = db.session.query(
        User.username,
        func.count(Complaint.id).label('count')
    ).join(Complaint, User.id == Complaint.author_id).group_by(
        User.username
    ).order_by(
        func.count(Complaint.id).desc()
    ).limit(5).all()

    return render_template('admin/statistics.html',
                           category_stats=category_stats,
                           status_stats=status_stats,
                           recent=recent,
                           hot_spots=hot_spots,
                           top_authors=top_authors)


# ============================================================
# Управление пользователями
# ============================================================

@admin_bp.route('/admin/users')
@login_required
@admin_required
def admin_users():
    """Страница управления пользователями."""
    page = request.args.get('page', 1, type=int)
    role_filter = request.args.get('role')

    query = User.query.order_by(User.date_joined.desc())
    if role_filter:
        query = query.filter_by(role=role_filter)

    pagination = query.paginate(page=page, per_page=15, error_out=False)
    return render_template('admin/users.html', pagination=pagination)


@admin_bp.route('/admin/users/create', methods=['GET', 'POST'])
@login_required
@admin_required
def create_user():
    """Создание нового пользователя."""
    form = CreateUserForm()
    if form.validate_on_submit():
        if User.query.filter_by(username=form.username.data).first():
            flash('Такое имя пользователя уже занято.', 'danger')
            return redirect(url_for('admin.create_user'))
        if User.query.filter_by(email=form.email.data).first():
            flash('Этот email уже используется.', 'danger')
            return redirect(url_for('admin.create_user'))

        user = User(
            username=form.username.data,
            email=form.email.data,
            password_hash=generate_password_hash(form.password.data),
            role=form.role.data
        )
        db.session.add(user)
        db.session.commit()
        flash('Пользователь {} создан.'.format(form.username.data), 'success')
        return redirect(url_for('admin.admin_users'))

    return render_template('admin/create_user.html', form=form)


@admin_bp.route('/admin/users/<int:id>/delete', methods=['POST'])
@login_required
@admin_required
def delete_user(id):
    """Удаление пользователя."""
    user = User.query.get_or_404(id)

    if user.id == current_user.id:
        flash('Нельзя удалить самого себя.', 'danger')
        return redirect(url_for('admin.admin_users'))

    username = user.username
    db.session.delete(user)
    db.session.commit()
    flash('Пользователь {} удалён.'.format(username), 'success')
    return redirect(url_for('admin.admin_users'))


# ============================================================
# Создание демо-аккаунтов
# ============================================================

@admin_bp.route('/admin/demo/create', methods=['GET', 'POST'])
@login_required
@admin_required
def create_demo_account():
    """Создание демо-аккаунта для тестирования."""
    form = CreateDemoAccountForm()
    if form.validate_on_submit():
        if User.query.filter_by(username=form.username.data).first():
            flash('Такое имя пользователя уже занято.', 'danger')
            return redirect(url_for('admin.create_demo_account'))

        # Генерируем уникальный email
        email = '{}@demo.local'.format(form.username.data.lower())
        counter = 1
        while User.query.filter_by(email=email).first():
            email = '{}{}@demo.local'.format(form.username.data.lower(), counter)
            counter += 1

        demo_user = User(
            username=form.username.data,
            email=email,
            password_hash=generate_password_hash(form.password.data),
            role=form.role.data
        )
        db.session.add(demo_user)
        db.session.commit()
        flash('✅ Демо-аккаунт "{}" создан! (Email: {}, Роль: {})'.format(
            form.username.data, email, form.role.data), 'success')
        return redirect(url_for('admin.create_demo_account'))

    return render_template('admin/create_demo.html', form=form)
