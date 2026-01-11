// Admin Dashboard JavaScript
let currentUser = null;
let allBookings = [];
let mechanics = [];
let inventory = [];

const API_BASE = '/Garagemanagementsystem/backend';

document.addEventListener('DOMContentLoaded', function () {
    // 1. Authentication Check
    const userSession = sessionStorage.getItem('currentUser');
    if (!userSession) {
        window.location.href = 'login.html';
        return;
    }

    currentUser = JSON.parse(userSession);

    // Debug: Log current user to check authentication
    console.log('Admin Dashboard - Current User:', currentUser);

    // Check if user is admin(check multiple field variations)
    const userType = (currentUser.type || currentUser.accountType || currentUser.role || '').toLowerCase();
    console.log('User type detected:', userType);

    if (userType !== 'admin') {
        console.error('Access denied. User type:', userType);
        window.alert('Access denied. Adminaccess required.'); // Use window.alert
        sessionStorage.removeItem('currentUser');
        window.location.href = 'login.html';
        return;
    }

    // Display welcome message - try both camelCase and snake_case
    const firstName = currentUser.firstName || currentUser.first_name || 'Admin';
    document.getElementById('userName').textContent = `Welcome back, ${firstName}`;

    // 2. Load and Update Data
    loadAllData();
    renderProfile(); // <--- ADDED: Initial profile render

    // 3. Setup Forms and Modals
    setupForms();

    // 4. Dynamic Dashboard Setup
    setupDynamicDashboard();
});

// --- PROFILE RENDERING FUNCTION ---
function renderProfile() {
    const details = currentUser;
    const firstName = details.first_name || details.firstName || 'N/A';
    const lastName = details.last_name || details.lastName || 'N/A';
    const staffId = details.staff_id || details.id || 'N/A';

    document.getElementById('profileName').textContent = `${firstName} ${lastName}`;
    document.getElementById('profileStaffId').textContent = staffId;
    document.getElementById('profileEmail').textContent = details.email || 'N/A';
    document.getElementById('profileRole').textContent = details.role || 'admin';
    document.getElementById('profilePhone').textContent = details.phone || 'N/A';

    // Update mechanic count (will be updated again after loadMechanics)
    document.getElementById('profileMechanicCount').textContent = mechanics.length;
}

// --- DYNAMIC DASHBOARD SETUP ---
function setupDynamicDashboard() {
    document.querySelectorAll('.dashboard-content-section').forEach(section => {
        section.style.display = 'none';
    });

    handleRouteChange();
    window.addEventListener('hashchange', handleRouteChange);

    document.querySelector('.sidebar-menu').addEventListener('click', function (e) {
        if (e.target.tagName === 'A') {
            e.preventDefault();
            const hash = e.target.getAttribute('href');
            window.location.hash = hash;
        }
    });
}

function handleRouteChange() {
    let hash = window.location.hash || '#dashboard';

    document.querySelectorAll('.dashboard-content-section').forEach(section => {
        section.style.display = 'none';
    });

    document.querySelectorAll('.sidebar-menu a').forEach(link => {
        link.classList.remove('active');
    });

    const targetSection = document.querySelector(hash);
    if (targetSection) {
        targetSection.style.display = 'block';
    }

    const activeLink = document.querySelector(`.sidebar-menu a[href="${hash}"]`);
    if (activeLink) {
        activeLink.classList.add('active');
    }
}

// --- DATA LOADING FUNCTIONS ---

function loadAllData() {
    loadBookings();
    loadMechanics();
    loadInventory();
}

function loadBookings() {
    console.log('Loading bookings...');
    fetch(`${API_BASE}/bookings.php`)
        .then(response => {
            console.log('Bookings response status:', response.status);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            return response.json();
        })
        .then(data => {
            console.log('Bookings loaded:', data.length, 'bookings');
            allBookings = data;
            renderBookingsTable();
            updateStats();
        })
        .catch(error => {
            console.error('Error loading bookings:', error);
            window.alert('Error loading bookings: ' + error.message); // Use window.alert
            allBookings = [];
            renderBookingsTable();
        });
}

