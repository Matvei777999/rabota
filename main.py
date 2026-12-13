#!/usr/bin/env python3
"""
ТОЧКА ВХОДА В ПРИЛОЖЕНИЕ "ЖАЛОБЫ ЖИТЕЛЕЙ"

ОПИСАНИЕ:
Это основная точка входа Flask приложения - городской системы обратной связи.
Жители подают жалобы с фото и геолокацией, администраторы управляют ими.

СТРУКТУРА:
- app/__init__.py: Фабрика Flask приложения
- app/routes/: Маршруты (auth, main, complaints, admin, api)
- app/models.py: Модели базы данных (User, Complaint, Notification)
- app/forms.py: WTForms для всех форм
- app/templates/: Jinja2 шаблоны
- app/static/: CSS, JS, изображения

ДОКУМЕНТАЦИЯ:
1. README.md - Основная документация
2. README_FULL.md - Полная документация с инструкциями по развертыванию
3. DEPLOYMENT_GUIDE.md - Руководство по развертыванию на разных платформах
4. Комментарии в коде - Подробное описание функций и классов

ЗАПУСК:
1. Установите зависимости: pip install -r requirements.txt
2. Запустите: python main.py
3. Откройте: http://localhost:5000

ДЕМО АККАУНТЫ:
- Житель: user1@example.com / user123
- Админ: admin@example.com / admin123
"""

# ============================================================
# ИМПОРТЫ И НАСТРОЙКИ
# ============================================================
from app import create_app  # Импорт фабрики приложения из пакета app

# Создаем экземпляр Flask приложения
# Функция create_app() настроит все расширения, зарегистрирует blueprints и создаст таблицы БД
app = create_app()

# ============================================================
# ЗАПУСК ПРИЛОЖЕНИЯ
# ============================================================
if __name__ == '__main__':
    """
    Точка входа при запуске напрямую (не через WSGI сервер).
    
    Режимы:
    - debug=True: Режим разработки с автоперезагрузкой и детальными ошибками
    - debug=False: Продакшен режим (используйте для развертывания)
    
    Для продакшена используйте Gunicorn или другой WSGI сервер:
    gunicorn --workers 3 --bind 0.0.0.0:5000 main:app
    """
    
    # Запускаем Flask сервер
    # Порт: 5000 (стандартный для Flask)
    # Хост: 0.0.0.0 (доступно со всех интерфейсов)
    # Отладка: True для разработки, False для продакшена
    app.run(
        debug=True,      # Включить режим отладки (автоперезагрузка, детальные ошибки)
        host='0.0.0.0',  # Принимать подключения со всех сетевых интерфейсов
        port=5000        # Порт для доступа к приложению
    )
    
    # ============================================================
    # ИНФОРМАЦИЯ ДЛЯ РАЗРАБОТЧИКОВ
    # ============================================================
    """
    ПУТИ К КЛЮЧЕВЫМ КОМПОНЕНТАМ:
    
    1. МАРШРУТЫ:
    - Аутентификация: app/routes/auth.py
    - Основные страницы: app/routes/main.py  
    - Жалобы: app/routes/complaints.py
    - Админ-панель: app/routes/admin.py
    - API: app/routes/api.py
    
    2. МОДЕЛИ БАЗЫ ДАННЫХ:
    - Пользователи: app/models.py -> class User
    - Жалобы: app/models.py -> class Complaint
    - Уведомления: app/models.py -> class Notification
    - Лайки/Дизлайки: app/models.py -> class Like, Dislike
    
    3. ФОРМЫ:
    - Регистрация: app/forms.py -> class RegistrationForm
    - Вход: app/forms.py -> class LoginForm
    - Жалобы: app/forms.py -> class ComplaintForm
    - Админ: app/forms.py -> class AdminComplaintForm, CreateUserForm
    
    4. ШАБЛОНЫ:
    - Базовый: app/templates/base_modern.html
    - Главная: app/templates/index_modern.html
    - Карта: app/templates/map_modern.html
    - Создание жалобы: app/templates/complaints/create_modern.html
    
    5. СТАТИЧЕСКИЕ ФАЙЛЫ:
    - CSS: app/static/css/modern.css
    - JavaScript: app/static/js/
    - Изображения: app/static/images/
    
    УСТРАНЕНИЕ НЕПОЛАДОК:
    1. Карта не загружается: Проверьте интернет соединение
    2. База данных не создается: Проверьте права на папку instance/
    3. Фотографии не загружаются: Проверьте права на папку uploads/
    4. Ошибки 500: Проверьте логи Flask в консоли
    
    ДЛЯ РАЗВЕРТЫВАНИЯ:
    1. Прочитайте DEPLOYMENT_GUIDE.md
    2. Установите debug=False
    3. Настройте SECRET_KEY в переменных окружения
    4. Используйте Gunicorn для продакшена
    """
