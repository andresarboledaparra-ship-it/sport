// Lee productos reales del backend con GET /productos.
async function getInventoryData() {
    const products = await apiRequest('/productos');
    return products.map(mapApiProductToView);
}

// Convierte la estructura de la API al formato que usa la vista actual.
function mapApiProductToView(product) {
    return {
        id: product.id || product._id,
        name: product.nombre || 'Sin nombre',
        category: product.categoria || 'Sin categoria',
        quantity: Number(product.stock || 0),
        price: Number(product.precio || 0)
    };
}

// Controla si el formulario de producto esta creando o editando.
let currentEditingProductId = null;

function getProductFormElements() {
    return {
        form: document.getElementById('productCrudForm'),
        title: document.getElementById('productFormTitle'),
        id: document.getElementById('productId'),
        name: document.getElementById('productName'),
        category: document.getElementById('productCategory'),
        quantity: document.getElementById('productQuantity'),
        price: document.getElementById('productPrice'),
        submitButton: document.getElementById('productSubmitButton'),
        cancelButton: document.getElementById('productCancelEdit')
    };
}

function resetProductForm() {
    const elements = getProductFormElements();
    if (!elements.form) return;

    currentEditingProductId = null;
    elements.id.value = '';
    elements.form.reset();
    elements.title.textContent = 'Crear producto';
    elements.submitButton.textContent = 'Crear producto';
    elements.cancelButton.classList.add('hidden');
}

function fillProductForm(product) {
    const elements = getProductFormElements();
    if (!elements.form) return;

    currentEditingProductId = product.id;
    elements.id.value = product.id;
    elements.name.value = product.name;
    elements.category.value = product.category;
    elements.quantity.value = product.quantity;
    elements.price.value = product.price;
    elements.title.textContent = 'Actualizar producto';
    elements.submitButton.textContent = 'Actualizar producto';
    elements.cancelButton.classList.remove('hidden');
    elements.name.focus();
}

function getCategoryCounts(data) {
    return data.reduce((acc, item) => {
        const key = item.category || 'Sin categoria';
        acc[key] = (acc[key] || 0) + Number(item.quantity);
        return acc;
    }, {});
}

function getInventoryTotals(data) {
    return {
        totalProducts: data.length,
        lowStock: data.filter(item => Number(item.quantity) <= 20).length
    };
}

function formatCurrency(value) {
    return '$' + Number(value).toLocaleString('es-ES');
}

