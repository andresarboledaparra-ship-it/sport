// URL base del backend que ya esta corriendo localmente.
const API_BASE_URL = 'http://localhost:8080/api';

// Esta funcion convierte respuestas HTTP no exitosas en errores claros.
// Asi evitamos repetir la misma validacion en cada archivo.
async function apiRequest(path, options = {}) {
    const response = await fetch(`${API_BASE_URL}${path}`, {
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        },
        ...options
    });

    // Intentamos leer JSON siempre. Si no hay cuerpo valido, usamos null.
    let data = null;
    try {
        data = await response.json();
    } catch {
        data = null;
    }

    // Si el backend responde error (400, 404, 500, etc.), lanzamos excepcion.
    if (!response.ok) {
        const message = data?.message || data?.error || `Error HTTP ${response.status}`;
        throw new Error(message);
    }

    return data;
}

// Funcion auxiliar para mostrar errores de forma uniforme.
function showApiError(error, fallbackMessage) {
    const message = error?.message || fallbackMessage;
    alert(message);
}
