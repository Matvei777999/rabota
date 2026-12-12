"""
Формы WTForms для всех страниц приложения.
"""
from flask_wtf import FlaskForm
from wtforms import (
    StringField, PasswordField, BooleanField, SubmitField,
    TextAreaField, FileField, SelectField
)
from wtforms.validators import (
    DataRequired, Email, EqualTo, Length, Optional, ValidationError
)
from app.models import User


class RegistrationForm(FlaskForm):
    """Форма регистрации пользователя."""
    username = StringField('Имя пользователя', validators=[
        DataRequired(), Length(min=3, max=80)
    ])
    email = StringField('Email', validators=[DataRequired(), Email()])
    password = PasswordField('Пароль', validators=[
        DataRequired(), Length(min=6)
    ])
    password2 = PasswordField('Подтверждение пароля', validators=[
        DataRequired(), EqualTo('password')
    ])
    submit = SubmitField('Зарегистрироваться')

    def validate_username(self, field):
        if User.query.filter_by(username=field.data).first():
            raise ValidationError('Такое имя пользователя уже занято.')

    def validate_email(self, field):
        if User.query.filter_by(email=field.data).first():
            raise ValidationError('Этот email уже зарегистрирован.')


class LoginForm(FlaskForm):
    """Форма входа."""
    email = StringField('Email', validators=[DataRequired(), Email()])
    password = PasswordField('Пароль', validators=[DataRequired()])
    remember = BooleanField('Запомнить меня')
    submit = SubmitField('Войти')


class ComplaintForm(FlaskForm):
    """Форма создания/редактирования жалобы."""
    title = StringField('Заголовок', validators=[
        DataRequired(), Length(max=200)
    ])
    description = TextAreaField('Описание', validators=[DataRequired()])
    category = SelectField('Категория', choices=[
        ('мусор', '🗑️ Мусор и отходы'),
        ('дороги', '🛣️ Дороги и тротуары'),
        ('освещение', '💡 Освещение'),
        ('реклама', '📢 Реклама'),
        ('подъезды', '🚪 Подъезды'),
        ('торговля', '🏪 Торговля'),
        ('животные', '🐾 Животные'),
        ('парки', '🌳 Парки и скверы'),
        ('вода', '💧 Водоснабжение'),
        ('отопление', '🔥 Отопление'),
        ('электричество', '⚡ Электричество'),
        ('шум', '🔊 Шум'),
        ('транспорт', '🚌 Транспорт'),
        ('строительство', '🏗️ Строительство'),
        ('другое', '📋 Другое'),
    ], validators=[DataRequired()])
    image = FileField('Фото')
    submit = SubmitField('Отправить')


class AdminComplaintForm(FlaskForm):
    """Форма администратора для смены статуса."""
    status = SelectField('Статус', choices=[
        ('принято', 'Принято'),
        ('в работе', 'В работе'),
        ('решено', 'Решено'),
    ], validators=[DataRequired()])
    submit = SubmitField('Обновить')


class CreateUserForm(FlaskForm):
    """Форма создания пользователя администратором."""
    username = StringField('Имя пользователя', validators=[
        DataRequired(), Length(min=3, max=80)
    ])
    email = StringField('Email', validators=[DataRequired(), Email()])
    password = PasswordField('Пароль', validators=[
        DataRequired(), Length(min=6)
    ])
    role = SelectField('Роль', choices=[
        ('user', 'Житель'),
        ('admin', 'Администратор'),
    ], validators=[DataRequired()])
    submit = SubmitField('Создать')


class CreateDemoAccountForm(FlaskForm):
    """Форма создания демо-аккаунта."""
    username = StringField('Имя пользователя', validators=[
        DataRequired(), Length(min=3, max=80)
    ])
    password = PasswordField('Пароль', validators=[
        DataRequired(), Length(min=6)
    ])
    role = SelectField('Роль', choices=[
        ('user', 'Житель'),
        ('admin', 'Администратор'),
    ], validators=[DataRequired()])
    submit = SubmitField('Создать демо-аккаунт')
