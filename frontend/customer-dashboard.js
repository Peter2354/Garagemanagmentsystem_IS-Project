// Customer Dashboard JavaScript
let currentUser = null;
let vehicles = [];
let bookings = [];
let services = [];

const API_BASE = '/Garagemanagementsystem/backend';

document.addEventListener('DOMContentLoaded', function () {
    // Check if user is logged in
    const userSession = sessionStorage.getItem('currentUser');
    if (!userSession) {
        window.location.href = 'login.html';
        return;
    }

    currentUser = JSON.parse(userSession);

    // Debug: Log the current user to check field names
    console.log('Current User:', currentUser);

    // Display welcome message - try both camelCase and snake_case
    const firstName = currentUser.firstName || currentUser.first_name || 'User';
    document.getElementById('userName').textContent = `Welcome back, ${firstName}`;

    // Load data
    loadVehicles();
    loadBookings();
    loadServices();
    renderProfile(); // <-- ADDED: Render profile on load

    // Setup form handlers
    setupVehicleForm();
    setupBookingForm();

    // Setup Dynamic Dashboard
    setupDynamicDashboard();
});

// --- PROFILE RENDERING FUNCTION ---
function renderProfile() {
    // Try to get fields from session object, prioritizing full snake_case fields
    const details = currentUser;

    // Fallback names for safety
    const firstName = details.first_name || details.firstName || 'N/A';
    const lastName = details.last_name || details.lastName || 'N/A';
    const customerId = details.customer_id || details.id || 'N/A';
    const accountType = details.type || details.accountType || 'Customer';

    const profileHtml = `
        <div class="detail-grid">
            <p><strong>Customer ID:</strong> ${customerId}</p>
            <p><strong>Name:</strong> ${firstName} ${lastName}</p>
            <p><strong>Email:</strong> ${details.email || 'N/A'}</p>
            <p><strong>Phone:</strong> ${details.phone || 'N/A'}</p>
            <p><strong>Account Type:</strong> ${accountType.charAt(0).toUpperCase() + accountType.slice(1)}</p>
            <p><strong>Address:</strong> ${details.address || 'N/A'}</p>
        </div>
        <p style="margin-top: 1.5rem; font-size: 0.9rem; color: var(--muted-foreground);">
            * To update your personal details, please contact customer support.
        </p>
    `;

    const profileEl = document.getElementById('profileDetails');
    if (profileEl) {
        profileEl.innerHTML = profileHtml;
    } else {
        console.error("Profile element not found.");
    }
}
// --- DYNAMIC DASHBOARD SETUP ---

function setupDynamicDashboard() {
    // Ensure all sections are hidden initially via CSS/JS
    document.querySelectorAll('.dashboard-content-section').forEach(section => {
        section.style.display = 'none';
    });

    // Show the default section or the section from the hash
    handleRouteChange();

    // Listen for hash changes
    window.addEventListener('hashchange', handleRouteChange);

    // Prevent default anchor link behavior and use JS for smooth transition
    document.querySelector('.sidebar-menu').addEventListener('click', function (e) {
        if (e.target.tagName === 'A') {
            e.preventDefault();
            const hash = e.target.getAttribute('href');
            // Manually set the hash to trigger the hashchange event
            window.location.hash = hash;
        }
    });
}

function handleRouteChange() {
    let hash = window.location.hash || '#dashboard';

    // Clean up all active states and hide all sections
    document.querySelectorAll('.dashboard-content-section').forEach(section => {
        section.style.display = 'none';
    });

    document.querySelectorAll('.sidebar-menu a').forEach(link => {
        link.classList.remove('active');
    });

    // Show the target section
    const targetSection = document.querySelector(hash);
    if (targetSection) {
        targetSection.style.display = 'block';
    }

    // Set the active link
    const activeLink = document.querySelector(`.sidebar-menu a[href="${hash}"]`);
    if (activeLink) {
        activeLink.classList.add('active');
    }

    // Ensure the main dashboard view is loaded if no hash is present (defaults to #dashboard)
    if (!window.location.hash) {
        window.location.hash = '#dashboard';
    }
}


// --- DATA LOADING & RENDERING ---

