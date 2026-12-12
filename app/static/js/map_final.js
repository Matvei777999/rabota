/**
 * ФИНАЛЬНАЯ ВЕРСИЯ КАРТЫ ЖАЛОБ
 * Использует OpenStreetMap (бесплатно, без API ключа)
 */

// Глобальные переменные
let map = null;
let markers = [];
let userMarker = null;
let allComplaints = [];
let userLocation = null;

// Фильтры
let activeStatuses = ['принято', 'в работе', 'решено'];
let activeCategory = '';

/**
 * Инициализация карты
 */
function initMapFinal() {
    console.log('🗺 Инициализация карты...');
    
    try {
        // Проверяем элемент карты
        const mapElement = document.getElementById('map');
        if (!mapElement) {
            console.error('❌ Элемент #map не найден');
            return;
        }
        
        // Создаём карту с центром в Москве
        map = L.map('map', {
            center: [55.7558, 37.6173],
            zoom: 11,
            zoomControl: false
        });
        
        // Добавляем OpenStreetMap тайлы (бесплатные, без ключа)
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© <a href="https://openstreetmap.org">OpenStreetMap</a>',
            maxZoom: 19
        }).addTo(map);
        
        // Добавляем контрол зума справа сверху
        L.control.zoom({ position: 'topright' }).addTo(map);
        
        // Загружаем жалобы
        loadComplaintsFinal();
        
        // Определяем местоположение пользователя
        setTimeout(locateUserSilent, 1000);
        
        console.log('✅ Карта инициализирована');
        
    } catch (error) {
        console.error('❌ Ошибка инициализации карты:', error);
        showMapError('Не удалось загрузить карту');
    }
}

/**
 * Загрузка жалоб с сервера
 */
async function loadComplaintsFinal() {
    try {
        console.log('📡 Загрузка жалоб...');
        
        const response = await fetch('/api/complaints/markers');
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        
        allComplaints = await response.json();
        console.log(`✅ Загружено ${allComplaints.length} жалоб`);
        
        // Обновляем отображение
        displayComplaintsFinal();
        updateStatsFinal();
        
    } catch (error) {
        console.error('❌ Ошибка загрузки жалоб:', error);
        showToast('Не удалось загрузить жалобы', 'warning');
    }
}

/**
 * Отображение жалоб на карте
 */
function displayComplaintsFinal() {
    // Удаляем старые маркеры
    clearMarkers();
    
    // Фильтруем
    const filtered = allComplaints.filter(c => {
        if (!c.latitude || !c.longitude) return false;
        if (!activeStatuses.includes(c.status)) return false;
        if (activeCategory && c.category !== activeCategory) return false;
        return true;
    });
    
    // Создаём маркеры
    filtered.forEach(complaint => {
        const marker = createComplaintMarker(complaint);
        if (marker) {
            markers.push(marker);
        }
    });
    
    console.log(`📍 Отображено ${markers.length} маркеров`);
}

/**
 * Создание маркера жалобы
 */
