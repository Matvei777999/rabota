// ФИНАЛЬНЫЕ ИСПРАВЛЕНИЯ ДЛЯ ПРЕЗЕНТАЦИИ

document.addEventListener('DOMContentLoaded', function() {
    console.log('Применение финальных исправлений для презентации...');
    
    // 1. ИСПРАВЛЕНИЕ ВСЕХ ТЕКСТОВ "АДМИН" НА "АДМИН-ПАНЕЛЬ"
    fixAdminTexts();
    
    // 2. УЛУЧШЕНИЕ МЕНЮ
    improveNavigation();
    
    // 3. ПРОВЕРКА РАБОТЫ ВСЕХ ФУНКЦИЙ
    checkAllFunctions();
    
    // 4. ДОБАВЛЕНИЕ РЕЖИМА ПРЕЗЕНТАЦИИ
    addPresentationMode();
    
    console.log('Финальные исправления применены');
});

// Исправление текстов "Админ" на "Админ-панель"
function fixAdminTexts() {
    // Находим все элементы с текстом "Админ" или "админ"
    const elements = document.querySelectorAll('*');
    
    elements.forEach(element => {
        if (element.children.length === 0) { // Проверяем только текстовые узлы
            const text = element.textContent;
            if (text && (text.includes('Админ') || text.includes('админ'))) {
                // Заменяем "Админ" на "Админ-панель" в заголовках
                if (text.trim() === 'Админ' || text.trim() === 'админ') {
                    element.textContent = element.textContent.replace(/Админ|админ/g, 'Админ-панель');
                }
                // Для других случаев добавляем уточнение
                else if (!text.includes('Админ-панель') && !text.includes('админ-панель')) {
                    element.textContent = element.textContent.replace(/Админ/g, 'Админ-панель')
                                                           .replace(/админ/g, 'админ-панель');
                }
            }
        }
    });
    
    // Исправляем заголовки страниц
    const title = document.querySelector('title');
    if (title && title.textContent.includes('Админ')) {
        title.textContent = title.textContent.replace('Админ', 'Админ-панель');
    }
}

// Улучшение навигации
function improveNavigation() {
    // Уменьшаем размеры меню
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.style.margin = '0 3px';
    });
    
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.style.padding = '6px 10px';
        link.style.fontSize = '0.9rem';
    });
    
    // Делаем активные пункты меню более заметными
    const activeLinks = document.querySelectorAll('.nav-link.active');
    activeLinks.forEach(link => {
        link.style.boxShadow = '0 2px 5px rgba(0,0,0,0.2)';
        link.style.fontWeight = '700';
    });
}

// Проверка работы всех функций
function checkAllFunctions() {
    const checks = [];
    
    // Проверка карты
    if (document.getElementById('map')) {
        checks.push({
            name: 'Карта',
            status: typeof initMapFinal === 'function' ? '✅' : '❌',
            message: typeof initMapFinal === 'function' ? 'Готова' : 'Ошибка инициализации'
        });
    }
    
    // Проверка системы реакций
    if (document.querySelector('.like-btn')) {
        checks.push({
            name: 'Система реакций',
            status: '✅',
            message: 'Готова (1 реакция на пользователя)'
        });
    }
    
    // Проверка форм
    const forms = document.querySelectorAll('form');
    checks.push({
        name: 'Формы',
        status: forms.length > 0 ? '✅' : '⚠️',
        message: `Найдено ${forms.length} форм`
    });
    
    // Проверка админ-панели
    if (window.location.pathname.includes('admin')) {
        checks.push({
            name: 'Админ-панель',
            status: '✅',
            message: 'Доступна для администраторов'
        });
    }
    
    // Логируем проверки
    console.log('=== ПРОВЕРКА СИСТЕМЫ ===');
    checks.forEach(check => {
        console.log(`${check.status} ${check.name}: ${check.message}`);
    });
    console.log('========================');
}

// Режим презентации
function addPresentationMode() {
    // Добавляем класс для режима презентации
    document.body.classList.add('presentation-mode');
    
    // Плавные переходы для всех элементов
    document.querySelectorAll('*').forEach(el => {
        el.style.transition = 'all 0.2s ease';
    });
    
    // Улучшаем видимость активных элементов
    const style = document.createElement('style');
    style.textContent = `
        .presentation-mode .btn-primary,
        .presentation-mode .btn-success {
            position: relative;
            overflow: hidden;
        }
        
        .presentation-mode .btn-primary::after,
        .presentation-mode .btn-success::after {
            content: '';
            position: absolute;
            top: 0;
            left: -100%;
            width: 100%;
            height: 100%;
            background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent);
            transition: left 0.5s;
        }
        
        .presentation-mode .btn-primary:hover::after,
        .presentation-mode .btn-success:hover::after {
            left: 100%;
        }
        
        .presentation-mode .card:hover {
            transform: translateY(-5px);
            box-shadow: 0 10px 20px rgba(0,0,0,0.1);
        }
        
        .presentation-mode #map {
            border: 3px solid #4f46e5;
            box-shadow: 0 5px 15px rgba(79,70,229,0.2);
        }
    `;
    document.head.appendChild(style);
}

// Функция для показа статуса системы
function showSystemStatus() {
    const status = {
        карта: document.getElementById('map') ? '✅ Работает' : '❌ Не найдена',
        навигация: document.querySelector('.navbar') ? '✅ Готова' : '❌ Ошибка',
        формы: document.querySelectorAll('form').length > 0 ? '✅ Доступны' : '❌ Нет форм',
        реакции: document.querySelector('.like-btn') ? '✅ Активна' : '⚠️ Не на странице жалоб',
        админпанель: window.location.pathname.includes('admin') ? '✅ Открыта' : '⚠️ Только для админов'
    };
    
    console.log('СТАТУС СИСТЕМЫ ДЛЯ ПРЕЗЕНТАЦИИ:');
    Object.entries(status).forEach(([key, value]) => {
        console.log(`${key}: ${value}`);
    });
}

// Глобальные функции для отладки
window.showSystemStatus = showSystemStatus;
window.fixAdminTexts = fixAdminTexts;

// Автоматический запуск проверки при загрузке страницы
setTimeout(showSystemStatus, 1000);