function loadMechanics() {
    console.log('Loading mechanics...');
    fetch(`${API_BASE}/staff.php`)
        .then(response => {
            console.log('Staff response status:', response.status);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            return response.json();
        })
        .then(data => {
            console.log('Staff loaded:', data);
            // Filter only mechanics (not managers/admins)
            mechanics = data.filter(staff => staff.role && staff.role.toLowerCase() === 'mechanic');
            console.log('Mechanics filtered:', mechanics.length);
            renderMechanicsTable();
            updateMechanicSelect();
            renderProfile(); // <--- UPDATED: Re-render profile to show correct count
        })
        .catch(error => {
            console.error('Error loading mechanics:', error);
            window.alert('Error loading mechanics: ' + error.message); // Use window.alert
            mechanics = [];
            renderMechanicsTable();
        });
}

function loadInventory() {
    fetch(`${API_BASE}/inventory.php`)
        .then(response => response.json())
        .then(data => {
            inventory = data;
            renderInventoryTable();
            checkLowStock();
            updateStats();
        })
        .catch(error => {
            console.error('Error loading inventory:', error);
            inventory = [];
            renderInventoryTable();
        });
}

function updateStats() {
    // Update dashboard stats - using actual element IDs from HTML
    const totalBookings = allBookings.length;
    // Count bookings that are "In Progress" or "Ready for Review"
    const activeJobs = allBookings.filter(b => b.status === 'In Progress' || b.status === 'Ready for Review').length;

    const newBookingsToday = allBookings.filter(b => {
        const today = new Date().toISOString().split('T')[0];
        // Assuming booking_date is YYYY-MM-DD format
        return b.booking_date && b.booking_date.startsWith(today);
    }).length;


    // Update elements if they exist (defensive programming)
    const activeJobsEl = document.getElementById('activeJobsCount');
    if (activeJobsEl) activeJobsEl.textContent = activeJobs;

    const newBookingsEl = document.getElementById('newBookingsToday');
    if (newBookingsEl) newBookingsEl.textContent = newBookingsToday;

    const mechanicsOnlineEl = document.getElementById('mechanicsOnline');
    if (mechanicsOnlineEl) mechanicsOnlineEl.textContent = `${mechanics.length}/${mechanics.length}`;

    // Total customers - we'll need to fetch this separately
    fetch(`${API_BASE}/customers.php`)
        .then(response => response.json())
        .then(data => {
            const totalCustomersEl = document.getElementById('totalCustomers');
            if (totalCustomersEl) totalCustomersEl.textContent = data.length;
        })
        .catch(error => {
            console.error('Error loading customers:', error);
        });
}

function checkLowStock() {
    const lowStockItems = inventory.filter(item =>
        parseInt(item.stock_quantity) <= parseInt(item.low_stock_threshold || 5)
    );

    if (lowStockItems.length > 0) {
        // Display alert on dashboard
        const alertDiv = document.createElement('div');
        alertDiv.className = 'alert alert-warning';
        alertDiv.innerHTML = `
            <strong>⚠️ Low Stock Alert!</strong> 
            ${lowStockItems.length} item(s) are running low: 
            ${lowStockItems.map(item => item.part_name).join(', ')}
        `;

        const dashboardSection = document.querySelector('#dashboard');
        if (dashboardSection && !dashboardSection.querySelector('.alert-warning')) {
            dashboardSection.insertBefore(alertDiv, dashboardSection.firstChild);
        }
    }
}

// --- RENDERING FUNCTIONS ---

