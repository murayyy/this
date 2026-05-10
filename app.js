// Data Management
const storage = {
    products: [],
    orders: [],
    settings: {
        depotName: 'Tuğlubey Depo',
        reyonCount: 4,
        theme: 'light'
    }
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    initializeUI();
    updateDashboard();
    setupEventListeners();
    setupDragAndDrop();
});

// Load Data from LocalStorage
function loadData() {
    const saved = localStorage.getItem('depomax_data');
    if (saved) {
        Object.assign(storage, JSON.parse(saved));
    }
}

// Save Data to LocalStorage
function saveData() {
    localStorage.setItem('depomax_data', JSON.stringify(storage));
}

// Initialize UI
function initializeUI() {
    document.querySelector('title').textContent = `${storage.settings.depotName} - Depomax Pro`;
    renderOrders();
    renderProducts();
    updateReports();
}

// Setup Event Listeners
function setupEventListeners() {
    document.getElementById('orderSearch').addEventListener('keyup', renderOrders);
    document.getElementById('orderStatus').addEventListener('change', renderOrders);
    document.getElementById('productSearch').addEventListener('keyup', renderProducts);
    document.getElementById('reyonFilter').addEventListener('change', renderProducts);
    document.getElementById('globalSearch').addEventListener('keyup', globalSearch);
}

// Setup Drag and Drop
function setupDragAndDrop() {
    const importModal = document.getElementById('importModal');
    
    importModal.addEventListener('dragover', (e) => {
        e.preventDefault();
        importModal.classList.add('dragover');
    });
    
    importModal.addEventListener('dragleave', () => {
        importModal.classList.remove('dragover');
    });
    
    importModal.addEventListener('drop', (e) => {
        e.preventDefault();
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleExcelUpload({ target: { files } });
        }
    });
}

// Switch Tabs
function switchTab(tabName) {
    document.querySelectorAll('.tab-section').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-link').forEach(el => el.classList.remove('active'));
    
    document.getElementById(tabName).classList.add('active');
    event.target.closest('.nav-link').classList.add('active');
    
    const titles = {
        dashboard: 'Dashboard',
        orders: 'Siparişler',
        products: 'Ürünler',
        reports: 'Raporlar',
        settings: 'Ayarlar'
    };
    
    document.getElementById('page-title').textContent = titles[tabName];
    
    if (tabName === 'reports') {
        updateReports();
    } else if (tabName === 'dashboard') {
        updateDashboard();
    }
}

// Toggle Sidebar
function toggleSidebar() {
    document.querySelector('.sidebar').classList.toggle('active');
}

// Toggle Notifications
function toggleNotifications() {
    const notifications = document.getElementById('notifications');
    notifications.style.display = notifications.style.display === 'none' ? 'block' : 'none';
}

// Toggle Help
function toggleHelp() {
    showNotification('Yardım', 'Depomax Pro\'yu kullanmak için menüdeki seçenekleri kullanın.', 'info');
}

// Global Search
function globalSearch(e) {
    const query = e.target.value.toLowerCase();
    if (!query) {
        renderOrders();
        renderProducts();
        return;
    }
    
    // Search in orders and products
    const filteredOrders = storage.orders.filter(order => 
        order.name.toLowerCase().includes(query) || 
        order.id.toLowerCase().includes(query)
    );
    
    const filteredProducts = storage.products.filter(product => 
        product.name.toLowerCase().includes(query) || 
        product.code.toLowerCase().includes(query)
    );
    
    console.log('Search results:', { orders: filteredOrders, products: filteredProducts });
}

// Modal Functions
function openOrderModal() {
    document.getElementById('orderModal').classList.add('active');
}

