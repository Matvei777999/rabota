// ФИНАЛЬНАЯ ПРОСТАЯ РАБОЧАЯ КАРТА
let map = null;
let userMarker = null;

// Основная функция инициализации
function initMapFinal() {
    console.log('Инициализация карты...');
    
    try {
        // 1. Проверяем элемент карты
        const mapElement = document.getElementById('map');
        if (!mapElement) {
            console.error('Ошибка: элемент #map не найден');
            showMapError('Элемент карты не найден');
            return;
        }
        
        // 2. Инициализируем карту
        map = L.map('map').setView([55.7558, 37.6173], 12);
        
        // 3. Добавляем тайлы (основной + запасной)
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap',
            maxZoom: 19
        }).addTo(map);
        
        // 4. Простой зум-контрол
        L.control.zoom({ position: 'topright' }).addTo(map);
        
        // 5. Загружаем жалобы
        loadComplaintsFinal();
        
        // 6. Определяем местоположение пользователя
        findUserLocation();
        
        // 7. Добавляем кнопку "Моё местоположение"
        addLocationButtonFinal();
        
        console.log('Карта успешно инициализирована');
        mapElement.classList.remove('loading');
        
    } catch (error) {
        console.error('Критическая ошибка инициализации карты:', error);
        showMapError('Не удалось загрузить карту');
    }
}

// Загрузка жалоб
async function loadComplaintsFinal() {
    try {
        console.log('Загрузка жалоб...');
        const response = await fetch('/api/complaints/markers');
        
        if (!response.ok) {
            throw new Error(`HTTP ошибка: ${response.status}`);
        }
        
        const complaints = await response.json();
        console.log(`Загружено ${complaints.length} жалоб`);
        
        // Отображаем жалобы
        displayComplaintsFinal(complaints);
        
        // Обновляем статистику
        updateStatsFinal(complaints);
        
    } catch (error) {
        console.error('Ошибка загрузки жалоб:', error);
        showToast('Не удалось загрузить жалобы', 'warning');
    }
}

// Отображение жалоб на карте
function displayComplaintsFinal(complaints) {
    // Очищаем старые маркеры (если есть)
    if (window.complaintMarkers) {
        window.complaintMarkers.forEach(marker => map.removeLayer(marker));
    }
    
    window.complaintMarkers = [];
    
    complaints.forEach(complaint => {
        if (!complaint.latitude || !complaint.longitude) return;
        
        // Цвет в зависимости от статуса
        let color = '#6c757d'; // серый по умолчанию
        if (complaint.status === 'принято') color = '#dc3545';
        if (complaint.status === 'в работе') color = '#ffc107';
        if (complaint.status === 'решено') color = '#28a745';
        
        // Создаем маркер
        const marker = L.marker([complaint.latitude, complaint.longitude], {
            icon: L.divIcon({
                className: 'complaint-marker',
                html: `<div style="
                    background: ${color};
                    width: 12px;
                    height: 12px;
                    border-radius: 50%;
                    border: 2px solid white;
                    box-shadow: 0 0 5px rgba(0,0,0,0.3);
                "></div>`,
                iconSize: [16, 16],
                iconAnchor: [8, 8]
            })
        }).addTo(map);
        
        // Попап с информацией
        const popupContent = `
            <div style="min-width: 200px; max-width: 250px;">
                <strong>${complaint.title}</strong>
                <div class="mt-2">
                    <span class="badge" style="background: ${color}; color: white;">${complaint.status}</span>
                    <span class="badge bg-secondary">${complaint.category}</span>
                </div>
                <p class="small mt-2 mb-2">${complaint.description ? complaint.description.substring(0, 80) + '...' : ''}</p>
                <a href="/complaints/${complaint.id}" class="btn btn-sm btn-primary w-100">Подробнее</a>
            </div>
        `;
        
        marker.bindPopup(popupContent);
        window.complaintMarkers.push(marker);
    });
}

// Определение местоположения пользователя
function findUserLocation() {
    if (!navigator.geolocation) {
        console.warn('Геолокация не поддерживается');
        return;
    }
    
    navigator.geolocation.getCurrentPosition(
        function(position) {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            
            // Сохраняем координаты
            window.userLocation = { lat, lng };
            
            // Центрируем карту
            map.setView([lat, lng], 15);
            
            // Добавляем маркер пользователя
            if (userMarker) {
                map.removeLayer(userMarker);
            }
            
            userMarker = L.marker([lat, lng], {
                icon: L.divIcon({
                    className: 'user-marker',
                    html: `<div style="
                        background: #4f46e5;
                        width: 16px;
                        height: 16px;
                        border-radius: 50%;
                        border: 3px solid white;
                        box-shadow: 0 0 10px rgba(79,70,229,0.5);
                    "></div>`,
                    iconSize: [22, 22],
                    iconAnchor: [11, 11]
                })
            }).addTo(map);
            
            userMarker.bindPopup('<strong>📍 Вы здесь</strong>').openPopup();
            
            console.log('Местоположение определено:', lat, lng);
            showToast('Ваше местоположение определено!', 'success');
            
        },
        function(error) {
            console.warn('Ошибка геолокации:', error.message);
            showToast('Не удалось определить местоположение', 'warning');
        },
        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 60000
        }
    );
}

