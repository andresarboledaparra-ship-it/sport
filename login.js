// Hace login real contra el backend usando el endpoint de ejemplo:
// POST /usuarios/login
async function validateLogin(event) {
    event.preventDefault();

    // Leemos los campos del formulario.
    const usernameInput = document.getElementById('loginUsername');
    const passwordInput = document.getElementById('loginPassword');
    const correo = usernameInput.value.trim();
    const contraseña = passwordInput.value.trim();

    // Validacion basica para evitar enviar vacios al backend.
    if (!correo || !contraseña) {
        alert('Completa correo y contraseña.');
        return;
    }

    try {
        // Enviamos exactamente los campos esperados por el backend.
        const loginResponse = await apiRequest('/usuarios/login', {
            method: 'POST',
            body: JSON.stringify({ correo, contraseña })
        });

        // Guardamos una sesion simple en localStorage para proteger pantallas.
        // El backend puede devolver diferentes estructuras, por eso usamos fallbacks.
        const userFromApi = loginResponse?.usuario || loginResponse?.user || loginResponse || {};
        const currentUser = {
            id: userFromApi.id || userFromApi._id || null,
            username: userFromApi.nombre || userFromApi.username || correo,
            role: userFromApi.rol || userFromApi.role || 'Usuario',
            email: userFromApi.correo || correo
        };

        localStorage.setItem('sportCurrentUser', JSON.stringify(currentUser));
        window.location.href = 'dashboard.html';
    } catch (error) {
        showApiError(error, 'No fue posible iniciar sesion.');
    }
}

function initLoginForm() {
    const loginForm = document.getElementById('loginForm');
    if (!loginForm) return;
    loginForm.addEventListener('submit', validateLogin);

    const forgotLink = document.getElementById('forgotLink');
    if (forgotLink) {
        forgotLink.addEventListener('click', (e) => {
            e.preventDefault();
            toggleRecoveryModal();
        });
    }

    const recoverBtn = document.getElementById('recoverBtn');
    if (recoverBtn) {
        recoverBtn.addEventListener('click', recoverPassword);
    }

    const cancelBtn = document.getElementById('cancelBtn');
    if (cancelBtn) {
        cancelBtn.addEventListener('click', (e) => {
            e.preventDefault();
            toggleRecoveryModal();
        });
    }
}

function toggleRecoveryModal() {
    const modal = document.getElementById('recoveryModal');
    if (!modal) return;
    modal.style.display = modal.style.display === 'none' ? 'block' : 'none';
    document.getElementById('recoveryUsername').value = '';
    document.getElementById('recoveryMessage').textContent = '';
}

function recoverPassword() {
    const username = document.getElementById('recoveryUsername').value.trim();
    const message = document.getElementById('recoveryMessage');

    if (!username) {
        message.textContent = 'Ingresa tu usuario.';
        return;
    }

    // Este frontend no tiene endpoint de recuperacion en los ejemplos.
    // Dejamos una guia clara para estudiantes sin inventar logica insegura.
    message.textContent = 'Recuperacion no disponible en esta API. Contacta al administrador.';
}

function checkExistingSession() {
    const currentUser = localStorage.getItem('sportCurrentUser');
    if (currentUser) {
        window.location.href = 'dashboard.html';
    }
}

window.addEventListener('DOMContentLoaded', () => {
    checkExistingSession();
    initLoginForm();
});
