/**
 * Тестирование карты в форме создания жалобы
 * Этот файл поможет отладить проблемы с загрузкой карты
 */

console.log('✅ Тестовый файл для карты загружен');

// Функция для тестирования карты
function testMapLoading() {
    console.log('🔄 Начинаем тестирование загрузки карты...');
    
    // Проверяем наличие элементов
    const mapContainer = document.getElementById('location-map');
    if (!mapContainer) {
        console.error('❌ Контейнер карты не найден (id="location-map")');
        return false;
    }
    console.log('✅ Контейнер карты найден');
    
    // Проверяем размеры контейнера
    const styles = window.getComputedStyle(mapContainer);
    const width = parseInt(styles.width);
    const height = parseInt(styles.height);
    
    if (width <= 0 || height <= 0) {
        console.warn('⚠️ Контейнер карты имеет нулевые размеры:', { width, height });
    } else {
        console.log('✅ Контейнер карты имеет размеры:', { width, height });
    }
    
    // Проверяем наличие Leaflet в глобальной области
    if (typeof L === 'undefined') {
        console.error('❌ Leaflet не загружен (L не определен)');
        return false;
    }
    console.log('✅ Leaflet загружен');
    
    return true;
}

// Функция для ручной инициализации карты
function initializeTestMap() {
    if (typeof L === 'undefined') {
        console.error('Leaflet не доступен');
        return;
    }
    
    const container = document.getElementById('location-map');
    if (!container) {
        console.error('Контейнер карты не найден');
        return;
    }
    
    // Проверяем, не инициализирована ли карта уже
    if (container._leaflet_id) {
        console.log('Карта уже инициализирована');
        return;
    }
    
    try {
        // Создаем простую карту для тестирования
        const testMap = L.map('location-map', {
            center: [55.7558, 37.6173],
            zoom: 12,
            zoomControl: true
        });
        
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; OpenStreetMap'
        }).addTo(testMap);
        
        // Добавляем тестовый маркер
        const testMarker = L.marker([55.7558, 37.6173]).addTo(testMap);
        testMarker.bindPopup('Тестовая точка<br>Москва').openPopup();
        
        console.log('✅ Тестовая карта успешно создана');
        return testMap;
    } catch (error) {
        console.error('❌ Ошибка создания карты:', error);
        return null;
    }
}

// Экспортируем функции для использования в консоли
window.testMapLoading = testMapLoading;
window.initializeTestMap = initializeTestMap;

// Автоматическое тестирование при загрузке
document.addEventListener('DOMContentLoaded', function() {
    console.log('🏁 DOM загружен, начинаем тестирование карты');
    
    // Ждем немного, чтобы все скрипты загрузились
    setTimeout(function() {
        const mapTestResult = testMapLoading();
        
        if (mapTestResult) {
            console.log('🎉 Все тесты пройдены успешно');
            
            // Если карта еще не инициализирована, показываем сообщение
            const mapContainer = document.getElementById('location-map');
            if (mapContainer && !mapContainer._leaflet_id) {
                console.log('ℹ️ Карта еще не инициализирована, но все компоненты готовы');
                
                // Создаем информационное сообщение
                const infoDiv = document.createElement('div');
                infoDiv.style.cssText = `
                    background: linear-gradient(135deg, #4CAF50, #45a049);
                    color: white;
                    padding: 15px;
                    border-radius: 10px;
                    margin: 10px 0;
                    font-family: 'Inter', sans-serif;
                    text-align: center;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                `;
                infoDiv.innerHTML = `
                    <h4 style="margin: 0 0 8px 0; font-size: 16px;">✅ Карта готова к использованию</h4>
                    <p style="margin: 0; font-size: 14px; opacity: 0.9;">
                        Нажмите на карту, чтобы установить маркер, или используйте кнопку "Определить моё местоположение"
                    </p>
                `;
                
                // Вставляем перед контейнером карты
                mapContainer.parentNode.insertBefore(infoDiv, mapContainer);
            }
        } else {
            console.error('⚠️ Тесты карты провалились');
            
            // Создаем сообщение об ошибке
            const errorDiv = document.createElement('div');
            errorDiv.style.cssText = `
                background: linear-gradient(135deg, #f44336, #d32f2f);
                color: white;
                padding: 15px;
                border-radius: 10px;
                margin: 10px 0;
                font-family: 'Inter', sans-serif;
            `;
            errorDiv.innerHTML = `
                <h4 style="margin: 0 0 8px 0; font-size: 16px;">⚠️ Карта не загружена</h4>
                <p style="margin: 0 0 10px 0; font-size: 14px; opacity: 0.9;">
                    Возможные причины:
                </p>
                <ul style="margin: 0; padding-left: 20px; font-size: 13px;">
                    <li>Отсутствует интернет-соединение</li>
                    <li>Блокировка ресурсов OpenStreetMap</li>
                    <li>Проблемы с загрузкой библиотеки Leaflet</li>
                </ul>
                <button onclick="location.reload()" style="
                    background: white;
                    color: #f44336;
                    border: none;
                    padding: 8px 16px;
                    border-radius: 6px;
                    margin-top: 10px;
                    font-weight: bold;
                    cursor: pointer;
                    font-size: 14px;
                ">
                    🔄 Перезагрузить страницу
                </button>
            `;
            
            // Вставляем перед контейнером карты
            const mapContainer = document.getElementById('location-map');
            if (mapContainer) {
                mapContainer.parentNode.insertBefore(errorDiv, mapContainer);
            }
        }
    }, 1000); // Задержка 1 секунда
});

console.log('📚 Информация о карте:');
console.log('   - Используется Leaflet v1.9.4');
console.log('   - Используются тайлы OpenStreetMap');
console.log('   - Маркеры перетаскиваемые');
console.log('   - Поддержка геолокации браузера');