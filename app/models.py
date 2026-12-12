"""
Модели базы данных.
User — пользователи (жители и администраторы).
Complaint — жалобы жителей.
Notification — уведомления об изменениях статусов.
DistrictStats — статистика по районам (резерв для расширенной аналитики).
"""
from datetime import datetime
from app import db
from flask_login import UserMixin


class User(UserMixin, db.Model):
    """Модель пользователя."""
    __tablename__ = 'user'

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), default='user', nullable=False)
    date_joined = db.Column(db.DateTime, default=datetime.utcnow)

    # Связи
    complaints = db.relationship('Complaint', backref='author', lazy=True)
    notifications = db.relationship(
        'Notification', backref='user', lazy=True,
        foreign_keys='Notification.user_id'
    )

    def is_admin(self):
        return self.role == 'admin'

    def __repr__(self):
        return f'<User {self.username}>'


class Complaint(db.Model):
    """Модель жалобы."""
    __tablename__ = 'complaint'

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, nullable=False)
    category = db.Column(db.String(50), nullable=False)
    status = db.Column(db.String(20), default='принято', nullable=False)
    is_approved = db.Column(db.Boolean, default=False, nullable=False)  # Модерация админом
    likes_count = db.Column(db.Integer, default=0, nullable=False)
    dislikes_count = db.Column(db.Integer, default=0, nullable=False)
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)
    image_path = db.Column(db.String(500), nullable=True)
    author_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Связи
    notifications = db.relationship('Notification', backref='complaint', lazy=True, cascade='all, delete-orphan')
    likes = db.relationship('Like', backref='complaint', lazy=True, cascade='all, delete-orphan')
    dislikes = db.relationship('Dislike', backref='complaint', lazy=True, cascade='all, delete-orphan')

    def __repr__(self):
        return f'<Complaint {self.title}>'


class Notification(db.Model):
    """Модель уведомления."""
    __tablename__ = 'notification'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    complaint_id = db.Column(db.Integer, db.ForeignKey('complaint.id'), nullable=False)
    message = db.Column(db.String(500), nullable=False)
    is_read = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def __repr__(self):
        return f'<Notification {self.message[:50]}>'


class DistrictStats(db.Model):
    """Модель статистики по районам (резерв для расширенной аналитики)."""
    __tablename__ = 'district_stats'

    id = db.Column(db.Integer, primary_key=True)
    district_name = db.Column(db.String(100), nullable=False)
    total_complaints = db.Column(db.Integer, default=0)
    resolved_complaints = db.Column(db.Integer, default=0)
    avg_resolution_time = db.Column(db.Float, nullable=True)

    def __repr__(self):
        return f'<DistrictStats {self.district_name}>'


class Like(db.Model):
    """Модель лайка жалобы."""
    __tablename__ = 'like'

    id = db.Column(db.Integer, primary_key=True)
    complaint_id = db.Column(db.Integer, db.ForeignKey('complaint.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Уникальный индекс: один пользователь — один лайк на жалобу
    __table_args__ = (
        db.UniqueConstraint('complaint_id', 'user_id', name='unique_complaint_user_like'),
    )

    def __repr__(self):
        return f'<Like {self.complaint_id} by {self.user_id}>'


class Dislike(db.Model):
    """Модель дизлайка жалобы."""
    __tablename__ = 'dislike'

    id = db.Column(db.Integer, primary_key=True)
    complaint_id = db.Column(db.Integer, db.ForeignKey('complaint.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Уникальный индекс: один пользователь — один дизлайк на жалобу
    __table_args__ = (
        db.UniqueConstraint('complaint_id', 'user_id', name='unique_complaint_user_dislike'),
    )

    def __repr__(self):
        return f'<Dislike {self.complaint_id} by {self.user_id}>'
