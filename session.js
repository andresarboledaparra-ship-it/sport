function logoutUser() {
    localStorage.removeItem('sportCurrentUser');
    window.location.href = 'index.html';
}

// Protege paginas internas: si no hay sesion, vuelve al login.
function requireSession() {
    const isLoginPage = window.location.pathname.endsWith('index.html') || window.location.pathname.endsWith('/');
    if (isLoginPage) return;

    const currentUser = localStorage.getItem('sportCurrentUser');
    if (!currentUser) {
        window.location.href = 'index.html';
    }
}

window.addEventListener('DOMContentLoaded', () => {
    requireSession();
});