function renderBookingsTable() {
    // The HTML has 'allBookingsTable' for the main bookings section
    const allBookingsTbody = document.getElementById('allBookingsTable');
    const unassignedBookingsTbody = document.getElementById('unassignedBookingsTable');
    if (!allBookingsTbody || !unassignedBookingsTbody) {
        console.warn('One or both bookings tables not found.');
        return;
    }

    if (allBookings.length === 0) {
        allBookingsTbody.innerHTML = '<tr><td colspan="7" class="no-data">No service bookings yet.</td></tr>';
        unassignedBookingsTbody.innerHTML = '<tr><td colspan="6" class="no-data">No bookings currently require assignment.</td></tr>';
        return;
    }

    const unassigned = allBookings.filter(b => !b.staff_id || b.staff_id == null);

    allBookingsTbody.innerHTML = allBookings.map(booking => {
        const mechanicName = booking.first_name && booking.last_name
            ? `${booking.first_name} ${booking.last_name}`
            : 'Unassigned';

        const customerName = booking.customer_first_name && booking.customer_last_name
            ? `${booking.customer_first_name} ${booking.customer_last_name}`
            : 'Unknown';

        const statusClass = booking.status.toLowerCase().replace(' ', '-');
        let statusTag = `<span class="status status-${statusClass}">${booking.status.toUpperCase()}</span>`;

        let actionButton;
        // Use 'In Progress' status check instead of just staff_id presence for button text
        if (booking.status === 'Scheduled' || booking.staff_id === null) {
            actionButton = `<button class="action-btn view" onclick="showAssignMechanicModal(${booking.booking_id})">Assign</button>`;
        } else {
            actionButton = `<button class="action-btn edit" onclick="showAssignMechanicModal(${booking.booking_id})">Re-Assign</button>`;
        }

        return `
            <tr>
                <td>${booking.booking_id}</td>
                <td>${booking.make || 'N/A'} ${booking.model || ''} (${booking.license_plate || 'N/A'})</td>
                <td>${booking.service_name || 'General Service'}</td>
                <td>${mechanicName}</td>
                <td>${statusTag}</td>
                <td>Normal</td>
                <td>${actionButton}</td>
            </tr>
        `;
    }).join('');

    // Render Unassigned Table
    if (unassigned.length === 0) {
        unassignedBookingsTbody.innerHTML = '<tr><td colspan="6" class="no-data">No bookings currently require assignment.</td></tr>';
    } else {
        unassignedBookingsTbody.innerHTML = unassigned.map(booking => {
            const customerName = booking.customer_first_name && booking.customer_last_name
                ? `${booking.customer_first_name} ${booking.customer_last_name}`
                : 'Unknown';

            return `
                <tr>
                    <td>${booking.booking_id}</td>
                    <td>${customerName}</td>
                    <td>${booking.make || 'N/A'} ${booking.model || ''} (${booking.license_plate || 'N/A'})</td>
                    <td>${booking.service_name || 'General Service'}</td>
                    <td>${new Date(booking.booking_date).toLocaleDateString()}</td>
                    <td><button class="action-btn view" onclick="showAssignMechanicModal(${booking.booking_id})">Assign</button></td>
                </tr>
            `;
        }).join('');
    }
}

function renderMechanicsTable() {
    // HTML has 'mechanicsRosterTable'
    const tbody = document.getElementById('mechanicsRosterTable');
    if (!tbody) {
        console.warn('Mechanics table not found (mechanicsRosterTable)');
        return;
    }

    if (mechanics.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="no-data">No mechanics registered.</td></tr>';
        return;
    }

    tbody.innerHTML = mechanics.map(mechanic => {
        // Calculate jobs assigned
        const assignedCount = allBookings.filter(b => b.staff_id == mechanic.staff_id).length;

        return `
            <tr>
                <td>${mechanic.first_name} ${mechanic.last_name}</td>
                <td>${mechanic.staff_id}</td>
                <td>General</td>
                <td><span class="mechanic-status status-online">Active</span></td>
                <td>${assignedCount}</td>
                <td>
                    <button class="action-btn delete" onclick="deleteMechanic(${mechanic.staff_id})">Delete</button>
                </td>
            </tr>
        `;
    }).join('');
}

function renderInventoryTable() {
    const tbody = document.getElementById('inventoryTableBody');
    if (!tbody) {
        console.warn('Inventory table body not found (inventoryTableBody)');
        return;
    }

    if (inventory.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="no-data">Inventory is empty.</td></tr>';
        return;
    }

    tbody.innerHTML = inventory.map(part => {
        const isLowStock = parseInt(part.stock_quantity) <= parseInt(part.low_stock_threshold || 5);
        const rowClass = isLowStock ? 'class="low-stock-row"' : '';

        return `
            <tr ${rowClass}>
                <td>${part.part_id}</td>
                <td>${part.part_name}${isLowStock ? ' ⚠️' : ''}</td>
                <td>${part.part_number || 'N/A'}</td>
                <td>${part.stock_quantity}</td>
                <td>KES ${parseFloat(part.unit_price).toFixed(2)}</td>
                <td>
                    <button class="action-btn edit" onclick="showUpdateInventoryModal(${part.part_id})">Update</button>
                    <button class="action-btn delete" onclick="deleteInventoryItem(${part.part_id})">Delete</button>
                </td>
            </tr>
        `;
    }).join('');
}

