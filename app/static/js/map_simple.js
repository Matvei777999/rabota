/**
 * Простая и надежная система карты с автоматическим определением местоположения
 */

// Глобальные переменные для карты
let map = null;
let userMarker = null;
let markers = [];

// Инициализация карты при загрузке страницы
document.addEventListener('DOMContentLoaded', function() {
    initMap();
});

function initMap() {
    try {
        // Проверяем, существует ли элемент карты
        const mapElement = document.getElementById('map');
        if (!mapElement) {
            console.error('Элемент карты не найден');
            return;
        }
        
        // Инициализируем карту с видом на Москву
        map = L.map('map').setView([55.7558, 37.6173], 13);
        
        // Добавляем тайлы OpenStreetMap
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
            maxZoom: 19
        }).addTo(map);
        
        // Добавляем контролы для удобства
        L.control.zoom({ position: 'topright' }).addTo(map);
        
        // Кнопка для определения местоположения
        addLocationButton();
        
        // Загружаем жалобы с сервера
        loadComplaints();
        
        // Автоматически определяем местоположение пользователя
        autoLocateUser();
        
        console.log('Карта успешно инициализирована');
    } catch (error) {
        console.error('Ошибка инициализации карты:', error);
        showError('Не удалось загрузить карту. Пожалуйста, обновите страницу.');
    }
}

function addLocationButton() {
    const locationControl = L.control({ position: 'topright' });
    
    locationControl.onAdd = function() {
        const div = L.DomUtil.create('div', 'leaflet-control-location');
        div.innerHTML = `
            <button class="btn btn-primary btn-sm shadow-sm" onclick="locateUser()" 
                    style="background: linear-gradient(135deg, #4f46e5 0%, #7c73ff 100%); color: white; border: none; border-radius: 8px; padding: 8px 12px; cursor: pointer; font-weight: 600; display: flex; align-items: center; gap: 5px;">
                <span style="font-size: 16px;">📍</span>
                <span>Мое местоположение</span>
            </button>
        `;
        return div;
    };
    
    locationControl.addTo(map);
}

function autoLocateUser() {
    if (navigator.geolocation) {
        // Показываем сообщение о попытке определения местоположения
        showMessage('Определяем ваше местоположение...', 'info');
        
        navigator.geolocation.getCurrentPosition(
            function(position) {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                
                // Сохраняем координаты пользователя
                window.userLocation = { lat, lng };
                
                // Центрируем карту на пользователе
                map.setView([lat, lng], 15);
                
                // Добавляем маркер пользователя
                if (userMarker) {
                    map.removeLayer(userMarker);
                }
                
                userMarker = L.marker([lat, lng], {
                    icon: L.divIcon({
                        className: 'user-marker',
                        html: `<div style="
                            background: linear-gradient(135deg, #4f46e5 0%, #7c73ff 100%);
                            width: 20px;
                            height: 20px;
                            border-radius: 50%;
                            border: 3px solid white;
                            box-shadow: 0 0 10px rgba(0,0,0,0.3);
                        "></div>`,
                        iconSize: [26, 26],
                        iconAnchor: [13, 13]
                    })
                }).addTo(map);
                
                userMarker.bindPopup('<strong>📍 Вы здесь</strong>').openPopup();
                
                showMessage('Ваше местоположение определено!', 'success');
                
                // Добавляем обработчик клика на карту для модального окна
                setupMapClickForModal();
            },
            function(error) {
                console.warn('Ошибка геолокации:', error.message);
                showMessage('Не удалось определить местоположение. Разрешите доступ к геолокации в настройках браузера.', 'warning');
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 60000
            }
        );
    } else {
        showMessage('Геолокация не поддерживается вашим браузером', 'warning');
    }
}

function locateUser() {
    if (window.userLocation) {
        // Если уже есть координаты пользователя, центрируем на них
        map.setView([window.userLocation.lat, window.userLocation.lng], 15);
        if (userMarker) {
            userMarker.openPopup();
        }
        showMessage('Карта центрирована на вашем местоположении', 'success');
    } else {
        // Если нет координатов, определяем заново
        autoLocateUser();
    }
}

async function loadComplaints() {
    try {
        const response = await fetch('/api/complaints/markers');
        if (!response.ok) {
            throw new Error('Ошибка загрузки данных');
        }
        
        const complaints = await response.json();
        displayComplaints(complaints);
        updateStats(complaints);
    } catch (error) {
        console.error('Ошибка загрузки жалоб:', error);
        showError('Не удалось загрузить жалобы с сервера');
    }
}

function displayComplaints(complaints) {
    // Очищаем старые маркеры
    markers.forEach(marker => map.removeLayer(marker));
    markers = [];
    
    // Создаем маркеры для каждой жалобы
    complaints.forEach(complaint => {
        if (!complaint.latitude || !complaint.longitude) return;
        
        const color = getStatusColor(complaint.status);
        const marker = L.marker([complaint.latitude, complaint.longitude], {
            icon: L.divIcon({
                className: 'complaint-marker',
                html: `<div style="
                    background-color: ${color};
                    width: 16px;
                    height: 16px;
                    border-radius: 50%;
                    border: 2px solid white;
                    box-shadow: 0 0 5px rgba(0,0,0,0.3);
                "></div>`,
                iconSize: [20, 20],
                iconAnchor: [10, 10]
            })
        }).addTo(map);
        
        // Создаем попап с информацией
        const popupContent = createPopupContent(complaint);
        marker.bindPopup(popupContent);
        
        markers.push(marker);
    });
    
    console.log(`Загружено ${complaints.length} жалоб`);
}

