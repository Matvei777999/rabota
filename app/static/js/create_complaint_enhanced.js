/**
 * Улучшенная система создания жалобы с надежным определением местоположения
 */

class ComplaintCreator {
    constructor() {
        this.latitudeField = document.getElementById('latitude');
        this.longitudeField = document.getElementById('longitude');
        this.submitButton = document.getElementById('submitBtn');
        this.locationAlert = document.getElementById('locationAlert');
        this.locationStatusText = document.getElementById('locationStatusText');
        this.locationIcon = document.getElementById('locationIcon');
        this.locationDetails = document.getElementById('locationDetails');
        this.currentLatElement = document.getElementById('currentLat');
        this.currentLngElement = document.getElementById('currentLng');
        
        this.init();
    }
    
    async init() {
        this.setupEventListeners();
        this.validateForm();
        
        // Автоматически пытаемся определить местоположение при загрузке
        await this.tryAutoGeolocation();
    }
    
    setupEventListeners() {
        // Отслеживаем изменения в полях координат
        if (this.latitudeField && this.longitudeField) {
            // Используем MutationObserver для отслеживания изменений в скрытых полях
            const observer = new MutationObserver(() => this.validateForm());
            
            observer.observe(this.latitudeField, { attributes: true, childList: true, subtree: true });
            observer.observe(this.longitudeField, { attributes: true, childList: true, subtree: true });
            
            // Также отслеживаем прямое изменение значения
            this.latitudeField.addEventListener('input', () => this.validateForm());
            this.longitudeField.addEventListener('input', () => this.validateForm());
        }
        
        // Кнопка отправки
        if (this.submitButton) {
            this.submitButton.addEventListener('click', (e) => this.handleSubmit(e));
        }
    }
    
    validateForm() {
        const hasLat = this.latitudeField && this.latitudeField.value && this.latitudeField.value.trim() !== '';
        const hasLng = this.longitudeField && this.longitudeField.value && this.longitudeField.value.trim() !== '';
        const hasValidCoords = hasLat && hasLng;
        
        // Обновляем отображение текущих координат
        if (hasValidCoords) {
            this.currentLatElement.textContent = Number(this.latitudeField.value).toFixed(6);
            this.currentLngElement.textContent = Number(this.longitudeField.value).toFixed(6);
            this.showLocationSuccess('Координаты указаны');
        } else {
            this.currentLatElement.textContent = 'Не указано';
            this.currentLngElement.textContent = 'Не указано';
            this.showLocationWarning('Укажите местоположение');
        }
        
        // Включаем/выключаем кнопку отправки
        if (this.submitButton) {
            this.submitButton.disabled = !hasValidCoords;
            
            if (!hasValidCoords) {
                this.submitButton.title = 'Сначала укажите местоположение';
                this.submitButton.classList.add('btn-secondary');
                this.submitButton.classList.remove('btn-primary-gradient');
            } else {
                this.submitButton.title = 'Отправить жалобу';
                this.submitButton.classList.remove('btn-secondary');
                this.submitButton.classList.add('btn-primary-gradient');
            }
        }
        
        return hasValidCoords;
    }
    
    async tryAutoGeolocation() {
        if (!navigator.geolocation) {
            this.showLocationInfo('Геолокация не поддерживается вашим браузером');
            return;
        }
        
        this.showLocationInfo('Пытаюсь определить ваше местоположение...');
        
        try {
            const position = await this.getGeolocationWithTimeout(10000);
            await this.handleGeolocationSuccess(position);
        } catch (error) {
            await this.handleGeolocationError(error);
        }
    }
    
