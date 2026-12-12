/**
 * Улучшенная система карты с автоматическим определением местоположения
 * и удобным добавлением жалоб с карты
 */

class EnhancedMapManager {
    constructor(mapElementId = 'map') {
        this.mapElementId = mapElementId;
        this.map = null;
        this.markerClusterGroup = null;
        this.allMarkers = [];
        this.allComplaints = [];
        this.userLocationMarker = null;
        this.tempMarker = null;
        this.userLatLng = null;
        
        this.statusColors = {
            'принято': '#dc3545',
            'в работе': '#ffc107',
            'решено': '#198754'
        };
        
        this.categoryIcons = {
            'мусор': '🗑',
            'дороги': '🛣',
            'освещение': '💡',
            'реклама': '📢',
            'подъезды': '🚪',
            'торговля': '🏪',
            'животные': '🐾'
        };
        
        this.init();
    }
    
    async init() {
        await this.initMap();
        await this.loadComplaints();
        this.setupFilters();
        await this.getUserLocation();
        this.setupMapClickHandler();
        this.setupAddFromMapModal();
    }
    
    initMap() {
        // Инициализация карты с видом на Москву
        this.map = L.map(this.mapElementId, {
            zoomControl: false
        }).setView([55.7558, 37.6173], 11);
        
        // Добавляем тайлы OpenStreetMap
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
            maxZoom: 19
        }).addTo(this.map);
        
        // Зум контрол справа сверху
        L.control.zoom({ position: 'topright' }).addTo(this.map);
        
        // Кластеризация маркеров
        this.markerClusterGroup = L.markerClusterGroup({
            maxClusterRadius: 50,
            spiderfyOnMaxZoom: true,
            showCoverageOnHover: false,
            zoomToBoundsOnClick: true
        });
        
        this.map.addLayer(this.markerClusterGroup);
        
        // Добавляем кнопку для определения местоположения
        this.addGeolocationControl();
        
        // Сохраняем ссылку на глобальный объект для модального окна
        window._enhancedMap = this;
        
        return Promise.resolve();
    }
    
    async loadComplaints() {
        try {
            const response = await fetch('/api/complaints/markers');
            if (!response.ok) throw new Error('Ошибка сети');
            
            this.allComplaints = await response.json();
            this.addMarkersToMap();
            this.updateStats();
        } catch (error) {
            console.error('Ошибка загрузки жалоб:', error);
            this.showToast('Ошибка загрузки данных карты', 'danger');
        }
    }
    
    addMarkersToMap() {
        this.markerClusterGroup.clearLayers();
        this.allMarkers = [];
        
        this.allComplaints.forEach(complaint => {
            const marker = this.createMarker(complaint);
            this.markerClusterGroup.addLayer(marker);
            this.allMarkers.push({ marker, data: complaint });
        });
    }
    
    createMarker(complaint) {
        const color = this.statusColors[complaint.status] || '#6c757d';
        
        const icon = L.divIcon({
            className: 'enhanced-marker',
            html: `<div style="
                background-color: ${color};
                width: 20px;
                height: 20px;
                border-radius: 50%;
                border: 3px solid white;
                box-shadow: 0 0 8px rgba(0,0,0,0.4);
                cursor: pointer;
                transition: transform 0.2s;
            "></div>`,
            iconSize: [26, 26],
            iconAnchor: [13, 13]
        });
        
        const marker = L.marker([complaint.latitude, complaint.longitude], { icon: icon });
        
        // Попап с информацией о жалобе
        const popupContent = this.createPopupContent(complaint);
        marker.bindPopup(popupContent, { maxWidth: 300, minWidth: 250 });
        
        // Эффект при наведении
        marker.on('mouseover', () => {
            marker.setIcon(L.divIcon({
                className: 'enhanced-marker-hover',
                html: `<div style="
                    background-color: ${color};
                    width: 24px;
                    height: 24px;
                    border-radius: 50%;
                    border: 3px solid white;
                    box-shadow: 0 0 12px rgba(0,0,0,0.6);
                    transform: scale(1.2);
                    transition: transform 0.2s;
                "></div>`,
                iconSize: [30, 30],
                iconAnchor: [15, 15]
            }));
        });
        
        marker.on('mouseout', () => {
            marker.setIcon(icon);
        });
        
        return marker;
    }
    
    createPopupContent(complaint) {
        return `
            <div style="min-width: 220px; max-width: 280px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                <div class="d-flex align-items-center gap-2 mb-2">
                    <span style="font-size: 1.5rem;">${this.categoryIcons[complaint.category] || ''}</span>
                    <h6 style="margin: 0; font-size: 1rem; flex: 1;">${complaint.title}</h6>
                </div>
                <p class="text-muted small mb-2" style="font-size: 0.85rem;">${complaint.description ? complaint.description.substring(0, 100) + (complaint.description.length > 100 ? '...' : '') : ''}</p>
                <div class="d-flex gap-1 mb-2 flex-wrap">
                    <span class="badge bg-secondary" style="font-size: 0.75rem;">${complaint.category}</span>
                    <span class="badge" style="background-color: ${this.statusColors[complaint.status] || '#6c757d'}; font-size: 0.75rem;">
                        ${complaint.status === 'принято' ? 'Принято' : complaint.status === 'в работе' ? 'В работе' : 'Решено'}
                    </span>
                </div>
                ${complaint.image_path ? '<div class="mb-2"><small class="text-primary"><i class="bi bi-image"></i> Есть фото</small></div>' : ''}
                <div class="d-flex justify-content-between align-items-center">
                    <small class="text-muted">${complaint.author || 'Пользователь'}</small>
                    <small class="text-muted">${complaint.created_at}</small>
                </div>
                <a href="/complaints/${complaint.id}" target="_blank" class="btn btn-sm btn-primary w-100 mt-2">Подробнее →</a>
            </div>
        `;
    }
    
    addGeolocationControl() {
        const geoControl = L.control({ position: 'topright' });
        
        geoControl.onAdd = () => {
            const div = L.DomUtil.create('div', 'leaflet-control-geolocation');
            div.innerHTML = `
                <button class="btn btn-sm btn-primary-gradient" title="Моё местоположение" 
                        style="background: var(--primary-gradient); color: white; border: none; border-radius: var(--radius-sm); padding: 6px 12px; cursor: pointer; font-weight: 600; display: flex; align-items: center; gap: 4px;">
                    <span>📍</span>
                    <span class="d-none d-md-inline">Моё место</span>
                </button>
            `;
            
            div.querySelector('button').onclick = () => this.centerOnUserLocation();
            return div;
        };
        
        geoControl.addTo(this.map);
    }
    
    async getUserLocation() {
        return new Promise((resolve) => {
            if (!navigator.geolocation) {
                console.warn('Геолокация не поддерживается браузером');
                resolve(null);
                return;
            }
            
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    this.userLatLng = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude
                    };
                    
                    // Автоматически центрируем карту на местоположении пользователя
                    this.centerOnUserLocation();
                    resolve(this.userLatLng);
                },
                (error) => {
                    console.warn('Не удалось определить местоположение:', error.message);
                    this.showToast('Не удалось определить ваше местоположение', 'warning');
                    resolve(null);
                },
                {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 60000
                }
            );
        });
    }
    
    centerOnUserLocation() {
        if (this.userLatLng) {
            this.map.setView([this.userLatLng.lat, this.userLatLng.lng], 15);
            
            // Удаляем старый маркер
            if (this.userLocationMarker) {
                this.map.removeLayer(this.userLocationMarker);
            }
            
            // Добавляем новый маркер
            this.userLocationMarker = L.marker([this.userLatLng.lat, this.userLatLng.lng], {
                icon: L.divIcon({
                    className: 'user-location-marker',
                    html: `<div style="
                        background: var(--primary-gradient);
                        width: 16px;
                        height: 16px;
                        border-radius: 50%;
                        border: 3px solid white;
                        box-shadow: 0 0 12px rgba(79, 70, 229, 0.6);
                        animation: pulse 1.5s infinite;
                    "></div>`,
                    iconSize: [22, 22],
                    iconAnchor: [11, 11]
                })
            }).addTo(this.map);
            
            this.userLocationMarker.bindPopup('<strong>📍 Ваше текущее местоположение</strong>').openPopup();
            this.showToast('Карта центрирована на вашем местоположении', 'success');
        } else {
            // Попробуем заново определить местоположение
            this.showToast('Определяем ваше местоположение...', 'info');
            setTimeout(() => this.getUserLocation(), 100);
        }
    }
    
    setupFilters() {
        // Фильтр по статусу
        document.querySelectorAll('.filter-status').forEach(btn => {
            btn.addEventListener('click', () => {
                btn.classList.toggle('active');
                this.applyFilters();
            });
        });
        
        // Фильтр по категории
        document.getElementById('categoryFilter')?.addEventListener('change', () => this.applyFilters());
        
        // Поиск
        document.getElementById('searchInput')?.addEventListener('input', () => this.applyFilters());
    }
    
    applyFilters() {
        this.markerClusterGroup.clearLayers();
        
        const statusButtons = document.querySelectorAll('.filter-status');
        const activeStatuses = Array.from(statusButtons)
            .filter(btn => btn.classList.contains('active'))
            .map(btn => btn.dataset.status);
        
        const categoryFilter = document.getElementById('categoryFilter')?.value || '';
        const searchTerm = document.getElementById('searchInput')?.value.toLowerCase() || '';
        
        this.allComplaints.forEach(complaint => {
            // Фильтрация по статусу
            if (activeStatuses.length > 0 && !activeStatuses.includes(complaint.status)) {
                return;
            }
            
            // Фильтрация по категории
            if (categoryFilter && complaint.category !== categoryFilter) {
                return;
            }
            
            // Фильтрация по поиску
            if (searchTerm && !complaint.title.toLowerCase().includes(searchTerm)) {
                return;
            }
            
            const markerData = this.allMarkers.find(m => m.data.id === complaint.id);
            if (markerData) {
                this.markerClusterGroup.addLayer(markerData.marker);
            }
        });
        
        this.updateStats();
    }
    
    updateStats() {
        const visibleLayers = this.markerClusterGroup.getLayers();
        const total = visibleLayers.length;
        
        let pending = 0, inProgress = 0, resolved = 0;
        visibleLayers.forEach(layer => {
            const marker = layer.getLayer ? layer.getLayer() : layer;
            if (!marker || !marker.options || !marker.options.icon) return;
            
            const html = marker.options.icon.options.html;
            if (html.includes('#dc3545')) pending++;
            else if (html.includes('#ffc107')) inProgress++;
            else if (html.includes('#198754')) resolved++;
        });
        
        // Обновляем счетчики
        document.getElementById('totalCount')?.textContent = total;
        document.getElementById('pendingCount')?.textContent = pending;
        document.getElementById('inProgressCount')?.textContent = inProgress;
        document.getElementById('resolvedCount')?.textContent = resolved;
        
        // Обновляем прогресс бар
        const percent = total > 0 ? Math.round((resolved / total) * 100) : 0;
        const progressBar = document.getElementById('resolvedProgress');
        if (progressBar) {
            progressBar.style.width = percent + '%';
            progressBar.textContent = percent + '% решено';
        }
    }
    
    setupMapClickHandler() {
        // Обработчик клика на карту для модального окна
        this.map.on('click', (e) => {
            if (window._isMapModalOpen) {
                this.handleMapClickForModal(e);
            }
        });
    }
    
    handleMapClickForModal(e) {
        const lat = e.latlng.lat;
        const lng = e.latlng.lng;
        
        // Обновляем скрытые поля формы
        document.getElementById('map_latitude').value = lat;
        document.getElementById('map_longitude').value = lng;
        
        // Обновляем отображение выбранной точки
        const locationDisplay = document.getElementById('selectedLocation');
        if (locationDisplay) {
            locationDisplay.innerHTML = `
                <div class="text-center">
                    <div class="mb-2">
                        <span class="badge bg-success">📍 Точка выбрана</span>
                    </div>
                    <div class="small">
                        <div><strong>Широта:</strong> <code>${lat.toFixed(6)}</code></div>
                        <div><strong>Долгота:</strong> <code>${lng.toFixed(6)}</code></div>
                    </div>
                </div>
            `;
        }
        
        // Удаляем старый временный маркер
        if (this.tempMarker) {
            this.map.removeLayer(this.tempMarker);
        }
        
        // Добавляем новый временный маркер
        this.tempMarker = L.marker([lat, lng], {
            icon: L.divIcon({
                className: 'temp-marker-animated',
                html: `<div style="
                    background: var(--success-gradient);
                    width: 24px;
                    height: 24px;
                    border-radius: 50%;
                    border: 3px solid white;
                    box-shadow: 0 0 15px rgba(25, 135, 84, 0.5);
                    animation: pulse 1s infinite;
                "></div>`,
                iconSize: [30, 30],
                iconAnchor: [15, 15]
            })
        }).addTo(this.map);
        
        // Центрируем карту на выбранной точке
        this.map.setView([lat, lng], 16);
        
        this.showToast('Точка выбрана на карте', 'success');
    }
    
    setupAddFromMapModal() {
        const modal = document.getElementById('addFromMapModal');
        if (!modal) return;
        
        modal.addEventListener('show.bs.modal', () => {
            window._isMapModalOpen = true;
            
            // Переопределяем размер карты после показа модального окна
            setTimeout(() => {
                this.map.invalidateSize();
                
                // Предлагаем использовать текущее местоположение пользователя
                if (this.userLatLng && !document.getElementById('map_latitude').value) {
                    this.suggestUserLocation();
                }
            }, 300);
        });
        
        modal.addEventListener('hidden.bs.modal', () => {
            window._isMapModalOpen = false;
            
            // Очищаем временный маркер
            if (this.tempMarker) {
                this.map.removeLayer(this.tempMarker);
                this.tempMarker = null;
            }
            
            // Сбрасываем форму
            document.getElementById('map_latitude').value = '';
            document.getElementById('map_longitude').value = '';
            
            const locationDisplay = document.getElementById('selectedLocation');
            if (locationDisplay) {
                locationDisplay.innerHTML = '<small class="text-muted">📍 Кликните на карту для выбора места</small>';
            }
        });
    }
    
    suggestUserLocation() {
        if (!this.userLatLng) return;
        
        const useLocation = confirm('Использовать ваше текущее местоположение?');
        if (useLocation) {
            document.getElementById('map_latitude').value = this.userLatLng.lat;
            document.getElementById('map_longitude').value = this.userLatLng.lng;
            
            const locationDisplay = document.getElementById('selectedLocation');
            if (locationDisplay) {
                locationDisplay.innerHTML = `
                    <div class="text-center">
                        <div class="mb-2">
                            <span class="badge bg-info">📍 Используется ваше местоположение</span>
                        </div>
                        <div class="small">
                            <div><strong>Широта:</strong> <code>${this.userLatLng.lat.toFixed(6)}</code></div>
                            <div><strong>Долгота:</strong> <code>${this.userLatLng.lng.toFixed(6)}</code></div>
                        </div>
                    </div>
                `;
            }
            
            // Добавляем временный маркер
            this.tempMarker = L.marker([this.userLatLng.lat, this.userLatLng.lng], {
                icon: L.divIcon({
                    className: 'user-location-selected',
                    html: `<div style="
                        background: var(--info-gradient);
                        width: 20px;
                        height: 20px;
                        border-radius: 50%;
                        border: 3px solid white;
                        box-shadow: 0 0 12px rgba(14, 165, 233, 0.6);
                        animation: pulse 1.5s infinite;
                    "></div>`,
                    iconSize: [26, 26],
                    iconAnchor: [13, 13]
                })
            }).addTo(this.map);
            
            this.map.setView([this.userLatLng.lat, this.userLatLng.lng], 15);
            this.showToast('Используется ваше местоположение', 'info');
        }
    }
    
    showToast(message, type = 'info') {
        if (typeof showToast === 'function') {
            showToast(message, type);
        } else {
            console.log(`${type.toUpperCase()}: ${message}`);
        }
    }
    
    // Глобальные функции для использования в HTML
    resetAllFilters() {
        document.querySelectorAll('.filter-status').forEach(btn => btn.classList.remove('active'));
        document.getElementById('categoryFilter').value = '';
        document.getElementById('searchInput').value = '';
        this.applyFilters();
    }
    
    zoomToAllMarkers() {
        if (this.allMarkers.length > 0) {
            const group = L.featureGroup(this.allMarkers.map(m => m.marker));
            this.map.fitBounds(group.getBounds().pad(0.1));
            this.showToast('Показаны все маркеры', 'info');
        }
    }
}

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('map')) {
        window.mapManager = new EnhancedMapManager('map');
    }
});