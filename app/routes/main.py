"""
Основные маршруты: главная, карта, личный кабинет, уведомления.
"""
from flask import Blueprint, render_template, redirect, url_for, flash, request
from flask_login import login_required, current_user
from app import db
from app.models import Complaint, Notification

main_bp = Blueprint('main', __name__)


@main_bp.route('/')
def index():
    """Главная страница с последними жалобами и статистикой."""
    recent_complaints = Complaint.query.order_by(
        Complaint.created_at.desc()
    ).limit(5).all()
    total = Complaint.query.count()
    pending = Complaint.query.filter_by(status='принято').count()
    in_progress = Complaint.query.filter_by(status='в работе').count()
    resolved = Complaint.query.filter_by(status='решено').count()
    return render_template('index_modern.html',
                           recent_complaints=recent_complaints,
                           total_complaints=total,
                           pending_count=pending,
                           in_progress_count=in_progress,
                           resolved_count=resolved)


@main_bp.route('/map')
def map_page():
    """Страница интерактивной карты."""
    from app.models import Complaint
    complaints = Complaint.query.filter(
        Complaint.latitude.isnot(None),
        Complaint.longitude.isnot(None)
    ).all()
    return render_template('map_modern.html', complaints=complaints)


@main_bp.route('/account')
@login_required
def account():
    """Личный кабинет пользователя."""
    my_complaints = Complaint.query.filter_by(
        author_id=current_user.id
    ).order_by(Complaint.created_at.desc()).all()
    unread_count = len([n for n in current_user.notifications if not n.is_read])
    return render_template('account/dashboard_modern.html',
                           user_complaints=my_complaints,
                           unread_count=unread_count)


@main_bp.route('/notifications')
@login_required
def notifications():
    """Страница уведомлений пользователя."""
    page = request.args.get('page', 1, type=int)
    notifs = Notification.query.filter_by(user_id=current_user.id) \
        .order_by(Notification.created_at.desc()) \
        .paginate(page=page, per_page=10, error_out=False)
    return render_template('notifications/list_modern.html', notifications=notifs)


@main_bp.route('/notifications/mark-read/<int:id>', methods=['POST'])
@login_required
def mark_notification_read(id):
    """Пометить уведомление как прочитанное."""
    notif = Notification.query.get_or_404(id)
    if notif.user_id == current_user.id:
        notif.is_read = True
        db.session.commit()
    return redirect(request.referrer or url_for('main.notifications'))


@main_bp.route('/notifications/mark-all-read', methods=['POST'])
@login_required
def mark_all_notifications_read():
    """Пометить все уведомления как прочитанные."""
    Notification.query.filter_by(
        user_id=current_user.id, is_read=False
    ).update({'is_read': True})
    db.session.commit()
    flash('Все уведомления прочитаны.', 'success')
    return redirect(url_for('main.notifications'))



@main_bp.route('/map_simple')
def map_simple():
    """Простая страница карты для создания жалоб."""
    return render_template('map_simple.html')


@main_bp.route('/simple')
def index_simple():
    """Простая главная страница."""
    return render_template('index_simple.html')