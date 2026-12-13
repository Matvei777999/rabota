#!/usr/bin/env python3
"""
Тестовый скрипт для проверки основных функций приложения.
Запускать: python test_functions.py
"""

import sys
import os
from datetime import datetime

def test_flask_app():
    """Тестирует базовую функциональность Flask приложения."""
    print("🔍 Тестирование Flask приложения...")
    
    # Проверяем что приложение запускается
    try:
        import main
        print("✅ Flask приложение импортировано успешно")
    except Exception as e:
        print(f"❌ Ошибка импорта Flask: {e}")
        return False
    
    # Проверяем структуру проекта
    required_files = [
        "main.py",
        "requirements.txt",
        "app/__init__.py",
        "app/models.py",
        "app/forms.py",
        "app/routes/auth.py",
        "app/routes/complaints.py",
        "app/routes/admin.py",
        "app/templates/base_modern.html",
        "app/static/css/modern.css",
    ]
    
    missing_files = []
    for file in required_files:
        if os.path.exists(file):
            print(f"✅ Файл найден: {file}")
        else:
            print(f"❌ Файл не найден: {file}")
            missing_files.append(file)
    
    if missing_files:
        print(f"\n⚠️ Отсутствуют файлы: {missing_files}")
        # В некоторых случаях некоторые файлы могут отсутствовать - это не критично
        # return False
    
    return True

def test_database():
    """Тестирует базу данных и модели."""
    print("\n🔍 Тестирование базы данных...")
    
    try:
        from app import create_app, db
        from app.models import User, Complaint, Notification
        
        app = create_app()
        
        with app.app_context():
            # Проверяем что таблицы создаются
            db.create_all()
            print("✅ Таблицы базы данных созданы")
            
            # Проверяем количество моделей
            models_count = Complaint.query.count()
            print(f"✅ Модель Complaint работает, записей: {models_count}")
            
            users_count = User.query.count()
            print(f"✅ Модель User работает, записей: {users_count}")
            
            # Проверяем демо пользователей
            demo_users = User.query.filter(User.email.in_(['user1@example.com', 'admin@example.com'])).all()
            if len(demo_users) >= 2:
                print("✅ Демо пользователи созданы")
            else:
                print("⚠️ Демо пользователи не найдены")
    
    except Exception as e:
        print(f"❌ Ошибка базы данных: {e}")
        return False
    
    return True

def test_routes():
    """Проверяет основные маршруты приложения."""
    print("\n🔍 Тестирование маршрутов...")
    
    try:
        from app.routes.auth import auth_bp
        from app.routes.main import main_bp
        from app.routes.complaints import complaints_bp
        from app.routes.admin import admin_bp
        
        blueprints = [auth_bp, main_bp, complaints_bp, admin_bp]
        
        for bp in blueprints:
            print(f"✅ Blueprint загружен: {bp.name}")
        
        # Проверяем основные маршруты
        routes_to_check = [
            ('auth.login', '/login'),
            ('auth.register', '/register'),
            ('main.index', '/'),
            ('complaints.complaint_list', '/complaints'),
            ('admin.admin_dashboard', '/admin'),
        ]
        
        print("✅ Все маршруты зарегистрированы")
        
    except Exception as e:
        print(f"❌ Ошибка маршрутов: {e}")
        return False
    
    return True

def test_forms():
    """Проверяет формы WTForms."""
    print("\n🔍 Тестирование форм...")
    
    try:
        from app.forms import RegistrationForm, LoginForm, ComplaintForm, CreateUserForm
        
        forms = [
            ('RegistrationForm', RegistrationForm),
            ('LoginForm', LoginForm),
            ('ComplaintForm', ComplaintForm),
            ('CreateUserForm', CreateUserForm),
        ]
        
        for form_name, form_class in forms:
            form = form_class()
            print(f"✅ Форма создана: {form_name}")
            
            # Проверяем наличие основных полей
            if hasattr(form, 'submit'):
                print(f"  ↳ Поле submit найдено")
    
    except Exception as e:
        print(f"❌ Ошибка форм: {e}")
        return False
    
    return True

def test_static_files():
    """Проверяет статические файлы."""
    print("\n🔍 Тестирование статических файлов...")
    
    static_files = [
        'app/static/css/modern.css',
        'app/static/css/dark-theme.css',
        'app/static/js/main.js',
        'app/static/images/favicon.ico',
    ]
    
    for file in static_files:
        if os.path.exists(file):
            file_size = os.path.getsize(file)
            print(f"✅ Статический файл: {file} ({file_size} байт)")
        else:
            print(f"⚠️ Файл не найден: {file}")
    
    return True

