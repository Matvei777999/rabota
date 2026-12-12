"""
API-маршруты для интерактивной карты и статистики.
"""
from flask import Blueprint, jsonify
from app.models import Complaint

api_bp = Blueprint('api', __name__)


@api_bp.route('/complaints/markers')
def complaint_markers():
    """Возвращает список жалоб с координатами для отображения на карте."""
    complaints = Complaint.query.filter(
        Complaint.latitude.isnot(None),
        Complaint.longitude.isnot(None)
    ).all()

    markers = []
    for c in complaints:
        markers.append({
            'id': c.id,
            'title': c.title,
            'category': c.category,
            'status': c.status,
            'latitude': c.latitude,
            'longitude': c.longitude,
            'description': c.description[:100],
            'image_path': c.image_path,
            'author': c.author.username,
            'created_at': c.created_at.strftime('%d.%m.%Y')
        })

    return jsonify(markers)


@api_bp.route('/stats')
def stats():
    """Возвращает сводную статистику в JSON."""
    from sqlalchemy import func
    total = Complaint.query.count()
    pending = Complaint.query.filter_by(status='принято').count()
    in_progress = Complaint.query.filter_by(status='в работе').count()
    resolved = Complaint.query.filter_by(status='решено').count()

    return jsonify({
        'total': total,
        'pending': pending,
        'in_progress': in_progress,
        'resolved': resolved
    })