// Construye tabla de inventario y conecta botones de editar/eliminar.
async function buildInventoryTable() {
    const inventory = await getInventoryData();
    const tbody = document.querySelector('#inventoryTableBody');
    if (!tbody) return;

    tbody.innerHTML = '';
    inventory.forEach(item => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${item.name}</td>
            <td>${item.category}</td>
            <td>${item.quantity}</td>
            <td>${formatCurrency(item.price)}</td>
            <td>
                <button class="btn-edit" data-id="${item.id}">Editar</button>
                <button class="btn-delete" data-id="${item.id}">Eliminar</button>
            </td>
        `;
        tbody.appendChild(row);
    });

    tbody.querySelectorAll('.btn-edit').forEach(button => {
        button.addEventListener('click', async () => {
            await editInventoryItem(button.dataset.id);
        });
    });

    tbody.querySelectorAll('.btn-delete').forEach(button => {
        button.addEventListener('click', async () => {
            await deleteInventoryItem(button.dataset.id);
        });
    });
}

// Carga datos al formulario para actualizar un producto.
async function editInventoryItem(productId) {
    if (!productId) return;

    try {
        const productResponse = await apiRequest(`/productos/${productId}`);
        const item = mapApiProductToView(productResponse);

        fillProductForm(item);
    } catch (error) {
        showApiError(error, 'No se pudo cargar el producto para editar.');
    }
}

// Elimina producto usando DELETE /productos/:id.
async function deleteInventoryItem(productId) {
    if (!productId) return;

    const confirmed = confirm('¿Eliminar este producto?');
    if (!confirmed) return;

    try {
        await apiRequest(`/productos/${productId}`, {
            method: 'DELETE'
        });

        await buildInventoryTable();
        await updateDashboardIfPresent();
    } catch (error) {
        showApiError(error, 'No se pudo eliminar el producto.');
    }
}

// Guarda desde formulario. Si hay ID -> actualiza. Si no hay ID -> crea.
async function submitProductForm(event) {
    event.preventDefault();

    const elements = getProductFormElements();
    const name = elements.name.value.trim();
    const category = elements.category.value.trim();
    const quantity = Number(elements.quantity.value);
    const price = Number(elements.price.value);

    if (!name) {
        alert('Ingresa el nombre del producto.');
        return;
    }

    if (!category) {
        alert('Ingresa la categoria del producto.');
        return;
    }

    if (Number.isNaN(quantity) || quantity < 0) {
        alert('Ingresa una cantidad valida.');
        return;
    }

    if (Number.isNaN(price) || price < 0) {
        alert('Ingresa un precio valido.');
        return;
    }

    const payload = {
        nombre: name,
        precio: price,
        stock: quantity,
        categoria: category
    };

    try {
        if (currentEditingProductId) {
            await apiRequest(`/productos/${currentEditingProductId}`, {
                method: 'PUT',
                body: JSON.stringify(payload)
            });
        } else {
            await apiRequest('/productos', {
                method: 'POST',
                body: JSON.stringify(payload)
            });
        }

        resetProductForm();
        await buildInventoryTable();
        await updateDashboardIfPresent();
    } catch (error) {
        showApiError(error, 'No se pudo guardar el producto.');
    }
}

let dashboardChart = null;
let reportBarChart = null;
let reportLineChart = null;

function getWeeklyInventoryTrend(data) {
    const totalQuantity = data.reduce((sum, item) => sum + Number(item.quantity), 0);
    const points = [0.75, 0.85, 0.9, 1, 0.95];
    return points.map(p => Math.round(totalQuantity * p));
}

// Refresca dashboard/reportes cuando hay cambios en productos.
async function updateDashboardIfPresent() {
    if (typeof updateDashboard === 'function') {
        await updateDashboard();
    }
    if (typeof updateReportsCharts === 'function') {
        await updateReportsCharts();
    }
}

// Actualiza tarjetas y grafica del dashboard con datos reales.
async function updateDashboard() {
    const inventory = await getInventoryData();
    const totals = getInventoryTotals(inventory);

    const totalProducts = document.querySelector('#totalProducts');
    const lowStock = document.querySelector('#lowStockCount');
    const activeUsers = document.querySelector('#activeUsersCount');

    if (totalProducts) totalProducts.textContent = totals.totalProducts;
    if (lowStock) lowStock.textContent = totals.lowStock;

    // Tambien mostramos usuarios activos consultando GET /usuarios.
    if (activeUsers) {
        try {
            const users = await apiRequest('/usuarios');
            activeUsers.textContent = users.filter(user => user.estado !== false).length;
        } catch {
            activeUsers.textContent = 'N/D';
        }
    }

    if (dashboardChart) {
        const categories = getCategoryCounts(inventory);
        dashboardChart.data.labels = Object.keys(categories);
        dashboardChart.data.datasets[0].data = Object.values(categories);
        dashboardChart.update();
    }
}

// Actualiza ambas graficas de la pantalla de reportes.
async function updateReportsCharts() {
    const inventory = await getInventoryData();

    if (reportBarChart) {
        const categories = getCategoryCounts(inventory);
        reportBarChart.data.labels = Object.keys(categories);
        reportBarChart.data.datasets[0].data = Object.values(categories);
        reportBarChart.update();
    }

    if (reportLineChart) {
        reportLineChart.data.datasets[0].data = getWeeklyInventoryTrend(inventory);
        reportLineChart.update();
    }
}

function initializeDashboardChart() {
    const chartCanvas = document.getElementById('inventoryChart');
    if (!chartCanvas) return;

    dashboardChart = new Chart(chartCanvas.getContext('2d'), {
        type: 'doughnut',
        data: {
            labels: [],
            datasets: [{
                data: [],
                backgroundColor: ['#007bff', '#28a745', '#fd7e14', '#6f42c1', '#17a2b8'],
                borderColor: '#ffffff',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { position: 'right', labels: { boxWidth: 12, padding: 16 } },
                title: { display: true, text: 'Resumen de inventario por categoria' }
            }
        }
    });
}

function initializeReportsCharts() {
    const barCanvas = document.getElementById('reportBarChart');
    const lineCanvas = document.getElementById('reportLineChart');
    if (!barCanvas || !lineCanvas) return;

    reportBarChart = new Chart(barCanvas.getContext('2d'), {
        type: 'bar',
        data: {
            labels: [],
            datasets: [{
                label: 'Productos por categoria',
                data: [],
                backgroundColor: ['#007bff', '#28a745', '#fd7e14', '#6f42c1', '#17a2b8'],
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { display: false },
                title: { display: false }
            },
            scales: {
                y: { beginAtZero: true }
            }
        }
    });

    reportLineChart = new Chart(lineCanvas.getContext('2d'), {
        type: 'line',
        data: {
            labels: ['Lun', 'Mar', 'Mie', 'Jue', 'Vie'],
            datasets: [{
                label: 'Ventas',
                data: [],
                borderColor: '#007bff',
                backgroundColor: 'rgba(0,123,255,0.12)',
                tension: 0.35,
                fill: true,
                pointRadius: 4,
                pointBackgroundColor: '#007bff'
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: { beginAtZero: true }
            }
        }
    });
}

function initializeInventoryPage() {
    const elements = getProductFormElements();
    if (elements.form) {
        elements.form.addEventListener('submit', submitProductForm);
        elements.cancelButton.addEventListener('click', resetProductForm);
    }

    resetProductForm();

    buildInventoryTable().catch(error => {
        showApiError(error, 'No se pudo cargar el inventario.');
    });

    const addButton = document.querySelector('#addProductButton');
    if (addButton) {
        addButton.addEventListener('click', () => {
            resetProductForm();
            const section = document.querySelector('.form-card');
            if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    }
}

function initializeReportsPage() {
    initializeReportsCharts();
    updateReportsCharts().catch(error => {
        showApiError(error, 'No se pudieron cargar los reportes.');
    });
}

function initializeDashboardPage() {
    initializeDashboardChart();
    updateDashboard().catch(error => {
        showApiError(error, 'No se pudo cargar el dashboard.');
    });
}

window.addEventListener('DOMContentLoaded', () => {
    const page = document.body.dataset.page;

    if (page === 'dashboard') {
        initializeDashboardPage();
    }

    if (page === 'inventory') {
        initializeInventoryPage();
    }

    if (page === 'reportes') {
        initializeReportsPage();
    }
});