function getStatusColor(status) {
    switch(status) {
        case 'принято': return '#dc3545';
        case 'в работе': return '#ffc107';
        case 'решено': return '#28a745';
        default: return '#6c757d';
    }
}

function createPopupContent(complaint) {
    const categoryIcons = {
        'мусор': '🗑',
        'дороги': '🛣',
        'освещение': '💡',
        'реклама': '📢',
        'подъезды': '🚪',
        'торговля': '🏪',
        'животные': '🐾'
    };
    
    const icon = categoryIcons[complaint.category] || '📍';
    
    return `
        <div style="min-width: 200px;">
            <div class="d-flex align-items-center gap-2 mb-2">
                <span style="font-size: 1.2rem;">${icon}</span>
                <strong>${complaint.title}</strong>
            </div>
            <div class="mb-2 small">
                <span class="badge ${getStatusClass(complaint.status)}">${complaint.status}</span>
                <span class="badge bg-secondary ms-1">${complaint.category}</span>
            </div>
            <p class="small text-muted mb-2">${complaint.description ? complaint.description.substring(0, 80) + '...' : 'Нет описания'}</p>
            <a href="/complaints/${complaint.id}" target="_blank" class="btn btn-sm btn-primary w-100">Подробнее</a>
        </div>
    `;
}

function getStatusClass(status) {
    switch(status) {
        case 'принято': return 'bg-danger';
        case 'в работе': return 'bg-warning text-dark';
        case 'решено': return 'bg-success';
        default: return 'bg-secondary';
    }
}

function updateStats(complaints) {
    const total = complaints.length;
    const pending = complaints.filter(c => c.status === 'принято').length;
    const inProgress = complaints.filter(c => c.status === 'в работе').length;
    const resolved = complaints.filter(c => c.status === 'решено').length;
    
    document.getElementById('totalCount').textContent = total;
    document.getElementById('pendingCount').textContent = pending;
    document.getElementById('inProgressCount').textContent = inProgress;
    document.getElementById('resolvedCount').textContent = resolved;
    
    const percent = total > 0 ? Math.round((resolved / total) * 100) : 0;
    const progressBar = document.getElementById('resolvedProgress');
    if (progressBar) {
        progressBar.style.width = percent + '%';
        progressBar.textContent = percent + '% решено';
    }
}

function setupMapClickForModal() {
    map.on('click', function(e) {
        // Сохраняем координаты для модального окна
        window.selectedLocation = e.latlng;
        
        // Показываем маркер выбранного места
        if (window.tempMarker) {
            map.removeLayer(window.tempMarker);
        }
        
        window.tempMarker = L.marker(e.latlng, {
            icon: L.divIcon({
                className: 'selected-marker',
                html: `<div style="
                    background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
                    width: 18px;
                    height: 18px;
                    border-radius: 50%;
                    border: 3px solid white;
                    box-shadow: 0 0 8px rgba(0,0,0,0.4);
                "></div>`,
                iconSize: [24, 24],
                iconAnchor: [12, 12]
            })
        }).addTo(map);
        
        // Если открыто модальное окно, обновляем поля
        const modal = document.getElementById('addFromMapModal');
        if (modal && modal.classList.contains('show')) {
            updateModalLocation(e.latlng);
        }
        
        showMessage('Местоположение выбрано', 'info');
    });
}

function updateModalLocation(latlng) {
    document.getElementById('map_latitude').value = latlng.lat;
    document.getElementById('map_longitude').value = latlng.lng;
    
    const locationDisplay = document.getElementById('selectedLocation');
    if (locationDisplay) {
        locationDisplay.innerHTML = `
            <div class="text-center">
                <span class="badge bg-success mb-2">📍 Местоположение выбрано</span>
                <div class="small">
                    <div><strong>Широта:</strong> ${latlng.lat.toFixed(6)}</div>
                    <div><strong>Долгота:</strong> ${latlng.lng.toFixed(6)}</div>
                </div>
            </div>
        `;
    }
}

// Функции для фильтров
function resetAllFilters() {
    document.querySelectorAll('.filter-status').forEach(btn => btn.classList.remove('active'));
    document.getElementById('categoryFilter').value = '';
    document.getElementById('searchInput').value = '';
    loadComplaints();
}

function zoomToAllMarkers() {
    if (markers.length > 0) {
        const group = L.featureGroup(markers);
        map.fitBounds(group.getBounds().pad(0.1));
        showMessage('Показаны все маркеры', 'info');
    }
}

// Вспомогательные функции для уведомлений
function showMessage(message, type = 'info') {
    if (typeof showToast === 'function') {
        showToast(message, type);
    } else {
        console.log(`${type}: ${message}`);
    }
}

function showError(message) {
    showMessage(message, 'danger');
}

// Глобальные функции для использования в HTML
window.resetAllFilters = resetAllFilters;
window.zoomToAllMarkers = zoomToAllMarkers;
window.locateUser = locateUser;