// Кнопка "Моё местоположение"
function addLocationButtonFinal() {
    const control = L.control({ position: 'topright' });
    
    control.onAdd = function() {
        const div = L.DomUtil.create('div', 'location-control');
        div.innerHTML = `
            <button onclick="centerOnUser()" class="btn btn-primary btn-sm shadow-sm" 
                    style="background: #4f46e5; color: white; border: none; border-radius: 6px; padding: 6px 10px; font-size: 14px;">
                <span style="font-size: 16px;">📍</span> Моё место
            </button>
        `;
        return div;
    };
    
    control.addTo(map);
}

// Центрирование на пользователе
function centerOnUser() {
    if (window.userLocation && map) {
        map.setView([window.userLocation.lat, window.userLocation.lng], 15);
        if (userMarker) {
            userMarker.openPopup();
        }
        showToast('Карта центрирована на вас', 'info');
    } else {
        findUserLocation();
    }
}

// Обновление статистики
function updateStatsFinal(complaints) {
    const total = complaints.length;
    const pending = complaints.filter(c => c.status === 'принято').length;
    const inProgress = complaints.filter(c => c.status === 'в работе').length;
    const resolved = complaints.filter(c => c.status === 'решено').length;
    
    // Обновляем элементы
    const setText = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.textContent = value;
    };
    
    setText('totalCount', total);
    setText('pendingCount', pending);
    setText('inProgressCount', inProgress);
    setText('resolvedCount', resolved);
    
    // Прогресс бар
    const percent = total > 0 ? Math.round((resolved / total) * 100) : 0;
    const progressBar = document.getElementById('resolvedProgress');
    if (progressBar) {
        progressBar.style.width = percent + '%';
        progressBar.textContent = percent + '% решено';
    }
}

// Показать все маркеры
function showAllMarkers() {
    if (window.complaintMarkers && window.complaintMarkers.length > 0) {
        const group = L.featureGroup(window.complaintMarkers);
        map.fitBounds(group.getBounds().pad(0.1));
        showToast('Показаны все жалобы', 'info');
    }
}

// Сброс фильтров
function resetFilters() {
    // Сбрасываем UI фильтров
    document.querySelectorAll('.filter-status').forEach(btn => {
        btn.classList.remove('active');
    });
    
    document.getElementById('categoryFilter').value = '';
    document.getElementById('searchInput').value = '';
    
    // Перезагружаем жалобы
    loadComplaintsFinal();
    showToast('Фильтры сброшены', 'info');
}

// Вспомогательные функции
function showMapError(message) {
    const mapElement = document.getElementById('map');
    if (mapElement) {
        mapElement.classList.add('error');
        mapElement.innerHTML = `<div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); text-align: center; color: #dc3545;">
            <h4>❌ ${message}</h4>
            <button onclick="initMapFinal()" class="btn btn-primary mt-3">Повторить попытку</button>
        </div>`;
    }
}

function showToast(message, type = 'info') {
    if (typeof window.showToast === 'function') {
        window.showToast(message, type);
    } else {
        console.log(`${type}: ${message}`);
        // Простой fallback
        const toast = document.createElement('div');
        toast.className = `alert alert-${type} alert-dismissible fade show position-fixed top-0 end-0 m-3`;
        toast.style.zIndex = '9999';
        toast.innerHTML = `${message} <button type="button" class="btn-close" data-bs-dismiss="alert"></button>`;
        document.body.appendChild(toast);
        
        setTimeout(() => toast.remove(), 3000);
    }
}

// Инициализация при загрузке
document.addEventListener('DOMContentLoaded', function() {
    // Добавляем класс загрузки
    const mapElement = document.getElementById('map');
    if (mapElement) {
        mapElement.classList.add('loading');
    }
    
    // Запускаем инициализацию с небольшой задержкой
    setTimeout(initMapFinal, 100);
});

// Глобальные функции
window.initMapFinal = initMapFinal;
window.centerOnUser = centerOnUser;
window.showAllMarkers = showAllMarkers;
window.resetFilters = resetFilters;