function createComplaintMarker(complaint) {
    // Цвет по статусу
    const colors = {
        'принято': '#ef4444',
        'в работе': '#f59e0b',
        'решено': '#10b981'
    };
    const color = colors[complaint.status] || '#6366f1';
    
    // Создаём иконку
    const icon = L.divIcon({
        className: 'complaint-marker',
        html: `<div style="
            width: 20px;
            height: 20px;
            background: ${color};
            border: 2px solid white;
            border-radius: 50%;
            box-shadow: 0 2px 6px rgba(0,0,0,0.3);
        "></div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10]
    });
    
    // Создаём маркер
    const marker = L.marker([complaint.latitude, complaint.longitude], { icon })
        .addTo(map);
    
    // Создаём попап
    const popupContent = `
        <div style="min-width: 200px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
            <div style="font-weight: 600; font-size: 14px; margin-bottom: 8px; color: #1a1a1a;">
                ${escapeHtml(complaint.title)}
            </div>
            <div style="display: flex; gap: 6px; margin-bottom: 8px;">
                <span style="padding: 2px 8px; background: ${color}20; color: ${color}; border-radius: 12px; font-size: 11px; font-weight: 500;">
                    ${complaint.status}
                </span>
                <span style="padding: 2px 8px; background: #e5e7eb; color: #374151; border-radius: 12px; font-size: 11px;">
                    ${complaint.category}
                </span>
            </div>
            <div style="font-size: 12px; color: #6b7280; margin-bottom: 10px; line-height: 1.4;">
                ${escapeHtml(complaint.description || '').substring(0, 80)}...
            </div>
            <a href="/complaints/${complaint.id}" style="
                display: block;
                text-align: center;
                padding: 8px;
                background: #4f46e5;
                color: white;
                text-decoration: none;
                border-radius: 6px;
                font-size: 13px;
                font-weight: 500;
            ">Подробнее →</a>
        </div>
    `;
    
    marker.bindPopup(popupContent);
    
    return marker;
}

/**
 * Очистка маркеров
 */
function clearMarkers() {
    markers.forEach(m => map.removeLayer(m));
    markers = [];
}

/**
 * Обновление статистики
 */
function updateStatsFinal() {
    const total = allComplaints.length;
    const pending = allComplaints.filter(c => c.status === 'принято').length;
    const inProgress = allComplaints.filter(c => c.status === 'в работе').length;
    const resolved = allComplaints.filter(c => c.status === 'решено').length;
    
    // Обновляем элементы
    updateElement('totalCount', total);
    updateElement('pendingCount', pending);
    updateElement('inProgressCount', inProgress);
    updateElement('progressCount', inProgress);
    updateElement('resolvedCount', resolved);
    
    // Прогресс бар
    const percent = total > 0 ? Math.round((resolved / total) * 100) : 0;
    const progressBar = document.getElementById('resolvedProgress');
    if (progressBar) {
        progressBar.style.width = percent + '%';
        progressBar.textContent = percent + '% решено';
    }
}

function updateElement(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
}

/**
 * Определение местоположения пользователя
 */
function locateUserSilent() {
    if (!navigator.geolocation) {
        console.warn('⚠️ Геолокация не поддерживается');
        return;
    }
    
    navigator.geolocation.getCurrentPosition(
        position => {
            userLocation = {
                lat: position.coords.latitude,
                lng: position.coords.longitude
            };
            
            console.log('📍 Местоположение определено:', userLocation);
            
            // Центрируем карту
            map.setView([userLocation.lat, userLocation.lng], 13);
            
            // Добавляем маркер
            if (userMarker) map.removeLayer(userMarker);
            
            const userIcon = L.divIcon({
                className: 'user-marker',
                html: `<div style="
                    width: 16px;
                    height: 16px;
                    background: #4f46e5;
                    border: 3px solid white;
                    border-radius: 50%;
                    box-shadow: 0 0 10px rgba(79, 70, 229, 0.5);
                "></div>`,
                iconSize: [16, 16],
                iconAnchor: [8, 8]
            });
            
            userMarker = L.marker([userLocation.lat, userLocation.lng], { icon: userIcon })
                .addTo(map)
                .bindPopup('<strong>📍 Вы здесь</strong>');
        },
        error => {
            console.warn('⚠️ Ошибка геолокации:', error.message);
        },
        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 60000
        }
    );
}

/**
 * Центрирование на пользователе
 */
function centerOnUser() {
    if (userLocation && map) {
        map.setView([userLocation.lat, userLocation.lng], 15);
        if (userMarker) userMarker.openPopup();
        showToast('Карта центрирована на вас', 'info');
    } else {
        locateUserSilent();
    }
}

/**
 * Показать все маркеры
 */
function showAllMarkers() {
    if (markers.length === 0) {
        showToast('Нет жалоб для отображения', 'info');
        return;
    }
    
    const group = L.featureGroup(markers);
    map.fitBounds(group.getBounds().pad(0.1));
    showToast('Показаны все жалобы', 'info');
}

/**
 * Сброс фильтров
 */
function resetAllFilters() {
    activeStatuses = ['принято', 'в работе', 'решено'];
    activeCategory = '';
    
    // Сбрасываем UI
    document.querySelectorAll('.filter-status, .status-btn').forEach(btn => {
        btn.classList.add('active');
    });
    
    const categoryFilter = document.getElementById('categoryFilter');
    if (categoryFilter) categoryFilter.value = '';
    
    displayComplaintsFinal();
    showToast('Фильтры сброшены', 'info');
}

/**
 * Показать ошибку карты
 */
function showMapError(message) {
    const mapElement = document.getElementById('map');
    if (mapElement) {
        mapElement.innerHTML = `
            <div style="
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                text-align: center;
                color: #ef4444;
            ">
                <h4>❌ ${escapeHtml(message)}</h4>
                <button onclick="initMapFinal()" class="btn btn-primary" style="margin-top: 10px;">
                    Повторить
                </button>
            </div>
        `;
    }
}

/**
 * Показать уведомление
 */
function showToast(message, type = 'info') {
    // Удаляем старые тосты
    document.querySelectorAll('.map-toast').forEach(t => t.remove());
    
    const colors = {
        'info': '#4f46e5',
        'success': '#10b981',
        'warning': '#f59e0b',
        'error': '#ef4444'
    };
    
    const toast = document.createElement('div');
    toast.className = 'map-toast';
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 12px 20px;
        background: ${colors[type] || colors.info};
        color: white;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 500;
        z-index: 10000;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        animation: mapToastIn 0.3s ease;
    `;
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'mapToastOut 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

/**
 * Экранирование HTML
 */
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Добавляем стили для анимаций
const mapStyle = document.createElement('style');
mapStyle.textContent = `
    @keyframes mapToastIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes mapToastOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(mapStyle);

// Инициализация при загрузке
document.addEventListener('DOMContentLoaded', initMapFinal);

// Экспорт глобальных функций
window.initMapFinal = initMapFinal;
window.centerOnUser = centerOnUser;
window.showAllMarkers = showAllMarkers;
window.resetAllFilters = resetAllFilters;
window.locateUser = centerOnUser;
