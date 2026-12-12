/**
 * Общие JavaScript-функции приложения.
 */

// Автоматическое определение местоположения при загрузке страницы создания жалобы
document.addEventListener('DOMContentLoaded', function () {
    const latField = document.getElementById('latitude');
    const lngField = document.getElementById('longitude');

    if (latField && lngField && navigator.geolocation) {
        // Небольшая задержка, чтобы страница полностью загрузилась
        setTimeout(function () {
            navigator.geolocation.getCurrentPosition(
                function (position) {
                    latField.value = position.coords.latitude;
                    lngField.value = position.coords.longitude;
                    const statusEl = document.getElementById('location-status');
                    if (statusEl) {
                        statusEl.textContent = 'Местоположение определено';
                    }
                },
                function (error) {
                    console.warn('Ошибка геолокации:', error.message);
                    const statusEl = document.getElementById('location-status');
                    if (statusEl) {
                        statusEl.textContent = 'Геолокация недоступна';
                    }
                },
                {
                    enableHighAccuracy: false,
                    timeout: 10000,
                    maximumAge: 300000 // 5 минут кэш
                }
            );
        }, 500);
    }
});

// Функция определения местоположения по кнопке
function getCurrentLocation() {
    const latField = document.getElementById('latitude');
    const lngField = document.getElementById('longitude');
    const statusEl = document.getElementById('location-status');

    if (!navigator.geolocation) {
        if (statusEl) statusEl.textContent = 'Геолокация не поддерживается';
        return;
    }

    if (statusEl) statusEl.textContent = 'Определяю...';

    navigator.geolocation.getCurrentPosition(
        function (position) {
            latField.value = position.coords.latitude;
            lngField.value = position.coords.longitude;
            if (statusEl) statusEl.textContent = 'Местоположение определено';
        },
        function (error) {
            console.warn('Ошибка геолокации:', error.message);
            if (statusEl) statusEl.textContent = 'Не удалось определить';
        },
        { enableHighAccuracy: false, timeout: 10000 }
    );
}

// Автозакрытие flash-сообщений через 5 секунд
document.addEventListener('DOMContentLoaded', function () {
    const alerts = document.querySelectorAll('.alert-dismissible');
    alerts.forEach(function (alert) {
        setTimeout(function () {
            const bsAlert = new bootstrap.Alert(alert);
            bsAlert.close();
        }, 5000);
    });
});
