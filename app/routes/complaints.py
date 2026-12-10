"""
Маршруты для работы с жалобами: список, создание, просмотр, редактирование, удаление, лайки.
"""
import os
import uuid
from flask import Blueprint, render_template, redirect, url_for, flash, request, current_app, send_from_directory
from flask_login import login_required, current_user
from app import db
from app.models import Complaint, Notification, Like, Dislike
from app.forms import ComplaintForm

complaints_bp = Blueprint('complaints', __name__)


# ============================================================
# Система важности жалоб на основе рейтинга
# ============================================================

def get_importance_level(complaint):
    """Определяет уровень важности жалобы на основе рейтинга (лайки - дизлайки)."""
    rating = complaint.likes_count - complaint.dislikes_count
    
    if rating >= 30:
        return {
            'level': 'КРИТИЧЕСКАЯ',
            'icon': '🔴',
            'color': '#dc3545',
            'badge_class': 'danger',
            'css_class': 'critical'
        }
    elif rating >= 20:
        return {
            'level': 'СРОЧНАЯ',
            'icon': '🟠',
            'color': '#fd7e14',
            'badge_class': 'warning',
            'css_class': 'urgent'
        }
    elif rating >= 10:
        return {
            'level': 'ВАЖНАЯ',
            'icon': '🟡',
            'color': '#ffc107',
            'badge_class': 'warning',
            'css_class': 'important'
        }
    elif rating >= 5:
        return {
            'level': 'ОБЫЧНАЯ',
            'icon': '🔵',
            'color': '#0d6efd',
            'badge_class': 'primary',
            'css_class': 'normal'
        }
    elif rating >= 1:
        return {
            'level': 'НИЗКАЯ',
            'icon': '⚪',
            'color': '#6c757d',
            'badge_class': 'secondary',
            'css_class': 'low'
        }
    else:
        return {
            'level': 'НОВАЯ',
            'icon': '🆕',
            'color': '#6c757d',
            'badge_class': 'secondary',
            'css_class': 'new'
        }


# ============================================================
# Сервинг загруженных изображений
# ============================================================

@complaints_bp.route('/uploads/<path:filename>')
def serve_upload(filename):
    """Отдаёт загруженные изображения."""
    upload_dir = current_app.config['UPLOAD_FOLDER']
    return send_from_directory(upload_dir, filename, as_attachment=False)


@complaints_bp.route('/uploads/download/<path:filename>')
def download_upload(filename):
    """Скачивает загруженные изображения."""
    upload_dir = current_app.config['UPLOAD_FOLDER']
    return send_from_directory(upload_dir, filename, as_attachment=True)


def save_image(image_file):
    """Сохраняет загруженное изображение и возвращает имя файла."""
    if image_file:
        ext = os.path.splitext(image_file.filename)[1]
        filename = str(uuid.uuid4()) + ext
        filepath = os.path.join(current_app.config['UPLOAD_FOLDER'], filename)
        image_file.save(filepath)
        return filename
    return None


@complaints_bp.route('/complaints')
def complaint_list():
    """Список жалоб. Сортировка: сначала по рейтингу (лайки-дизлайки), потом по дате."""
    page = request.args.get('page', 1, type=int)
    category = request.args.get('category')
    status = request.args.get('status')
    sort_by = request.args.get('sort', 'rating')  # 'rating' или 'date'

    # Все пользователи видят все жалобы
    if sort_by == 'rating':
        # Рейтинг = лайки - дизлайки, сортируем по убыванию
        query = Complaint.query.order_by(
            (Complaint.likes_count - Complaint.dislikes_count).desc(),
            Complaint.created_at.desc()
        )
    elif sort_by == 'likes':
        query = Complaint.query.order_by(
            Complaint.likes_count.desc(),
            Complaint.created_at.desc()
        )
    else:
        query = Complaint.query.order_by(Complaint.created_at.desc())

    if category:
        query = query.filter_by(category=category)
    if status:
        query = query.filter_by(status=status)

    pagination = query.paginate(page=page, per_page=10, error_out=False)
    
    # Добавляем уровень важности к каждой жалобе
    for complaint in pagination.items:
        complaint.importance = get_importance_level(complaint)
    
    return render_template('complaints/list.html', pagination=pagination, sort_by=sort_by)


