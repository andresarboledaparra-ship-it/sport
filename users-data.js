// Cargamos usuarios desde el backend con GET /usuarios.
async function getUsersData() {
    return apiRequest('/usuarios');
}

// Convierte el objeto del backend al formato que usa la tabla HTML.
function mapApiUserToView(user) {
    return {
        id: user.id || user._id,
        name: user.nombre || 'Sin nombre',
        email: user.correo || 'Sin correo',
        role: user.rol || 'Usuario',
        age: Number(user.edad || 18),
        status: Boolean(user.estado)
    };
}

// Guarda si el formulario esta en modo crear o modo editar.
let currentEditingUserId = null;

function getUserFormElements() {
    return {
        form: document.getElementById('userCrudForm'),
        title: document.getElementById('userFormTitle'),
        id: document.getElementById('userId'),
        name: document.getElementById('userName'),
        email: document.getElementById('userEmail'),
        role: document.getElementById('userRole'),
        age: document.getElementById('userAge'),
        status: document.getElementById('userStatus'),
        password: document.getElementById('userPassword'),
        submitButton: document.getElementById('userSubmitButton'),
        cancelButton: document.getElementById('userCancelEdit')
    };
}

function resetUserForm() {
    const elements = getUserFormElements();
    if (!elements.form) return;

    currentEditingUserId = null;
    elements.id.value = '';
    elements.form.reset();
    elements.role.value = 'Usuario';
    elements.status.value = 'true';
    elements.title.textContent = 'Crear usuario';
    elements.submitButton.textContent = 'Crear usuario';
    elements.cancelButton.classList.add('hidden');
}

function fillUserForm(user) {
    const elements = getUserFormElements();
    if (!elements.form) return;

    currentEditingUserId = user.id;
    elements.id.value = user.id;
    elements.name.value = user.name;
    elements.email.value = user.email;
    elements.role.value = user.role || 'Usuario';
    elements.age.value = user.age;
    elements.status.value = String(user.status);
    // Para evitar enviar vacio en PUT, dejamos un valor por defecto editable.
    elements.password.value = 'temporal123';
    elements.title.textContent = 'Actualizar usuario';
    elements.submitButton.textContent = 'Actualizar usuario';
    elements.cancelButton.classList.remove('hidden');
    elements.name.focus();
}

// Renderiza la tabla y deja los botones listos para editar/eliminar.
async function buildUsersTable() {
    const users = (await getUsersData()).map(mapApiUserToView);
    const tbody = document.querySelector('#usersTableBody');
    if (!tbody) return;

    tbody.innerHTML = '';
    users.forEach(user => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${user.name}</td>
            <td>${user.email}</td>
            <td>${user.role}</td>
            <td>
                <button class="btn-edit" data-id="${user.id}">Editar</button>
                <button class="btn-delete" data-id="${user.id}">Eliminar</button>
            </td>
        `;
        tbody.appendChild(row);
    });

    tbody.querySelectorAll('.btn-edit').forEach(button => {
        button.addEventListener('click', async () => {
            await editUser(button.dataset.id);
        });
    });

    tbody.querySelectorAll('.btn-delete').forEach(button => {
        button.addEventListener('click', async () => {
            await deleteUser(button.dataset.id);
        });
    });
}

// Carga datos al formulario para actualizar un usuario.
async function editUser(userId) {
    if (!userId) return;

    try {
        const userResponse = await apiRequest(`/usuarios/${userId}`);
        const user = mapApiUserToView(userResponse);

        fillUserForm(user);
    } catch (error) {
        showApiError(error, 'No se pudo cargar el usuario para editar.');
    }
}

// Guarda desde formulario. Si hay ID -> actualiza. Si no hay ID -> crea.
async function submitUserForm(event) {
    event.preventDefault();

    const elements = getUserFormElements();
    const name = elements.name.value.trim();
    const email = elements.email.value.trim();
    const role = elements.role.value;
    const ageValue = Number(elements.age.value);
    const statusValue = elements.status.value === 'true';
    const password = elements.password.value.trim();

    if (!name) {
        alert('Ingresa un nombre.');
        return;
    }

    if (!validateEmail(email)) {
        alert('Ingresa un email valido.');
        return;
    }

    if (Number.isNaN(ageValue) || ageValue <= 0) {
        alert('Ingresa una edad valida.');
        return;
    }

    if (!password) {
        alert('Ingresa una contraseña.');
        return;
    }

    const payload = {
        nombre: name,
        correo: email,
        edad: ageValue,
        rol: role || 'Usuario',
        estado: statusValue,
        contraseña: password
    };

    try {
        if (currentEditingUserId) {
            await apiRequest(`/usuarios/${currentEditingUserId}`, {
                method: 'PUT',
                body: JSON.stringify(payload)
            });
        } else {
            await apiRequest('/usuarios', {
                method: 'POST',
                body: JSON.stringify(payload)
            });
        }

        resetUserForm();
        await buildUsersTable();
    } catch (error) {
        showApiError(error, 'No se pudo guardar el usuario.');
    }
}

// Elimina usuario con DELETE /usuarios/:id.
async function deleteUser(userId) {
    if (!userId) return;

    const confirmed = confirm('¿Eliminar este usuario?');
    if (!confirmed) return;

    try {
        await apiRequest(`/usuarios/${userId}`, {
            method: 'DELETE'
        });

        await buildUsersTable();
    } catch (error) {
        showApiError(error, 'No se pudo eliminar el usuario.');
    }
}

function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function initializeUsersPage() {
    // Se carga la tabla al entrar a la pagina.
    buildUsersTable().catch(error => {
        showApiError(error, 'No se pudieron cargar los usuarios.');
    });

    const elements = getUserFormElements();
    if (elements.form) {
        elements.form.addEventListener('submit', submitUserForm);
        elements.cancelButton.addEventListener('click', resetUserForm);
    }

    resetUserForm();

    const addButton = document.querySelector('#addUserButton');
    if (addButton) {
        addButton.addEventListener('click', () => {
            resetUserForm();
            const section = document.querySelector('.form-card');
            if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    }
}

window.addEventListener('DOMContentLoaded', () => {
    if (document.body.dataset.page === 'usuarios') {
        initializeUsersPage();
    }
});
