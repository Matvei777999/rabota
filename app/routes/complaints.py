"""
Маршруты для работы с жалобами: список, создание, просмотр, редактирование, удаление, лайки.
"""
import os
import uuid
from flask import Blueprint, render_template, redirect, url_for, flash, request, current_app, send_from_directory, jsonify
from flask_login import login_required, current_user
from app import db
from app.models import Complaint, Notification, Like, Dislike
from app.forms import ComplaintForm
from sqlalchemy import desc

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
            'color': '#ef4444',
            'badge_class': 'danger',
            'css_class': 'critical'
        }
    elif rating >= 20:
        return {
            'level': 'СРОЧНАЯ',
            'icon': '🟠',
            'color': '#f97316',
            'badge_class': 'warning',
            'css_class': 'urgent'
        }
    elif rating >= 10:
        return {
            'level': 'ВАЖНАЯ',
            'icon': '🟡',
            'color': '#fbbf24',
            'badge_class': 'warning',
            'css_class': 'important'
        }
    elif rating >= 5:
        return {
            'level': 'ОБЫЧНАЯ',
            'icon': '🔵',
            'color': '#3b82f6',
            'badge_class': 'primary',
            'css_class': 'normal'
        }
    elif rating >= 1:
        return {
            'level': 'НИЗКАЯ',
            'icon': '⚪',
            'color': '#71717a',
            'badge_class': 'secondary',
            'css_class': 'low'
        }
    elif rating >= -5:
        return {
            'level': 'НОВАЯ',
            'icon': '🆕',
            'color': '#a855f7',
            'badge_class': 'secondary',
            'css_class': 'new'
        }
    else:
        return {
            'level': 'СПАМ',
            'icon': '⚠️',
            'color': '#dc2626',
            'badge_class': 'danger',
            'css_class': 'spam'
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
    """Список жалоб. Сортировка: сначала по рейтингу (лайки-дизлайки), потом по дате. Решённые не показываются."""
    page = request.args.get('page', 1, type=int)
    category = request.args.get('category')
    status = request.args.get('status')

    # Показываем только одобренные админом жалобы, ИСКЛЮЧАЯ решённые (они в архиве)
    query = Complaint.query.filter_by(is_approved=True)
    
    # Если не указан статус или статус не "решено", исключаем решённые
    if not status or status != 'решено':
        query = query.filter(Complaint.status != 'решено')
    
    # Сортировка по рейтингу
    query = query.order_by(
        desc(Complaint.likes_count - Complaint.dislikes_count),
        Complaint.created_at.desc()
    )

    if category:
        query = query.filter_by(category=category)
    if status:
        query = query.filter_by(status=status)

    pagination = query.paginate(page=page, per_page=10, error_out=False)
    
    # Добавляем уровень важности к каждой жалобе
    for complaint in pagination.items:
        complaint.importance = get_importance_level(complaint)
    
    return render_template('complaints/list_modern.html', complaints=pagination.items, pagination=pagination)


@complaints_bp.route('/complaints/new', methods=['GET', 'POST'])
@login_required
def create_complaint():
    """Создание новой жалобы."""
    form = ComplaintForm()
    
    url_lat = request.args.get('lat', type=float)
    url_lng = request.args.get('lng', type=float)
    
    if form.validate_on_submit():
        print("=== DEBUG: Form submitted successfully ===")
        print(f"Title: {form.title.data}")
        print(f"Description: {form.description.data}")
        print(f"Category: {form.category.data}")
        
        image_filename = save_image(form.image.data) if form.image.data else None
        print(f"Image filename: {image_filename}")
        
        # Получаем координаты с правильной обработкой пустых значений
        lat_str = request.form.get('latitude', '')
        lng_str = request.form.get('longitude', '')
        print(f"Raw lat string: '{lat_str}'")
        print(f"Raw lng string: '{lng_str}'")
        
        lat = None
        lng = None
        
        # Конвертируем только если значения не пустые
        if lat_str and lat_str.strip():
            try:
                lat = float(lat_str)
                print(f"Converted lat: {lat}")
                if lat < -90 or lat > 90:
                    print(f"Invalid lat: {lat}")
                    flash('Некорректная широта. Допустимый диапазон: -90 до 90', 'danger')
                    return render_template('complaints/create_modern.html', form=form)
            except ValueError:
                print(f"ValueError converting lat: {lat_str}")
                flash('Некорректный формат широты', 'danger')
                return render_template('complaints/create_modern.html', form=form)
        
        if lng_str and lng_str.strip():
            try:
                lng = float(lng_str)
                print(f"Converted lng: {lng}")
                if lng < -180 or lng > 180:
                    print(f"Invalid lng: {lng}")
                    flash('Некорректная долгота. Допустимый диапазон: -180 до 180', 'danger')
                    return render_template('complaints/create_modern.html', form=form)
            except ValueError:
                print(f"ValueError converting lng: {lng_str}")
                flash('Некорректный формат долготы', 'danger')
                return render_template('complaints/create_modern.html', form=form)
        
        print(f"Final coordinates: lat={lat}, lng={lng}")
        
        # Начальные значения лайков и дизлайков - 0
        initial_likes = 0
        initial_dislikes = 0
        
        try:
            complaint = Complaint(
                title=form.title.data,
                description=form.description.data,
                category=form.category.data,
                latitude=lat,
                longitude=lng,
                image_path=image_filename,
                author_id=current_user.id,
                is_approved=False,  # Требует модерации
                likes_count=initial_likes,
                dislikes_count=initial_dislikes
            )
            db.session.add(complaint)
            db.session.flush()

            notification = Notification(
                user_id=current_user.id,
                complaint_id=complaint.id,
                message='Ваша жалоба "{}" отправлена на модерацию. После проверки она станет видна всем.'.format(complaint.title),
                is_read=False
            )
            db.session.add(notification)
            db.session.commit()
            
            print(f"=== DEBUG: Complaint created successfully with ID: {complaint.id} ===")

            flash('Жалоба "{}" отправлена на модерацию. После одобрения администратором она станет видна всем.'.format(complaint.title), 'success')
            return redirect(url_for('complaints.complaint_list'))
            
        except Exception as e:
            print(f"=== DEBUG: Error creating complaint: {e} ===")
            db.session.rollback()
            flash(f'Ошибка при создании жалобы: {e}', 'danger')
            return render_template('complaints/create_modern.html', form=form)

    else:
        print("=== DEBUG: Form validation failed ===")
        print(f"Form errors: {form.errors}")
    
    return render_template('complaints/create_modern.html', form=form, url_lat=url_lat, url_lng=url_lng)


@complaints_bp.route('/complaints/<int:id>')
def complaint_detail(id):
    """Просмотр-details жалобы."""
    complaint = Complaint.query.get_or_404(id)
    
    # Если жалоба не одобрена, только админ и автор могут её видеть
    if not complaint.is_approved:
        if not current_user.is_authenticated or (not current_user.is_admin() and current_user.id != complaint.author_id):
            flash('Эта жалоба ещё не прошла модерацию.', 'warning')
            return redirect(url_for('complaints.complaint_list'))
    
    complaint.importance = get_importance_level(complaint)
    return render_template('complaints/detail_modern.html', complaint=complaint)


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

    return render_template('complaints/edit_modern.html', form=form, complaint=complaint)


@complaints_bp.route('/complaints/<int:id>/delete', methods=['POST'])
@login_required
def delete_complaint(id):
    """Удаление жалобы (только автор или админ)."""
    complaint = Complaint.query.get_or_404(id)

    if complaint.author_id != current_user.id and not current_user.is_admin():
        flash('У вас нет прав для удаления этой жалобы.', 'danger')
        return redirect(url_for('complaints.complaint_detail', id=id))

    title = complaint.title
    db.session.delete(complaint)
    db.session.commit()
    flash('Жалоба "{}" удалена.'.format(title), 'success')
    # ВСЕГДА перенаправляем на страницу со списком жалоб
    return redirect(url_for('complaints.complaint_list'))


@complaints_bp.route('/complaints/archived')
def complaint_archived():
    """Архив решённых жалоб."""
    page = request.args.get('page', 1, type=int)
    category = request.args.get('category')

    query = Complaint.query.filter_by(status='решено', is_approved=True).order_by(
        Complaint.updated_at.desc()
    )

    if category:
        query = query.filter_by(category=category)

    pagination = query.paginate(page=page, per_page=10, error_out=False)
    archived_count = Complaint.query.filter_by(status='решено', is_approved=True).count()

    for complaint in pagination.items:
        complaint.importance = get_importance_level(complaint)

    return render_template('complaints/archived_modern.html',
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
    
    existing_dislike = Dislike.query.filter_by(
        complaint_id=complaint.id,
        user_id=current_user.id
    ).first()
    
    existing_like = Like.query.filter_by(
        complaint_id=complaint.id,
        user_id=current_user.id
    ).first()
    
    response_data = {}
    
    if existing_like:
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
        if existing_dislike:
            db.session.delete(existing_dislike)
            complaint.dislikes_count = max(0, complaint.dislikes_count - 1)
        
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
    return jsonify(response_data)


@complaints_bp.route('/complaints/<int:id>/dislike', methods=['POST'])
@login_required
def dislike_complaint(id):
    """Поставить дизлайк у жалобы, удалить лайк если есть."""
    complaint = Complaint.query.get_or_404(id)
    
    existing_like = Like.query.filter_by(
        complaint_id=complaint.id,
        user_id=current_user.id
    ).first()
    
    existing_dislike = Dislike.query.filter_by(
        complaint_id=complaint.id,
        user_id=current_user.id
    ).first()
    
    response_data = {}
    
    if existing_dislike:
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
        if existing_like:
            db.session.delete(existing_like)
            complaint.likes_count = max(0, complaint.likes_count - 1)
        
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
    return jsonify(response_data)


@complaints_bp.route('/complaints/<int:id>/user-liked', methods=['GET'])
def check_user_liked(id):
    """Проверяет, лайкал ли пользователь эту жалобу."""
    if not current_user.is_authenticated:
        return jsonify({'liked': False})
    
    complaint = Complaint.query.get_or_404(id)
    liked = Like.query.filter_by(
        complaint_id=complaint.id,
        user_id=current_user.id
    ).first() is not None
    
    return jsonify({'liked': liked})


@complaints_bp.route('/complaints/<int:id>/user-disliked', methods=['GET'])
def check_user_disliked(id):
    """Проверяет, дизлайкал ли пользователь эту жалобу."""
    if not current_user.is_authenticated:
        return jsonify({'disliked': False})
    
    complaint = Complaint.query.get_or_404(id)
    disliked = Dislike.query.filter_by(
        complaint_id=complaint.id,
        user_id=current_user.id
    ).first() is not None
    
    return jsonify({'disliked': disliked})


# ============================================================
# ПРОСТОЙ МАРШРУТ ДЛЯ СОЗДАНИЯ ЖАЛОБЫ С КАРТОЙ
# ============================================================

@complaints_bp.route('/complaints/new_simple', methods=['GET', 'POST'])
@login_required
def create_complaint_simple():
    """Простая версия создания жалобы с картой."""
    if request.method == 'POST':
        try:
            # Получаем данные из формы
            title = request.form.get('title', '').strip()
            description = request.form.get('description', '').strip()
            category = request.form.get('category', '').strip()
            latitude = request.form.get('latitude', '').strip()
            longitude = request.form.get('longitude', '').strip()
            
            # Валидация
            if not title:
                flash('Введите заголовок жалобы', 'danger')
                return render_template('complaints/create_simple.html')
            
            if not description:
                flash('Введите описание проблемы', 'danger')
                return render_template('complaints/create_simple.html')
            
            if not category:
                flash('Выберите категорию', 'danger')
                return render_template('complaints/create_simple.html')
            
            # Обработка координат
            lat = None
            lng = None
            
            if latitude:
                try:
                    lat = float(latitude)
                    if lat < -90 or lat > 90:
                        flash('Некорректная широта', 'danger')
                        return render_template('complaints/create_simple.html')
                except ValueError:
                    flash('Некорректный формат широты', 'danger')
                    return render_template('complaints/create_simple.html')
            
            if longitude:
                try:
                    lng = float(longitude)
                    if lng < -180 or lng > 180:
                        flash('Некорректная долгота', 'danger')
                        return render_template('complaints/create_simple.html')
                except ValueError:
                    flash('Некорректный формат долготы', 'danger')
                    return render_template('complaints/create_simple.html')
            
            # Обработка изображения
            image_file = request.files.get('image')
            image_filename = None
            
            if image_file and image_file.filename:
                # Проверка типа файла
                allowed_extensions = {'jpg', 'jpeg', 'png', 'gif', 'webp'}
                if '.' in image_file.filename and image_file.filename.rsplit('.', 1)[1].lower() in allowed_extensions:
                    image_filename = save_image(image_file)
            
            # Создаем жалобу
            complaint = Complaint(
                title=title,
                description=description,
                category=category,
                latitude=lat,
                longitude=lng,
                image_path=image_filename,
                author_id=current_user.id,
                is_approved=False,
                likes_count=0,
                dislikes_count=0
            )
            
            db.session.add(complaint)
            db.session.flush()
            
            # Добавляем уведомление
            notification = Notification(
                user_id=current_user.id,
                complaint_id=complaint.id,
                message=f'Ваша жалоба "{complaint.title}" отправлена на модерацию.',
                is_read=False
            )
            db.session.add(notification)
            
            db.session.commit()
            
            flash(f'✅ Жалоба "{complaint.title}" успешно отправлена! После модерации она станет видна всем.', 'success')
            return redirect(url_for('complaints.complaint_list'))
            
        except Exception as e:
            db.session.rollback()
            print(f"Ошибка при создании жалобы: {e}")
            flash('Ошибка при отправке жалобы. Попробуйте снова.', 'danger')
            return render_template('complaints/create_simple.html')
    
    # GET запрос - отображаем форму
    return render_template('complaints/create_simple.html')