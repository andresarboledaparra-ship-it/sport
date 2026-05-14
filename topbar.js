const TOPBAR_NOTIFICATIONS_KEY = 'sportTopbarNotifications';

function getTopbarNotifications() {
    const stored = localStorage.getItem(TOPBAR_NOTIFICATIONS_KEY);
    if (!stored) {
        const defaultNotifications = [
            { id: Date.now() + 1, title: 'Bienvenido', message: 'Tu sesión se inició correctamente.', date: new Date().toLocaleString('es-ES'), read: false },
            { id: Date.now() + 2, title: 'Inventario actualizado', message: 'Se actualizó el stock de productos.', date: new Date().toLocaleString('es-ES'), read: false }
        ];
        localStorage.setItem(TOPBAR_NOTIFICATIONS_KEY, JSON.stringify(defaultNotifications));
        return defaultNotifications;
    }

    try {
        return JSON.parse(stored);
    } catch {
        localStorage.removeItem(TOPBAR_NOTIFICATIONS_KEY);
        return getTopbarNotifications();
    }
}

function saveTopbarNotifications(items) {
    localStorage.setItem(TOPBAR_NOTIFICATIONS_KEY, JSON.stringify(items));
}

function getUnreadCount() {
    return getTopbarNotifications().filter(n => !n.read).length;
}

function renderNotifications() {
    const container = document.getElementById('dropdownNotifications');
    const badge = document.getElementById('notificationBadge');
    const notifications = getTopbarNotifications();

    if (!container || !badge) return;

    badge.textContent = getUnreadCount();
    badge.style.display = getUnreadCount() > 0 ? 'inline-flex' : 'none';

    if (notifications.length === 0) {
        container.innerHTML = '<div class="notification-item"><p>No hay notificaciones.</p></div>';
        return;
    }

    container.innerHTML = notifications.map(notification => {
        return `
            <div class="notification-item ${notification.read ? 'read' : 'unread'}">
                <p><strong>${notification.title}</strong><br>${notification.message}</p>
                <small>${notification.date}</small>
                <div class="notification-actions">
                    ${notification.read ? '' : `<button type="button" class="btn-edit" data-id="${notification.id}" data-action="mark-read">Marcar leída</button>`}
                    <button type="button" class="btn-delete" data-id="${notification.id}" data-action="delete">Eliminar</button>
                </div>
            </div>
        `;
    }).join('');
}

function toggleDropdown(dropdown) {
    if (!dropdown) return;
    const isHidden = dropdown.classList.contains('hidden');
    document.querySelectorAll('.dropdown').forEach(el => el.classList.add('hidden'));
    if (isHidden) dropdown.classList.remove('hidden');
}

function closeDropdowns() {
    document.querySelectorAll('.dropdown').forEach(el => el.classList.add('hidden'));
}

function markNotificationAsRead(id) {
    const notifications = getTopbarNotifications();
    const item = notifications.find(n => n.id === Number(id));
    if (!item) return;
    item.read = true;
    saveTopbarNotifications(notifications);
    renderNotifications();
}

function deleteNotification(id) {
    const notifications = getTopbarNotifications().filter(n => n.id !== Number(id));
    saveTopbarNotifications(notifications);
    renderNotifications();
}

function markAllAsRead() {
    const notifications = getTopbarNotifications().map(n => ({ ...n, read: true }));
    saveTopbarNotifications(notifications);
    renderNotifications();
}

function setupTopbar() {
    const currentUser = JSON.parse(localStorage.getItem('sportCurrentUser') || '{}');
    const profileName = document.getElementById('profileName');
    const profileDropdownUser = document.getElementById('profileDropdownUser');
    const profileDropdownRole = document.getElementById('profileDropdownRole');

    if (profileName) profileName.textContent = currentUser.username || 'Usuario';
    if (profileDropdownUser) profileDropdownUser.textContent = currentUser.username || 'Usuario';
    if (profileDropdownRole) profileDropdownRole.textContent = currentUser.role || '';

    const notificationBtn = document.getElementById('notificationBtn');
    const profileBtn = document.getElementById('profileBtn');
    const notificationDropdown = document.getElementById('notificationDropdown');
    const profileDropdown = document.getElementById('profileDropdown');
    const logoutBtn = document.getElementById('logoutBtn');
    const markAllBtn = document.getElementById('markAllRead');

    if (notificationBtn && notificationDropdown) {
        notificationBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleDropdown(notificationDropdown);
        });
    }

    if (profileBtn && profileDropdown) {
        profileBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleDropdown(profileDropdown);
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            logoutUser();
        });
    }

    if (markAllBtn) {
        markAllBtn.addEventListener('click', (event) => {
            event.stopPropagation();
            markAllAsRead();
        });
    }

    document.addEventListener('click', (event) => {
        if (event.target.matches('[data-action="mark-read"]')) {
            markNotificationAsRead(event.target.dataset.id);
            event.stopPropagation();
            return;
        }
        if (event.target.matches('[data-action="delete"]')) {
            deleteNotification(event.target.dataset.id);
            event.stopPropagation();
            return;
        }

        closeDropdowns();
    });

    renderNotifications();
}

window.addEventListener('DOMContentLoaded', () => {
    if (document.body.dataset.page === 'dashboard') {
        setupTopbar();
    }
});
