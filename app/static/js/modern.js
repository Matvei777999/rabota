/**
 * Современный JavaScript для платформы "Жалобы жителей"
 */

document.addEventListener('DOMContentLoaded', function() {
    initMobileNav();
    initDropdowns();
    initAlerts();
    initModals();
    initFileUpload();
    initScrollEffects();
});

// Mobile Navigation
function initMobileNav() {
    const toggle = document.querySelector('.navbar-toggle');
    const collapse = document.querySelector('.navbar-collapse');
    
    if (!toggle || !collapse) return;
    
    toggle.addEventListener('click', function() {
        collapse.classList.toggle('show');
        document.body.style.overflow = collapse.classList.contains('show') ? 'hidden' : '';
    });
    
    document.addEventListener('click', function(e) {
        if (collapse.classList.contains('show') && 
            !collapse.contains(e.target) && 
            !toggle.contains(e.target)) {
            collapse.classList.remove('show');
            document.body.style.overflow = '';
        }
    });
}

// Dropdowns
function initDropdowns() {
    document.querySelectorAll('.dropdown').forEach(dropdown => {
        const toggle = dropdown.querySelector('.dropdown-toggle');
        const menu = dropdown.querySelector('.dropdown-menu');
        if (!toggle || !menu) return;
        
        toggle.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            document.querySelectorAll('.dropdown-menu.show').forEach(m => {
                if (m !== menu) m.classList.remove('show');
            });
            menu.classList.toggle('show');
        });
    });
    
    document.addEventListener('click', function(e) {
        document.querySelectorAll('.dropdown-menu.show').forEach(menu => {
            if (!menu.parentElement.contains(e.target)) {
                menu.classList.remove('show');
            }
        });
    });
}

// Alerts
function initAlerts() {
    document.querySelectorAll('.alert').forEach(alert => {
        const closeBtn = alert.querySelector('.alert-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', function() {
                alert.style.opacity = '0';
                setTimeout(() => alert.remove(), 300);
            });
        }
        if (alert.classList.contains('alert-success')) {
            setTimeout(() => {
                if (alert.parentElement) {
                    alert.style.opacity = '0';
                    setTimeout(() => alert.remove(), 300);
                }
            }, 5000);
        }
    });
}

// Modals
function initModals() {
    document.querySelectorAll('[data-modal-open]').forEach(trigger => {
        trigger.addEventListener('click', function(e) {
            e.preventDefault();
            openModal(this.getAttribute('data-modal-open'));
        });
    });
    
    document.querySelectorAll('[data-modal-close]').forEach(trigger => {
        trigger.addEventListener('click', closeModal);
    });
    
    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
        backdrop.addEventListener('click', closeModal);
    });
    
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') closeModal();
    });
}

function openModal(modalId) {
    const backdrop = document.querySelector('.modal-backdrop');
    const modal = document.getElementById(modalId);
    if (backdrop && modal) {
        backdrop.classList.add('show');
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
    }
}

function closeModal() {
    const backdrop = document.querySelector('.modal-backdrop');
    const modal = document.querySelector('.modal.show');
    if (backdrop) backdrop.classList.remove('show');
    if (modal) modal.classList.remove('show');
    document.body.style.overflow = '';
}

// File Upload
function initFileUpload() {
    document.querySelectorAll('.form-file-input').forEach(input => {
        const label = input.parentElement?.querySelector('.form-file-label');
        const textEl = label?.querySelector('.form-file-text');
        
        input.addEventListener('change', function() {
            if (this.files?.length > 0 && textEl) {
                textEl.textContent = this.files[0].name;
            }
        });
    });
}

// Scroll Effects
function initScrollEffects() {
    const navbar = document.querySelector('.navbar');
    window.addEventListener('scroll', function() {
        if (navbar) {
            navbar.classList.toggle('scrolled', window.pageYOffset > 10);
        }
    });
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-fadeIn');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });
    
    document.querySelectorAll('.stat-card, .complaint-card').forEach(el => {
        el.style.opacity = '0';
        observer.observe(el);
    });
}

// Toast Notification
function showToast(message, type = 'info', duration = 5000) {
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        container.style.cssText = 'position:fixed;top:1rem;right:1rem;z-index:9999;display:flex;flex-direction:column;gap:0.5rem';
        document.body.appendChild(container);
    }
    
    const colors = { success: '#22c55e', danger: '#ef4444', warning: '#eab308', info: '#3b82f6' };
    const icons = { success: '✓', danger: '✕', warning: '⚠', info: 'ℹ' };
    
    const toast = document.createElement('div');
    toast.style.cssText = `
        background: ${colors[type] || colors.info};
        color: white;
        padding: 0.75rem 1rem;
        border-radius: 0.75rem;
        font-size: 0.9375rem;
        font-weight: 500;
        display: flex;
        align-items: center;
        gap: 0.5rem;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        animation: slideInToast 0.3s ease;
    `;
    toast.innerHTML = `<span>${icons[type] || icons.info}</span><span>${message}</span>`;
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

// Form Validation
function validateForm(form) {
    let isValid = true;
    form.querySelectorAll('[required]').forEach(field => {
        if (!field.value.trim()) {
            isValid = false;
            field.classList.add('is-invalid');
        } else {
            field.classList.remove('is-invalid');
        }
    });
    return isValid;
}

// Copy to Clipboard
function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        showToast('Скопировано в буфер обмена', 'success');
    }).catch(() => {
        showToast('Ошибка копирования', 'danger');
    });
}

// Confirm Delete
function confirmDelete(message = 'Вы уверены?') {
    return confirm(message);
}

// Export functions globally
window.showToast = showToast;
window.openModal = openModal;
window.closeModal = closeModal;
window.validateForm = validateForm;
window.copyToClipboard = copyToClipboard;
window.confirmDelete = confirmDelete;