@complaints_bp.route('/complaints/new', methods=['GET', 'POST'])
@login_required
def create_complaint():
    """Создание новой жалобы."""
    form = ComplaintForm()
    if form.validate_on_submit():
        image_filename = save_image(form.image.data) if form.image.data else None
        complaint = Complaint(
            title=form.title.data,
            description=form.description.data,
            category=form.category.data,
            latitude=request.form.get('latitude', type=float),
            longitude=request.form.get('longitude', type=float),
            image_path=image_filename,
            author_id=current_user.id
        )
        db.session.add(complaint)
        db.session.flush()  # получаем ID жалобы

        # Уведомление автору — жалоба принята (с названием)
        notification = Notification(
            user_id=current_user.id,
            complaint_id=complaint.id,
            message='Ваша жалоба "{}" успешно подана и принята в обработку.'.format(complaint.title),
            is_read=False
        )
        db.session.add(notification)
        db.session.commit()

        flash('Жалоба "{}" успешно отправлена и принята в обработку.'.format(complaint.title), 'success')
        return redirect(url_for('complaints.complaint_list'))

    return render_template('complaints/create.html', form=form)


@complaints_bp.route('/complaints/<int:id>')
def complaint_detail(id):
    """Просмотр-details жалобы."""
    complaint = Complaint.query.get_or_404(id)
    complaint.importance = get_importance_level(complaint)
    return render_template('complaints/detail.html', complaint=complaint)


@complaints_bp.route('/complaints/<int:id>/edit', methods=['GET', 'POST'])
@login_required
def edit_complaint(id):
    """Редактирование жалобы (только автор или админ)."""
    complaint = Complaint.query.get_or_404(id)

    if complaint.author_id != current_user.id and not current_user.is_admin():
        flash('У вас нет прав для редактирования этой жалобы.', 'danger')
        return redirect(url_for('complaints.complaint_detail', id=id))

    form = ComplaintForm()
    if form.validate_on_submit():
        complaint.title = form.title.data
        complaint.description = form.description.data
        complaint.category = form.category.data
        if form.image.data:
            complaint.image_path = save_image(form.image.data)
        db.session.commit()
        flash('Жалоба "{}" обновлена.'.format(complaint.title), 'success')
        return redirect(url_for('complaints.complaint_detail', id=id))
    elif request.method == 'GET':
        form.title.data = complaint.title
        form.description.data = complaint.description
        form.category.data = complaint.category

    return render_template('complaints/edit.html', form=form, complaint=complaint)


@complaints_bp.route('/complaints/<int:id>/delete', methods=['POST'])
@login_required
def delete_complaint(id):
    """Удаление жалобы (только автор или админ)."""
    complaint = Complaint.query.get_or_404(id)

    if complaint.author_id != current_user.id and not current_user.is_admin():
        flash('У вас нет прав для удаления этой жалобы.', 'danger')
        return redirect(url_for('complaints.complaint_detail', id=id))

    db.session.delete(complaint)
    db.session.commit()
    flash('Жалоба "{}" удалена.'.format(complaint.title), 'success')
    return redirect(request.referrer or url_for('complaints.complaint_list'))


@complaints_bp.route('/complaints/archived')
def complaint_archived():
    """Архив решённых жалоб. Видят все, но админ — все, пользователь — только свои."""
    page = request.args.get('page', 1, type=int)
    category = request.args.get('category')

    # Фильтруем только решённые жалобы
    query = Complaint.query.filter_by(status='решено').order_by(
        Complaint.updated_at.desc()
    )

    if current_user.is_authenticated and current_user.is_admin():
        # Администратор видит все решённые жалобы
        pass
    else:
        # Обычный пользователь видит только свои решённые жалобы
        if current_user.is_authenticated:
            query = query.filter_by(author_id=current_user.id)
        else:
            # Неавторизованный пользователь видит пустой архив
            return render_template('complaints/archived.html', pagination=None, archived_count=0)

    if category:
        query = query.filter_by(category=category)

    pagination = query.paginate(page=page, per_page=10, error_out=False)
    archived_count = Complaint.query.filter_by(status='решено').count()

    return render_template('complaints/archived.html',
                           pagination=pagination,
                           archived_count=archived_count)


# ============================================================
# Лайки жалоб
# ============================================================