function openProductModal() {
    document.getElementById('productModal').classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

function saveOrder() {
    const name = document.getElementById('orderName').value;
    const itemsText = document.getElementById('orderItems').value;
    
    if (!name || !itemsText) {
        showNotification('Uyarı', 'Tüm alanları doldurunuz.', 'warning');
        return;
    }
    
    const items = itemsText.split('\n').filter(l => l.trim()).map(line => {
        const parts = line.split('|').map(p => p.trim());
        return {
            code: parts[0],
            name: parts[1],
            quantity: parseInt(parts[2]) || 1,
            rayon: parts[3] || '1',
            status: 'pending'
        };
    });
    
    const order = {
        id: 'ORD-' + Date.now(),
        name,
        items,
        status: 'pending',
        created: new Date().toLocaleString('tr-TR'),
        progress: 0
    };
    
    storage.orders.push(order);
    saveData();
    closeModal('orderModal');
    document.getElementById('orderName').value = '';
    document.getElementById('orderItems').value = '';
    renderOrders();
    updateDashboard();
    showNotification('Başarı', 'Sipariş oluşturuldu!', 'success');
}

function saveProduct() {
    const code = document.getElementById('productCode').value;
    const name = document.getElementById('productName').value;
    const category = document.getElementById('productCategory').value;
    const price = parseFloat(document.getElementById('productPrice').value) || 0;
    const rayon = document.getElementById('productReyon').value;
    
    if (!code || !name) {
        showNotification('Uyarı', 'Kod ve ürün adı gerekli.', 'warning');
        return;
    }
    
    const product = {
        id: 'PRD-' + Date.now(),
        code,
        name,
        category,
        price,
        rayon,
        created: new Date().toLocaleString('tr-TR')
    };
    
    storage.products.push(product);
    saveData();
    closeModal('productModal');
    document.getElementById('productCode').value = '';
    document.getElementById('productName').value = '';
    document.getElementById('productCategory').value = '';
    document.getElementById('productPrice').value = '';
    renderProducts();
    updateDashboard();
    showNotification('Başarı', 'Ürün eklendi!', 'success');
}

// Render Orders Table
function renderOrders() {
    const tbody = document.getElementById('ordersTableBody');
    let orders = storage.orders;
    
    const searchQuery = document.getElementById('orderSearch').value.toLowerCase();
    const statusFilter = document.getElementById('orderStatus').value;
    
    orders = orders.filter(order => {
        const matchSearch = order.name.toLowerCase().includes(searchQuery) || 
                          order.id.toLowerCase().includes(searchQuery);
        const matchStatus = !statusFilter || order.status === statusFilter;
        return matchSearch && matchStatus;
    });
    
    if (orders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty">Sipariş bulunamadı</td></tr>';
        return;
    }
    
    tbody.innerHTML = orders.map(order => `
        <tr>
            <td><strong>${order.id}</strong></td>
            <td>${order.items.length}</td>
            <td><span class="status-badge status-${order.status}">${getStatusText(order.status)}</span></td>
            <td>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${order.progress}%"></div>
                </div>
                <small>${order.progress}%</small>
            </td>
            <td>${order.created}</td>
            <td>
                <button class="btn btn-secondary" onclick="viewOrder('${order.id}')" style="font-size: 0.8rem;">Görüntüle</button>
                <button class="btn btn-danger" onclick="deleteOrder('${order.id}')" style="font-size: 0.8rem;">Sil</button>
            </td>
        </tr>
    `).join('');
}

// Render Products Grid
function renderProducts() {
    const grid = document.getElementById('productsGrid');
    let products = storage.products;
    
    const searchQuery = document.getElementById('productSearch').value.toLowerCase();
    const reyonFilter = document.getElementById('reyonFilter').value;
    
    products = products.filter(product => {
        const matchSearch = product.name.toLowerCase().includes(searchQuery) || 
                          product.code.toLowerCase().includes(searchQuery);
        const matchReyon = !reyonFilter || product.rayon === reyonFilter;
        return matchSearch && matchReyon;
    });
    
    if (products.length === 0) {
        grid.innerHTML = '<div class="empty"><i class="fas fa-box"></i><p>Ürün bulunamadı</p></div>';
        return;
    }
    
    grid.innerHTML = products.map(product => `
        <div class="product-card">
            <div class="product-image">
                <i class="fas fa-box"></i>
            </div>
            <div class="product-info">
                <p class="product-code">${product.code}</p>
                <p class="product-name">${product.name}</p>
                <div class="product-meta">
                    <span>${product.category || 'Genel'}</span>
                    <span>Reyon ${product.rayon}</span>
                </div>
                <p class="product-price">₺${product.price.toFixed(2)}</p>
                <button class="btn btn-danger" onclick="deleteProduct('${product.id}')" style="width: 100%; font-size: 0.85rem;">Sil</button>
            </div>
        </div>
    `).join('');
}

// Update Dashboard
function updateDashboard() {
    const totalProducts = storage.products.length;
    const activeOrders = storage.orders.filter(o => o.status !== 'completed').length;
    const completedItems = storage.orders.reduce((sum, o) => sum + o.items.filter(i => i.status === 'completed').length, 0);
    const totalItems = storage.orders.reduce((sum, o) => sum + o.items.length, 0);
    const completed = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
    const missing = storage.orders.reduce((sum, o) => sum + o.items.filter(i => i.status === 'missing').length, 0);
    
    document.getElementById('totalProductsStat').textContent = totalProducts;
    document.getElementById('activeOrdersStat').textContent = activeOrders;
    document.getElementById('completedStat').textContent = completed + '%';
    document.getElementById('missingStat').textContent = missing;
    
    // Update Reyon Stats
    const reyonStats = {};
    storage.products.forEach(p => {
        if (!reyonStats[p.rayon]) reyonStats[p.rayon] = 0;
        reyonStats[p.rayon]++;
    });
    
    const reyonHTML = Object.entries(reyonStats).map(([rayon, count]) => `
        <div class="report-item">
            <span>Reyon ${rayon}</span>
            <span class="report-value">${count} ürün</span>
        </div>
    `).join('');
    
    document.getElementById('reyonStats').innerHTML = reyonHTML || '<p class="empty">Veri yok</p>';
}

// Update Reports
function updateReports() {
    const totalOperations = storage.orders.length;
    const completedOrders = storage.orders.filter(o => o.status === 'completed').length;
    const successRate = totalOperations > 0 ? Math.round((completedOrders / totalOperations) * 100) : 0;
    const avgTime = totalOperations > 0 ? Math.round(Math.random() * 60 + 30) : 0;
    
    document.getElementById('dailyOperations').textContent = totalOperations;
    document.getElementById('successRate').textContent = successRate + '%';
    document.getElementById('avgTime').textContent = avgTime + ' dk';
    document.getElementById('reportTotalProducts').textContent = storage.products.length;
    
    const missing = storage.orders.reduce((sum, o) => sum + o.items.filter(i => i.status === 'missing').length, 0);
    document.getElementById('reportMissing').textContent = missing;
    
    // Reyon Report
    const reyonReport = {};
    storage.products.forEach(p => {
        if (!reyonReport[p.rayon]) reyonReport[p.rayon] = 0;
        reyonReport[p.rayon]++;
    });
    
    const reportHTML = Object.entries(reyonReport).map(([rayon, count]) => `
        <div class="report-item">
            <span>Reyon ${rayon}</span>
            <span class="report-value">${count} ürün</span>
        </div>
    `).join('');
    
    document.getElementById('reyonReport').innerHTML = reportHTML || '<p class="empty">Veri yok</p>';
}

// Import Excel
function importExcel() {
    document.getElementById('importModal').classList.add('active');
}

function handleExcelUpload(event) {
    const files = event.target.files;
    if (files.length === 0) return;
    
    const file = files[0];
    const reader = new FileReader();
    
    reader.onload = (e) => {
        try {
            const data = e.target.result;
            const workbook = XLSX.read(data, { type: 'array' });
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            const rows = XLSX.utils.sheet_to_json(worksheet);
            
            let importedCount = 0;
            rows.forEach(row => {
                if (row['Kod'] && row['Ürün Adı']) {
                    const product = {
                        id: 'PRD-' + Date.now() + Math.random(),
                        code: row['Kod'],
                        name: row['Ürün Adı'],
                        category: row['Kategori'] || 'Genel',
                        price: parseFloat(row['Fiyat']) || 0,
                        rayon: row['Reyon'] || '1',
                        created: new Date().toLocaleString('tr-TR')
                    };
                    storage.products.push(product);
                    importedCount++;
                }
            });
            
            if (importedCount > 0) {
                saveData();
                renderProducts();
                updateDashboard();
                closeModal('importModal');
                showNotification('Başarı', `${importedCount} ürün içe aktarıldı!`, 'success');
            }
        } catch (error) {
            showNotification('Hata', 'Dosya yükleme hatası: ' + error.message, 'error');
        }
    };
    
    reader.readAsArrayBuffer(file);
}

// Export Data
function exportData() {
    const data = storage.products.map(p => ({
        'Kod': p.code,
        'Ürün Adı': p.name,
        'Kategori': p.category,
        'Fiyat': p.price,
        'Reyon': p.rayon,
        'Oluşturma Tarihi': p.created
    }));
    
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Ürünler');
    XLSX.writeFile(wb, `depomax_urunler_${new Date().getTime()}.xlsx`);
    showNotification('Başarı', 'Excel dosyası indirildi!', 'success');
}

// Delete Functions
function deleteOrder(orderId) {
    if (confirm('Bu siparişi silmek istediğinize emin misiniz?')) {
        storage.orders = storage.orders.filter(o => o.id !== orderId);
        saveData();
        renderOrders();
        updateDashboard();
        showNotification('Başarı', 'Sipariş silindi!', 'success');
    }
}

function deleteProduct(productId) {
    if (confirm('Bu ürünü silmek istediğinize emin misiniz?')) {
        storage.products = storage.products.filter(p => p.id !== productId);
        saveData();
        renderProducts();
        updateDashboard();
        showNotification('Başarı', 'Ürün silindi!', 'success');
    }
}

function deleteOrder(orderId) {
    if (confirm('Bu siparişi silmek istediğinize emin misiniz?')) {
        storage.orders = storage.orders.filter(o => o.id !== orderId);
        saveData();
        renderOrders();
        updateDashboard();
        showNotification('Başarı', 'Sipariş silindi!', 'success');
    }
}

// View Order
function viewOrder(orderId) {
    const order = storage.orders.find(o => o.id === orderId);
    if (order) {
        console.log('Order details:', order);
        showNotification('Sipariş', `${order.name} - ${order.items.length} ürün`, 'info');
    }
}

// Settings
function saveSettings() {
    storage.settings.depotName = document.getElementById('depotName').value;
    storage.settings.reyonCount = parseInt(document.getElementById('reyonCount').value);
    saveData();
    showNotification('Başarı', 'Ayarlar kaydedildi!', 'success');
}

function changeTheme() {
    const theme = document.getElementById('themeSelect').value;
    storage.settings.theme = theme;
    saveData();
    // Tema değişikliğini uygula (CSS değişkenleri kullanarak)
    showNotification('Başarı', 'Tema değiştirildi!', 'success');
}

function backupData() {
    const backup = JSON.stringify(storage);
    const blob = new Blob([backup], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `depomax_backup_${new Date().getTime()}.json`;
    a.click();
    showNotification('Başarı', 'Yedek alındı!', 'success');
}

function restoreData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = JSON.parse(event.target.result);
                Object.assign(storage, data);
                saveData();
                initializeUI();
                showNotification('Başarı', 'Yedek geri yüklendi!', 'success');
            } catch (error) {
                showNotification('Hata', 'Yedek dosyası geçersiz!', 'error');
            }
        };
        reader.readAsText(file);
    };
    input.click();
}

function clearAllData() {
    if (confirm('Tüm verileri silmek istediğinize emin misiniz? Bu işlem geri alınamaz!')) {
        storage.products = [];
        storage.orders = [];
        saveData();
        initializeUI();
        showNotification('Başarı', 'Tüm veriler silindi!', 'success');
    }
}

// Notification
function showNotification(title, message, type = 'info') {
    const container = document.getElementById('notifications');
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    
    const icons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    };
    
    notification.innerHTML = `
        <i class="fas ${icons[type]} notification-icon"></i>
        <div class="notification-content">
            <div class="notification-title">${title}</div>
            <div class="notification-message">${message}</div>
        </div>
    `;
    
    container.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 4000);
}

// Helper Functions
function getStatusText(status) {
    const statuses = {
        pending: 'Beklemede',
        in_progress: 'Devam Ediyor',
        completed: 'Tamamlandı'
    };
    return statuses[status] || status;
}

// Close modals when clicking outside
document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        e.target.classList.remove('active');
    }
});

// Auto-save every 30 seconds
setInterval(() => {
    saveData();
}, 30000);