function loadVehicles() {
    fetch(`${API_BASE}/vehicles.php?customer_id=${currentUser.id}`)
        .then(response => response.json())
        .then(data => {
            vehicles = data;
            renderVehiclesTable();
            updateVehicleSelect();
            updateStats();
        })
        .catch(error => {
            console.error('Error loading vehicles:', error);
            vehicles = [];
            renderVehiclesTable();
        });
}

function loadBookings() {
    fetch(`${API_BASE}/bookings.php?customer_id=${currentUser.id}`)
        .then(response => response.json())
        .then(data => {
            bookings = data;
            renderBookingsTable();
            updateStats();
        })
        .catch(error => {
            console.error('Error loading bookings:', error);
            bookings = [];
            renderBookingsTable();
        });
}

function loadServices() {
    fetch(`${API_BASE}/services.php`)
        .then(response => response.json())
        .then(data => {
            services = data;
            updateServiceSelect();
        })
        .catch(error => {
            console.error('Error loading services:', error);
            services = [];
        });
}

function updateStats() {
    document.getElementById('totalVehicles').textContent = vehicles.length;
    document.getElementById('pendingBookings').textContent = bookings.filter(b => b.status === 'Pending' || b.status === 'pending').length;
    document.getElementById('completedBookings').textContent = bookings.filter(b => b.status === 'Completed' || b.status === 'completed').length;
}

function renderVehiclesTable() {
    const tbody = document.getElementById('vehiclesTableBody');

    if (vehicles.length === 0) {
        // Updated innerHTML to include the new "Add Vehicle" button
        tbody.innerHTML = '<tr><td colspan="5" class="no-data">No vehicles added yet. <button onclick="showAddVehicleModal()" class="btn btn-primary btn-small">Add Vehicle</button></td></tr>';
        return;
    }

    tbody.innerHTML = vehicles.map(vehicle => `
        <tr>
            <td>${vehicle.license_plate}</td>
            <td>${vehicle.make} ${vehicle.model}</td>
            <td>${vehicle.year || 'N/A'}</td>
            <td><span class="status status-completed">Active</span></td>
            <td>
                <button class="action-btn delete" onclick="deleteVehicle(${vehicle.vehicle_id})">Delete</button>
            </td>
        </tr>
    `).join('');
}

function renderBookingsTable() {
    const tbody = document.getElementById('bookingsTableBody');

    if (bookings.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="no-data">No service bookings yet.</td></tr>';
        return;
    }

    tbody.innerHTML = bookings.map(booking => `
        <tr>
            <td>${booking.booking_id}</td>
            <td>${booking.make} ${booking.model} (${booking.license_plate})</td>
            <td>${booking.service_name || 'General Service'}</td>
            <td>${booking.booking_date}</td>
            <td><span class="status status-${booking.status.toLowerCase().replace(' ', '-')}">${booking.status}</span></td>
        </tr>
    `).join('');
}

function updateVehicleSelect() {
    const select = document.getElementById('vehiclePlate');
    select.innerHTML = '<option value="">Select Vehicle</option>';
    vehicles.forEach(vehicle => {
        select.innerHTML += `<option value="${vehicle.vehicle_id}">${vehicle.license_plate} - ${vehicle.make} ${vehicle.model}</option>`;
    });
}

function updateServiceSelect() {
    const select = document.getElementById('serviceType');
    if (!select) return;

    select.innerHTML = '<option value="">Select a service (Optional)</option>';
    services.forEach(service => {
        select.innerHTML += `<option value="${service.service_id}">${service.service_name} - KES ${parseFloat(service.base_price).toFixed(2)}</option>`;
    });
}


// --- FORM SETUP & HANDLERS ---