@complaints_bp.route('/complaints/<int:id>/like', methods=['POST'])
@login_required
def like_complaint(id):
    """Поставить лайк у жалобы, удалить дизлайк если есть."""
    complaint = Complaint.query.get_or_404(id)
    
    # Проверяем, есть ли уже дизлайк от этого пользователя
    existing_dislike = Dislike.query.filter_by(
        complaint_id=complaint.id,
        user_id=current_user.id
    ).first()
    
    # Проверяем, есть ли уже лайк от этого пользователя
    existing_like = Like.query.filter_by(
        complaint_id=complaint.id,
        user_id=current_user.id
    ).first()
    
    response_data = {}
    
    if existing_like:
        # Убираем лайк (отмена)
        db.session.delete(existing_like)
        complaint.likes_count = max(0, complaint.likes_count - 1)
        response_data = {
            'success': True,
            'likes_count': complaint.likes_count,
            'dislikes_count': complaint.dislikes_count,
            'action': 'like_removed',
            'message': 'Лайк удалён'
        }
    else:
        # Если есть дизлайк - удаляем его
        if existing_dislike:
            db.session.delete(existing_dislike)
            complaint.dislikes_count = max(0, complaint.dislikes_count - 1)
        
        # Ставим новый лайк
        like = Like(complaint_id=complaint.id, user_id=current_user.id)
        db.session.add(like)
        complaint.likes_count += 1
        
        response_data = {
            'success': True,
            'likes_count': complaint.likes_count,
            'dislikes_count': complaint.dislikes_count,
            'action': 'like_added',
            'message': 'Лайк поставлен'
        }
    
    db.session.commit()
    
    # Возвращаем JSON для AJAX
    from flask import jsonify
    return jsonify(response_data)


@complaints_bp.route('/complaints/<int:id>/user-liked', methods=['GET'])
def check_user_liked(id):
    """Проверяет, лайкал ли пользователь эту жалобу."""
    if not current_user.is_authenticated:
        from flask import jsonify
        return jsonify({'liked': False})
    
    complaint = Complaint.query.get_or_404(id)
    liked = Like.query.filter_by(
        complaint_id=complaint.id,
        user_id=current_user.id
    ).first() is not None
    
    from flask import jsonify
    return jsonify({'liked': liked})


# ============================================================
# Дизлайки жалоб
# ============================================================

@complaints_bp.route('/complaints/<int:id>/dislike', methods=['POST'])
@login_required
def dislike_complaint(id):
    """Поставить дизлайк у жалобы, удалить лайк если есть."""
    complaint = Complaint.query.get_or_404(id)
    
    # Проверяем, есть ли уже лайк от этого пользователя
    existing_like = Like.query.filter_by(
        complaint_id=complaint.id,
        user_id=current_user.id
    ).first()
    
    # Проверяем, есть ли уже дизлайк от этого пользователя
    existing_dislike = Dislike.query.filter_by(
        complaint_id=complaint.id,
        user_id=current_user.id
    ).first()
    
    response_data = {}
    
    if existing_dislike:
        # Убираем дизлайк (отмена)
        db.session.delete(existing_dislike)
        complaint.dislikes_count = max(0, complaint.dislikes_count - 1)
        response_data = {
            'success': True,
            'likes_count': complaint.likes_count,
            'dislikes_count': complaint.dislikes_count,
            'action': 'dislike_removed',
            'message': 'Дизлайк удалён'
        }
    else:
        # Если есть лайк - удаляем его
        if existing_like:
            db.session.delete(existing_like)
            complaint.likes_count = max(0, complaint.likes_count - 1)
        
        # Ставим новый дизлайк
        dislike = Dislike(complaint_id=complaint.id, user_id=current_user.id)
        db.session.add(dislike)
        complaint.dislikes_count += 1
        
        response_data = {
            'success': True,
            'likes_count': complaint.likes_count,
            'dislikes_count': complaint.dislikes_count,
            'action': 'dislike_added',
            'message': 'Дизлайк поставлен'
        }
    
    db.session.commit()
    
    from flask import jsonify
    return jsonify(response_data)


@complaints_bp.route('/complaints/<int:id>/user-disliked', methods=['GET'])
def check_user_disliked(id):
    """Проверяет, дизлайкал ли пользователь эту жалобу."""
    if not current_user.is_authenticated:
        from flask import jsonify
        return jsonify({'disliked': False})
    
    complaint = Complaint.query.get_or_404(id)
    disliked = Dislike.query.filter_by(
        complaint_id=complaint.id,
        user_id=current_user.id
    ).first() is not None
    
    from flask import jsonify
    return jsonify({'disliked': disliked})