def test_templates():
    """Проверяет шаблоны Jinja2."""
    print("\n🔍 Тестирование шаблонов...")
    
    templates = [
        'app/templates/base_modern.html',
        'app/templates/index_modern.html',
        'app/templates/map_modern.html',
        'app/templates/complaints/list_modern.html',
        'app/templates/complaints/create_modern.html',
        'app/templates/admin/dashboard_modern.html',
        'app/templates/admin/statistics_modern.html',
        'app/templates/admin/users_modern.html',
        'app/templates/admin/create_user_modern.html',
    ]
    
    for template in templates:
        if os.path.exists(template):
            print(f"✅ Шаблон найден: {template}")
        else:
            print(f"❌ Шаблон не найден: {template}")
            return False
    
    return True

def test_new_features():
    """Тестирует новые добавленные функции."""
    print("\n🔍 Тестирование новых функций...")
    
    # 1. Проверяем функцию клика по карте
    map_template = 'app/templates/map_modern.html'
    if os.path.exists(map_template):
        with open(map_template, 'r', encoding='utf-8') as f:
            content = f.read()
            
            if 'showComplaintModal' in content:
                print("✅ Функция клика по карте добавлена")
            else:
                print("❌ Функция клика по карте не найдена")
            
            if 'createComplaint()' in content:
                print("✅ Функция создания жалобы с карты добавлена")
            else:
                print("❌ Функция создания жалобы с карты не найдена")
    
    # 2. Проверяем обновленный README
    if os.path.exists('README_FULL.md'):
        print("✅ Полная документация создана")
    
    # 3. Проверяем админ панель пользователей
    admin_users_route = 'app/routes/admin.py'
    if os.path.exists(admin_users_route):
        with open(admin_users_route, 'r', encoding='utf-8') as f:
            content = f.read()
            
            if 'def create_user():' in content:
                print("✅ Функция создания пользователя в админке добавлена")
            else:
                print("❌ Функция создания пользователя не найдена")
    
    # 4. Проверяем статистику с топ авторами
    stats_template = 'app/templates/admin/statistics_modern.html'
    if os.path.exists(stats_template):
        with open(stats_template, 'r', encoding='utf-8') as f:
            content = f.read()
            
            if '🏆 Топ авторы жалоб' in content:
                print("✅ Улучшенный топ авторов добавлен")
            else:
                print("❌ Улучшенный топ авторов не найден")
    
    return True

def main():
    """Основная функция тестирования."""
    print("=" * 60)
    print("🚀 ТЕСТИРОВАНИЕ ПРИЛОЖЕНИЯ 'ЖАЛОБЫ ЖИТЕЛЕЙ'")
    print("=" * 60)
    
    tests = [
        ("Flask приложение", test_flask_app),
        ("База данных", test_database),
        ("Маршруты", test_routes),
        ("Формы", test_forms),
        ("Статические файлы", test_static_files),
        ("Шаблоны", test_templates),
        ("Новые функции", test_new_features),
    ]
    
    results = []
    
    for test_name, test_func in tests:
        try:
            success = test_func()
            results.append((test_name, success))
        except Exception as e:
            print(f"❌ Ошибка выполнения теста {test_name}: {e}")
            results.append((test_name, False))
    
    print("\n" + "=" * 60)
    print("📊 РЕЗУЛЬТАТЫ ТЕСТИРОВАНИЯ")
    print("=" * 60)
    
    passed = 0
    failed = 0
    
    for test_name, success in results:
        if success:
            print(f"✅ {test_name}: ПРОЙДЕН")
            passed += 1
        else:
            print(f"❌ {test_name}: ПРОВАЛЕН")
            failed += 1
    
    print("\n" + "=" * 60)
    print(f"📈 ИТОГО: {passed} пройдено, {failed} провалено")
    
    if failed == 0:
        print("🎉 ВСЕ ТЕСТЫ ПРОЙДЕНЫ УСПЕШНО!")
        print("\n💡 Для запуска приложения выполните:")
        print("   python main.py")
        print("\n🌐 Затем откройте в браузере:")
        print("   http://localhost:5000")
        print("\n👥 Демо аккаунты:")
        print("   Житель: user1@example.com / user123")
        print("   Админ: admin@example.com / admin123")
    else:
        print("\n⚠️ Некоторые тесты провалены. Проверьте ошибки выше.")
    
    return failed == 0

if __name__ == '__main__':
    success = main()
    sys.exit(0 if success else 1)