function updateMechanicSelect() {
    const select = document.getElementById('mechanicSelect');
    if (!select) return;

    select.innerHTML = '<option value="">Choose a Mechanic</option>';
    mechanics.forEach(mechanic => {
        select.innerHTML += `<option value="${mechanic.staff_id}">
            ${mechanic.first_name} ${mechanic.last_name} (ID: ${mechanic.staff_id})
        </option>`;
    });
}

// --- FORM & MODAL HANDLERS ---

function setupForms() {
    setupAddMechanicForm();
    setupAddPartForm();
    setupAssignMechanicForm();
    // Add logic for reviewJobForm submission if needed
}

function setupAddMechanicForm() {
    const form = document.getElementById('addMechanicForm');
    if (!form) return;

    form.addEventListener('submit', function (e) {
        e.preventDefault();

        // HTML has different field IDs: mechName, mechEmail, mechSpecialization
        const fullName = document.getElementById('mechName')?.value.trim() || '';
        const nameParts = fullName.split(' ');
        const firstName = nameParts[0] || '';
        const lastName = nameParts.slice(1).join(' ') || nameParts[0] || '';

        const mechanicData = {
            first_name: firstName,
            last_name: lastName,
            email: document.getElementById('mechEmail').value.trim(),
            password: 'Mechanic@123', // Default password
            phone: document.getElementById('mechPhone')?.value.trim() || '',
            role: 'Mechanic'
        };

        console.log('Creating mechanic:', mechanicData);

        fetch(`${API_BASE}/staff.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(mechanicData)
        })
            .then(response => {
                console.log('Mechanic creation response status:', response.status);
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
                // Clone response to read as text first for debugging
                return response.clone().text().then(text => {
                    console.log('Raw mechanic response:', text);
                    try {
                        return JSON.parse(text);
                    } catch (e) {
                        console.error('JSON Parse Error:', e);
                        console.error('Response was:', text);
                        throw new Error('Server returned invalid JSON. Check console for details.');
                    }
                });
            })
            .then(data => {
                console.log('Mechanic creation result:', data);
                if (data.success) {
                    closeModal('addMechanicModal');
                    form.reset();
                    loadMechanics();
                    window.alert(`Mechanic ${mechanicData.first_name} ${mechanicData.last_name} added successfully.`);
                } else {
                    window.alert('Error: ' + (data.message || 'Unable to add mechanic'));
                }
            })
            .catch(error => {
                console.error('Error adding mechanic:', error);
                window.alert('Error adding mechanic: ' + error.message);
            });
    });
}

function setupAddPartForm() {
    const form = document.getElementById('addPartForm');
    if (!form) return;

    form.addEventListener('submit', function (e) {
        e.preventDefault();

        const partData = {
            part_name: document.getElementById('partName').value.trim(),
            part_number: document.getElementById('partNumber')?.value.trim() || null,
            stock_quantity: parseInt(document.getElementById('partQuantity').value),
            unit_price: parseFloat(document.getElementById('partPrice').value),
            low_stock_threshold: parseInt(document.getElementById('lowStockThreshold')?.value || 5)
        };

        fetch(`${API_BASE}/inventory.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(partData)
        })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    closeModal('addPartModal');
                    form.reset();
                    loadInventory();
                    window.alert('Part added to inventory successfully.');
                } else {
                    window.alert('Error: ' + (data.message || 'Unable to add part'));
                }
            })
            .catch(error => {
                console.error('Error adding part:', error);
                window.alert('Error adding part. Please try again.');
            });
    });
}