    getGeolocationWithTimeout(timeout) {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error('Geolocation not supported'));
                return;
            }
            
            let timeoutId = setTimeout(() => {
                reject(new Error('Geolocation timeout'));
            }, timeout);
            
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    clearTimeout(timeoutId);
                    resolve(position);
                },
                (error) => {
                    clearTimeout(timeoutId);
                    reject(error);
                },
                {
                    enableHighAccuracy: true,
                    timeout: timeout,
                    maximumAge: 60000 // 1 minute
                }
            );
        });
    }
    
    async handleGeolocationSuccess(position) {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        const accuracy = position.coords.accuracy;
        
        // Записываем координаты
        this.latitudeField.value = lat;
        this.longitudeField.value = lng;
        
        // Обновляем UI
        this.validateForm();
        
        // Показываем успех с деталями
        let accuracyText = '';
        if (accuracy < 50) {
            accuracyText = ' (высокая точность)';
        } else if (accuracy < 200) {
            accuracyText = ' (средняя точность)';
        } else {
            accuracyText = ' (приблизительно)';
        }
        
        this.showLocationSuccess(`Местоположение определено${accuracyText}`);
        this.locationDetails.textContent = `Точность: ±${Math.round(accuracy)} метров`;
        
        // Показываем уведомление
        this.showToast('Ваше местоположение определено автоматически', 'success');
    }
    
    async handleGeolocationError(error) {
        let errorMessage = 'Не удалось определить местоположение';
        
        switch (error.code) {
            case error.PERMISSION_DENIED:
                errorMessage = 'Доступ к геолокации запрещён. Разрешите доступ в настройках браузера.';
                break;
            case error.POSITION_UNAVAILABLE:
                errorMessage = 'Информация о местоположении недоступна. Проверьте подключение к интернету.';
                break;
            case error.TIMEOUT:
                errorMessage = 'Время определения местоположения истекло. Попробуйте снова.';
                break;
        }
        
        this.showLocationWarning(errorMessage);
        
        // Предлагаем альтернативные варианты
        setTimeout(() => {
            this.showToast('Вы можете указать местоположение вручную или выбрать на карте', 'info');
        }, 1000);
    }
    
    async getCurrentLocationManual() {
        if (!navigator.geolocation) {
            this.showToast('Геолокация не поддерживается вашим браузером', 'warning');
            return;
        }
        
        this.showLocationInfo('Определяю местоположение...');
        
        try {
            const position = await this.getGeolocationWithTimeout(15000);
            await this.handleGeolocationSuccess(position);
        } catch (error) {
            await this.handleGeolocationError(error);
        }
    }
    
    async geocodeAddress() {
        const city = document.getElementById('cityInput').value;
        const street = document.getElementById('streetInput').value;
        const house = document.getElementById('houseInput').value;
        
        if (!city || !street || !house) {
            this.showToast('Заполните все поля адреса', 'warning');
            return;
        }
        
        this.showLocationInfo('Ищу адрес на карте...');
        
        const address = `${city}, ${street}, ${house}`;
        
        try {
            // Используем OpenStreetMap Nominatim API
            const response = await fetch(
                `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`,
                {
                    headers: {
                        'User-Agent': 'ComplaintsApp/1.0'
                    }
                }
            );
            
            if (!response.ok) {
                throw new Error('Network error');
            }
            
            const data = await response.json();
            
            if (data.length > 0) {
                const result = data[0];
                this.latitudeField.value = result.lat;
                this.longitudeField.value = result.lon;
                
                this.validateForm();
                this.showLocationSuccess('Адрес найден на карте');
                this.locationDetails.textContent = result.display_name;
                
                this.showToast('Адрес найден и преобразован в координаты', 'success');
            } else {
                this.showLocationWarning('Адрес не найден. Уточните данные.');
            }
        } catch (error) {
            console.error('Geocoding error:', error);
            this.showLocationWarning('Ошибка поиска адреса. Проверьте подключение к интернету.');
        }
    }
    
    showLocationInfo(message) {
        if (!this.locationAlert) return;
        
        this.locationAlert.className = 'alert alert-info';
        this.locationAlert.style.display = 'block';
        this.locationStatusText.textContent = message;
        this.locationIcon.textContent = 'ℹ️';
        this.locationDetails.textContent = '';
    }
    
    showLocationSuccess(message) {
        if (!this.locationAlert) return;
        
        this.locationAlert.className = 'alert alert-success';
        this.locationAlert.style.display = 'block';
        this.locationStatusText.textContent = message;
        this.locationIcon.textContent = '✅';
    }
    
    showLocationWarning(message) {
        if (!this.locationAlert) return;
        
        this.locationAlert.className = 'alert alert-warning';
        this.locationAlert.style.display = 'block';
        this.locationStatusText.textContent = message;
        this.locationIcon.textContent = '⚠️';
        this.locationDetails.textContent = '';
    }
    
    showLocationError(message) {
        if (!this.locationAlert) return;
        
        this.locationAlert.className = 'alert alert-danger';
        this.locationAlert.style.display = 'block';
        this.locationStatusText.textContent = message;
        this.locationIcon.textContent = '❌';
        this.locationDetails.textContent = '';
    }
    
    handleSubmit(event) {
        if (!this.validateForm()) {
            event.preventDefault();
            this.showToast('Пожалуйста, укажите местоположение перед отправкой', 'danger');
            this.locationAlert.scrollIntoView({ behavior: 'smooth' });
        }
    }
    
    showToast(message, type = 'info') {
        if (typeof showToast === 'function') {
            showToast(message, type);
        } else {
            // Простая реализация, если глобальная функция не доступна
            const toast = document.createElement('div');
            toast.className = `alert alert-${type} alert-dismissible fade show position-fixed top-0 end-0 m-3`;
            toast.style.zIndex = '9999';
            toast.innerHTML = `
                ${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            `;
            document.body.appendChild(toast);
            
            setTimeout(() => {
                toast.remove();
            }, 5000);
        }
    }
}

// Глобальные функции для использования в HTML
window.getCurrentLocation = function() {
    if (window.complaintCreator) {
        window.complaintCreator.getCurrentLocationManual();
    }
};

window.geocodeAddress = function() {
    if (window.complaintCreator) {
        window.complaintCreator.geocodeAddress();
    }
};

// Функции для превью изображения
window.previewImage = function(event) {
    const file = event.target.files[0];
    if (file) {
        // Проверяем размер файла (16 МБ)
        if (file.size > 16 * 1024 * 1024) {
            alert('Файл слишком большой. Максимум 16 МБ.');
            event.target.value = '';
            document.getElementById('imagePreview').style.display = 'none';
            return;
        }
        
        // Проверяем тип файла
        if (!file.type.startsWith('image/')) {
            alert('Пожалуйста, выберите изображение.');
            event.target.value = '';
            document.getElementById('imagePreview').style.display = 'none';
            return;
        }
        
        const reader = new FileReader();
        reader.onload = function(e) {
            document.getElementById('previewImg').src = e.target.result;
            document.getElementById('imagePreview').style.display = 'block';
        };
        reader.readAsDataURL(file);
    }
};

window.clearImage = function() {
    document.getElementById('imageInput').value = '';
    document.getElementById('imagePreview').style.display = 'none';
    document.getElementById('previewImg').src = '';
};

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('latitude') && document.getElementById('longitude')) {
        window.complaintCreator = new ComplaintCreator();
    }
});