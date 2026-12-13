"""
Маршруты админ-панели: дашборд, управление жалобами, статистика, пользователи.
"""
from datetime import datetime
from flask import Blueprint, render_template, redirect, url_for, flash, request
from flask_login import login_required, current_user
from werkzeug.security import generate_password_hash
from app import db, csrf
from app.models import Complaint, Notification, User
from app.forms import AdminComplaintForm
from app.utils.decorators import admin_required
from sqlalchemy import func, desc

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
    # Жалобы на модерации
    pending_moderation = Complaint.query.filter_by(is_approved=False).count()
    
    # Статистика
    total = Complaint.query.filter_by(is_approved=True).count()
    pending = Complaint.query.filter_by(status='принято', is_approved=True).count()
    in_progress = Complaint.query.filter_by(status='в работе', is_approved=True).count()
    resolved = Complaint.query.filter_by(status='решено', is_approved=True).count()

    # Горячие категории
    hot_categories = db.session.query(
        Complaint.category,
        func.count(Complaint.id).label('count')
    ).filter(
        Complaint.status != 'решено',
        Complaint.is_approved == True
    ).group_by(Complaint.category).order_by(
        func.count(Complaint.id).desc()
    ).limit(3).all()

    # Последние жалобы
    recent = Complaint.query.order_by(
        Complaint.created_at.desc()
    ).limit(5).all()

    return render_template('admin/dashboard_modern.html',
                           total=total, pending=pending,
                           in_progress=in_progress, resolved=resolved,
                           pending_moderation=pending_moderation,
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
    approved = request.args.get('approved')

    query = Complaint.query.order_by(Complaint.created_at.desc())
    
    if status:
        query = query.filter_by(status=status)
    if category:
        query = query.filter_by(category=category)
    if approved == '0':
        query = query.filter_by(is_approved=False)
    elif approved == '1':
        query = query.filter_by(is_approved=True)

    pagination = query.paginate(page=page, per_page=15, error_out=False)
    return render_template('admin/complaints_modern.html', complaints=pagination.items, pagination=pagination)


@admin_bp.route('/admin/complaints/<int:id>/approve', methods=['POST'])
@login_required
@admin_required
def approve_complaint(id):
    """Одобрить жалобу (модерация)."""
    complaint = Complaint.query.get_or_404(id)
    
    complaint.is_approved = True
    complaint.updated_at = datetime.utcnow()
    db.session.flush()

    create_notification(
        user_id=complaint.author_id,
        complaint_id=complaint.id,
        message='Ваша жалоба "{}" одобрена и теперь видна всем пользователям!'.format(complaint.title)
    )
    db.session.commit()

    flash('Жалоба "{}" одобрена и опубликована.'.format(complaint.title), 'success')
    return redirect(url_for('admin.admin_complaints'))


@admin_bp.route('/admin/complaints/<int:id>/reject', methods=['POST'])
@login_required
@admin_required
def reject_complaint(id):
    """Отклонить жалобу (удалить)."""
    complaint = Complaint.query.get_or_404(id)
    
    create_notification(
        user_id=complaint.author_id,
        complaint_id=complaint.id,
        message='Ваша жалоба "{}" отклонена модератором.'.format(complaint.title)
    )
    
    title = complaint.title
    db.session.delete(complaint)
    db.session.commit()

    flash('Жалоба "{}" отклонена и удалена.'.format(title), 'warning')
    return redirect(url_for('admin.admin_complaints'))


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


@admin_bp.route('/admin/complaints/<int:id>/delete', methods=['POST'])
@login_required
@admin_required
def delete_complaint(id):
    """Удалить жалобу."""
    complaint = Complaint.query.get_or_404(id)
    
    title = complaint.title
    db.session.delete(complaint)
    db.session.commit()
    
    flash('Жалоба "{}" удалена.'.format(title), 'success')
    return redirect(url_for('admin.admin_complaints'))


@admin_bp.route('/admin/statistics')
@login_required
@admin_required
def statistics():
    """Страница статистики и аналитики."""
    raw_category = db.session.query(
        Complaint.category,
        func.count(Complaint.id).label('total'),
        func.count(db.case((Complaint.status == 'решено', 1))).label('resolved')
    ).filter(Complaint.is_approved == True).group_by(Complaint.category).all()

    category_stats = []
    for row in raw_category:
        category_stats.append({
            'category': row[0],
            'total': row[1],
            'resolved': row[2] or 0
        })

    raw_status = db.session.query(
        Complaint.status,
        func.count(Complaint.id).label('count')
    ).filter(Complaint.is_approved == True).group_by(Complaint.status).all()

    status_stats = [{'status': row[0], 'count': row[1]} for row in raw_status]

    recent = Complaint.query.filter_by(is_approved=True).order_by(
        Complaint.created_at.desc()
    ).limit(10).all()

    hot_spots = db.session.query(
        Complaint.category,
        func.count(Complaint.id).label('count')
    ).filter(
        Complaint.status != 'решено',
        Complaint.is_approved == True
    ).group_by(Complaint.category).order_by(
        func.count(Complaint.id).desc()
    ).all()

    top_authors = db.session.query(
        User.username,
        func.count(Complaint.id).label('count')
    ).join(Complaint, User.id == Complaint.author_id).filter(
        Complaint.is_approved == True
    ).group_by(User.username).order_by(
        func.count(Complaint.id).desc()
    ).limit(5).all()

    return render_template('admin/statistics_modern.html',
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
    return render_template('admin/users_modern.html', users=pagination.items, pagination=pagination)


@admin_bp.route('/admin/users/create', methods=['GET', 'POST'])
@login_required
@admin_required
def create_user():
    """Создание нового пользователя."""
    from werkzeug.security import generate_password_hash
    
    form = CreateUserForm()
    
    if form.validate_on_submit():
        try:
            existing_user = User.query.filter_by(email=form.email.data).first()
            if existing_user:
                flash('Пользователь с таким email уже существует.', 'danger')
                return render_template('admin/create_user_modern.html', form=form)
            
            user = User(
                username=form.username.data,
                email=form.email.data,
                password_hash=generate_password_hash(form.password.data),
                role=form.role.data
            )
            db.session.add(user)
            db.session.commit()
            
            flash(f'Пользователь "{user.username}" успешно создан.', 'success')
            return redirect(url_for('admin.admin_users'))
        except Exception as e:
            db.session.rollback()
            flash(f'Ошибка при создании пользователя: {str(e)}', 'danger')
            return render_template('admin/create_user_modern.html', form=form)
    
    return render_template('admin/create_user_modern.html', form=form)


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
