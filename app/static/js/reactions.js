/**
 * Система реакций с ограничением одной реакции на пользователя
 * Автоматически удаляет старую реакцию при установке новой
 */

class ReactionManager {
    constructor(complaintId) {
        this.complaintId = complaintId;
        this.likeButton = document.querySelector(`.like-btn[data-complaint-id="${complaintId}"]`);
        this.dislikeButton = document.querySelector(`.dislike-btn[data-complaint-id="${complaintId}"]`);
        this.likesCountElement = document.querySelector(`.likes-count[data-complaint-id="${complaintId}"]`);
        this.dislikesCountElement = document.querySelector(`.dislikes-count[data-complaint-id="${complaintId}"]`);
        
        this.init();
    }
    
    async init() {
        // Загружаем текущий статус реакций пользователя
        await this.loadUserReactions();
        this.bindEvents();
    }
    
    async loadUserReactions() {
        try {
            // Загружаем информацию о лайках
            const likedResponse = await fetch(`/complaints/${this.complaintId}/user-liked`);
            const likedData = await likedResponse.json();
            
            // Загружаем информацию о дизлайках
            const dislikedResponse = await fetch(`/complaints/${this.complaintId}/user-disliked`);
            const dislikedData = await dislikedResponse.json();
            
            // Обновляем UI кнопок
            this.updateUI(likedData.liked, dislikedData.disliked);
        } catch (error) {
            console.error('Ошибка загрузки реакций:', error);
        }
    }
    
    updateUI(isLiked, isDisliked) {
        if (this.likeButton) {
            if (isLiked) {
                this.likeButton.classList.add('active');
                this.likeButton.innerHTML = '<i class="bi bi-hand-thumbs-up-fill"></i> 👍 Лайкнул';
            } else {
                this.likeButton.classList.remove('active');
                this.likeButton.innerHTML = '<i class="bi bi-hand-thumbs-up"></i> 👍 Лайк';
            }
        }
        
        if (this.dislikeButton) {
            if (isDisliked) {
                this.dislikeButton.classList.add('active');
                this.dislikeButton.innerHTML = '<i class="bi bi-hand-thumbs-down-fill"></i> 👎 Дизлайкнул';
            } else {
                this.dislikeButton.classList.remove('active');
                this.dislikeButton.innerHTML = '<i class="bi bi-hand-thumbs-down"></i> 👎 Дизлайк';
            }
        }
    }
    
    bindEvents() {
        if (this.likeButton) {
            this.likeButton.addEventListener('click', (e) => this.handleLikeClick(e));
        }
        
        if (this.dislikeButton) {
            this.dislikeButton.addEventListener('click', (e) => this.handleDislikeClick(e));
        }
    }
    
    async handleLikeClick(e) {
        e.preventDefault();
        
        // Визуальная обратная связь
        this.likeButton.disabled = true;
        const originalText = this.likeButton.innerHTML;
        this.likeButton.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Обработка...';
        
        try {
            const response = await fetch(`/complaints/${this.complaintId}/like`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': document.querySelector('[name="csrf-token"]')?.content || ''
                }
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Обновляем счетчики
                if (this.likesCountElement) {
                    this.likesCountElement.textContent = data.likes_count;
                }
                if (this.dislikesCountElement) {
                    this.dislikesCountElement.textContent = data.dislikes_count;
                }
                
                // Обновляем UI кнопок
                const isLiked = data.action === 'like_added';
                const isDisliked = false; // При лайке дизлайк удаляется
                this.updateUI(isLiked, isDisliked);
                
                // Показываем уведомление
                this.showNotification(data.message || 'Лайк обновлен', 'success');
            } else {
                this.showNotification('Ошибка при обработке лайка', 'error');
            }
        } catch (error) {
            console.error('Ошибка при лайке:', error);
            this.showNotification('Ошибка сети', 'error');
        } finally {
            // Восстанавливаем кнопку через 500ms
            setTimeout(() => {
                this.likeButton.disabled = false;
                // UI уже обновлен через updateUI, поэтому не восстанавливаем originalText
            }, 500);
        }
    }
    
    async handleDislikeClick(e) {
        e.preventDefault();
        
        // Визуальная обратная связь
        this.dislikeButton.disabled = true;
        const originalText = this.dislikeButton.innerHTML;
        this.dislikeButton.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Обработка...';
        
        try {
            const response = await fetch(`/complaints/${this.complaintId}/dislike`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': document.querySelector('[name="csrf-token"]')?.content || ''
                }
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Обновляем счетчики
                if (this.likesCountElement) {
                    this.likesCountElement.textContent = data.likes_count;
                }
                if (this.dislikesCountElement) {
                    this.dislikesCountElement.textContent = data.dislikes_count;
                }
                
                // Обновляем UI кнопок
                const isLiked = false; // При дизлайке лайк удаляется
                const isDisliked = data.action === 'dislike_added';
                this.updateUI(isLiked, isDisliked);
                
                // Показываем уведомление
                this.showNotification(data.message || 'Дизлайк обновлен', 'success');
            } else {
                this.showNotification('Ошибка при обработке дизлайка', 'error');
            }
        } catch (error) {
            console.error('Ошибка при дизлайке:', error);
            this.showNotification('Ошибка сети', 'error');
        } finally {
            // Восстанавливаем кнопку через 500ms
            setTimeout(() => {
                this.dislikeButton.disabled = false;
                // UI уже обновлен через updateUI, поэтому не восстанавливаем originalText
            }, 500);
        }
    }
    
    showNotification(message, type) {
        // Используем существующую систему тостов из base.html
        if (typeof showToast === 'function') {
            showToast(message, type === 'error' ? 'danger' : type);
        } else {
            // Создаем простой toast если функция не доступна
            const toast = document.createElement('div');
            toast.className = `alert alert-${type === 'error' ? 'danger' : 'success'} alert-dismissible fade show`;
            toast.innerHTML = `
                ${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            `;
            document.querySelector('.container').prepend(toast);
            
            // Автоматическое закрытие
            setTimeout(() => {
                toast.remove();
            }, 3000);
        }
    }
}

// Инициализация системы реакций для всех жалоб на странице
document.addEventListener('DOMContentLoaded', function() {
    // Находим все кнопки лайков и создаем менеджеры
    const likeButtons = document.querySelectorAll('.like-btn');
    const complaintIds = new Set();
    
    likeButtons.forEach(button => {
        const complaintId = button.dataset.complaintId;
        if (complaintId) {
            complaintIds.add(complaintId);
        }
    });
    
    // Создаем менеджер реакций для каждой уникальной жалобы
    complaintIds.forEach(complaintId => {
        new ReactionManager(complaintId);
    });
    
    console.log(`Инициализировано ${complaintIds.size} систем реакций`);
});

// Экспорт для использования в других модулях
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ReactionManager;
}