function setupVehicleForm() {
    const form = document.getElementById('addVehicleForm');
    if (!form) return;

    form.addEventListener('submit', function (e) {
        e.preventDefault();

        const plate = document.getElementById('plate').value.trim().toUpperCase();
        const make = document.getElementById('make').value.trim();
        const model = document.getElementById('model').value.trim();
        const year = document.getElementById('year').value.trim();

        // Prepare data for API
        // Use customer_id from the session (try multiple possible field names)
        const customerId = currentUser.id || currentUser.customer_id;

        console.log('Adding vehicle with customer_id:', customerId);

        const vehicleData = {
            customer_id: customerId,
            make: make,
            model: model,
            license_plate: plate,
            year: year
        };

        console.log('Vehicle data being sent:', vehicleData);

        // Send POST request to backend
        fetch(`${API_BASE}/vehicles.php`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(vehicleData)
        })
            .then(response => {
                // Check if response is ok
                if (!response.ok) {
                    console.error('HTTP Error:', response.status, response.statusText);
                }
                // Clone the response to read it twice
                return response.clone().text().then(text => {
                    console.log('Raw response:', text);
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
                if (data.success) {
                    closeModal('addVehicleModal');
                    form.reset();
                    loadVehicles(); // Reload vehicles from database
                    alert('Vehicle added successfully!');
                } else {
                    alert('Error: ' + (data.message || 'Unable to add vehicle'));
                }
            })
            .catch(error => {
                console.error('Error adding vehicle:', error);
                alert('Error adding vehicle: ' + error.message);
            });
    });
}

function setupBookingForm() {
    const form = document.getElementById('bookServiceForm');
    if (!form) return;

    form.addEventListener('submit', function (e) {
        e.preventDefault();

        const vehicleId = document.getElementById('vehiclePlate').value;
        const serviceType = document.getElementById('serviceType').value;
        const preferredDate = document.getElementById('preferredDate').value;
        const urgency = document.getElementById('urgency').value;
        const description = document.getElementById('description').value;

        if (!vehicleId) {
            alert('Please select a vehicle.');
            return;
        }

        // Prepare booking data
        // Use customer_id from session (try multiple field names)
        const customerId = currentUser.id || currentUser.customer_id;

        const bookingData = {
            customer_id: customerId,
            vehicle_id: vehicleId,
            booked_service_id: serviceType ? parseInt(serviceType) : null,
            booking_date: preferredDate,
            notes: `Urgency: ${urgency}. ${description}`,
            status: 'Pending'
        };

        console.log('Booking data being sent:', bookingData);

        // Send POST request to backend
        fetch(`${API_BASE}/bookings.php`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(bookingData)
        })
            .then(response => {
                // Check if response is ok
                if (!response.ok) {
                    console.error('HTTP Error:', response.status, response.statusText);
                }
                // Clone the response to read it twice
                return response.clone().text().then(text => {
                    console.log('Raw booking response:', text);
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
                if (data.success) {
                    closeModal('bookServiceModal');
                    form.reset();
                    loadBookings(); // Reload bookings from database
                    alert('Service booking created successfully!');
                } else {
                    alert('Error: ' + (data.message || 'Unable to create booking'));
                }
            })
            .catch(error => {
                console.error('Error creating booking:', error);
                alert('Error creating booking: ' + error.message);
            });
    });
}


// --- MODAL & ACTION HANDLERS ---

window.showAddVehicleModal = function () {
    document.getElementById('addVehicleModal').style.display = 'flex'; // Use display: flex for dashboard modals
}

window.showBookingModal = function () {
    if (vehicles.length === 0) {
        alert('Please add a vehicle first before booking a service.');
        // Show the add vehicle modal for convenience
        showAddVehicleModal();
        return;
    }
    document.getElementById('bookServiceModal').style.display = 'flex'; // Use display: flex for dashboard modals
}

window.closeModal = function (modalId) {
    document.getElementById(modalId).style.display = 'none';
}

window.deleteVehicle = function (vehicleId) {
    // Replaced confirm() with alert() as per instructions
    if (!window.confirm('Are you sure you want to delete this vehicle? This action cannot be undone.')) {
        return;
    }

    fetch(`${API_BASE}/vehicles.php?vehicle_id=${vehicleId}`, {
        method: 'DELETE'
    })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                loadVehicles(); // Reload vehicles from database
                loadBookings(); // Reload bookings in case any were affected
                alert('Vehicle deleted successfully.');
            } else {
                alert('Error: ' + (data.message || 'Unable to delete vehicle'));
            }
        })
        .catch(error => {
            console.error('Error deleting vehicle:', error);
            alert('Error deleting vehicle. Please try again.');
        });
}

window.logout = function () {
    sessionStorage.removeItem('currentUser');
    window.location.href = 'login.html';
}