function setupAssignMechanicForm() {
    const form = document.getElementById('assignMechanicForm');
    if (!form) return;

    form.addEventListener('submit', function (e) {
        e.preventDefault();

        const bookingId = document.getElementById('assignBookingId').value;
        const staffId = document.getElementById('mechanicSelect').value;

        if (!staffId) {
            window.alert('Please select a mechanic.');
            return;
        }

        const updateData = {
            booking_id: bookingId,
            staff_id: staffId,
            status: 'In Progress' // Setting to In Progress on assignment
        };

        fetch(`${API_BASE}/bookings.php`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updateData)
        })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    closeModal('assignMechanicModal');
                    loadBookings();
                    window.alert(`Booking ${bookingId} assigned successfully.`);
                } else {
                    window.alert('Error: ' + (data.message || 'Unable to assign mechanic'));
                }
            })
            .catch(error => {
                console.error('Error assigning mechanic:', error);
                window.alert('Error assigning mechanic. Please try again.');
            });
    });
}

// --- MODAL & ACTION FUNCTIONS ---

window.showAssignMechanicModal = function (bookingId) {
    const booking = allBookings.find(b => b.booking_id == bookingId);
    if (!booking) {
        window.alert('Booking not found.');
        return;
    }

    document.getElementById('assignBookingId').value = booking.booking_id;
    document.getElementById('modalBookingId').textContent = booking.booking_id;
    document.getElementById('modalServiceType').textContent = booking.service_name || 'General Service';

    // Pre-select current mechanic if assigned
    const mechanicSelect = document.getElementById('mechanicSelect');
    if (booking.staff_id) {
        mechanicSelect.value = booking.staff_id;
    } else {
        mechanicSelect.value = '';
    }

    document.getElementById('assignMechanicModal').style.display = 'flex';
}

window.showAddMechanicModal = function () {
    document.getElementById('addMechanicModal').style.display = 'flex';
}

window.showAddPartModal = function () {
    document.getElementById('addPartModal').style.display = 'flex';
}

window.closeModal = function (modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
    }
}

window.deleteMechanic = function (staffId) {
    // Replaced confirm() with window.confirm()
    if (!window.confirm('Are you sure you want to delete this mechanic? This action cannot be undone.')) {
        return;
    }

    fetch(`${API_BASE}/staff.php?staff_id=${staffId}`, {
        method: 'DELETE'
    })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                loadMechanics();
                loadBookings(); // Reload in case any bookings were affected
                window.alert('Mechanic deleted successfully.');
            } else {
                window.alert('Error: ' + (data.message || 'Unable to delete mechanic'));
            }
        })
        .catch(error => {
            console.error('Error deleting mechanic:', error);
            window.alert('Error deleting mechanic. Please try again.');
        });
}

window.showUpdateInventoryModal = function (partId) {
    const part = inventory.find(p => p.part_id == partId);
    if (!part) {
        window.alert('Part not found.');
        return;
    }

    const newQuantity = window.prompt(`Update stock quantity for "${part.part_name}"\nCurrent: ${part.stock_quantity}`, part.stock_quantity);

    if (newQuantity === null) return; // User cancelled

    const quantity = parseInt(newQuantity);
    if (isNaN(quantity) || quantity < 0) {
        window.alert('Please enter a valid quantity.');
        return;
    }

    const updateData = {
        part_id: partId,
        stock_quantity: quantity
    };

    fetch(`${API_BASE}/inventory.php`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData)
    })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                loadInventory();
                window.alert('Inventory updated successfully.');
            } else {
                window.alert('Error: ' + (data.message || 'Unable to update inventory'));
            }
        })
        .catch(error => {
            console.error('Error updating inventory:', error);
            window.alert('Error updating inventory. Please try again.');
        });
}

window.deleteInventoryItem = function (partId) {
    const part = inventory.find(p => p.part_id == partId);
    if (!part) {
        window.alert('Part not found.');
        return;
    }

    // Replaced confirm() with window.confirm()
    if (!window.confirm(`Are you sure you want to delete "${part.part_name}" from inventory?`)) {
        return;
    }

    fetch(`${API_BASE}/inventory.php?part_id=${partId}`, {
        method: 'DELETE'
    })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                loadInventory();
                window.alert('Part deleted successfully.');
            } else {
                window.alert('Error: ' + (data.message || 'Unable to delete part'));
            }
        })
        .catch(error => {
            console.error('Error deleting part:', error);
            window.alert('Error deleting part. Please try again.');
        });
}

window.generateReport = function () {
    window.alert('Report generation feature coming soon!');
}

window.logout = function () {
    sessionStorage.removeItem('currentUser');
    window.location.href = 'login.html';
}