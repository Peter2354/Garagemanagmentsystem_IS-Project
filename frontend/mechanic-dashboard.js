// Full mechanic dashboard script (copied from mechanic-dashoard.js)
// Mechanic Dashboard JavaScript
let currentUser = null;
let allBookings = []; // All jobs fetched from API
let myAssignedBookings = []; // Jobs specifically assigned to the current mechanic
let inventory = []; // Mechanic may need to see parts list

const API_BASE = '/Garagemanagementsystem/backend';

document.addEventListener('DOMContentLoaded', function () {
    // 1. Authentication and Authorization Check
    const userSession = sessionStorage.getItem('currentUser');
    if (!userSession) {
        window.location.href = 'login.html';
        return;
    }

    try {
        currentUser = JSON.parse(userSession);
    } catch (e) {
        console.error('Error parsing user session:', e);
        sessionStorage.removeItem('currentUser');
        window.location.href = 'login.html';
        return;
    }

    // CHECK FIX: Allow access ONLY for the mechanic role
    const userType = (currentUser.type || currentUser.accountType || currentUser.role || '').toLowerCase();

    // Line 34 FIX: If the user is NOT a mechanic, block access.
    if (userType !== 'mechanic') {
        console.error('Access denied. User type:', userType);
        sessionStorage.removeItem('currentUser');
        window.alert('Access Denied. Only mechanics can view this dashboard.');
        window.location.href = 'login.html';
        return;
    }

    // Display welcome message
    const firstName = currentUser.firstName || currentUser.first_name || 'Mechanic';
    const userNameEl = document.getElementById('userName');
    if (userNameEl) {
        userNameEl.textContent = `Welcome, ${firstName}`;
    }

    // 2. Load and Update Data
    loadAllData();
    renderProfile();

    // 3. Setup Dynamic Dashboard
    setupDynamicDashboard();
    setupForms();
});

// --- PROFILE RENDERING FUNCTION ---
function renderProfile() {
    const profileNameEl = document.getElementById('profileName');
    if (!profileNameEl) return;

    const details = currentUser;
    const firstName = details.first_name || details.firstName || 'N/A';
    const lastName = details.last_name || details.lastName || 'N/A';
    const staffId = details.staff_id || details.id || 'N/A';

    document.getElementById('profileName').textContent = `${firstName} ${lastName}`;
    document.getElementById('profileStaffId').textContent = staffId;
    document.getElementById('profileEmail').textContent = details.email || 'N/A';
    document.getElementById('profileRole').textContent = details.role || 'Mechanic';
    document.getElementById('profilePhone').textContent = details.phone || 'N/A';

    // This dashboard doesn't need to show 'Mechanic Count'
    const totalJobsEl = document.getElementById('profileMechanicCount');
    if (totalJobsEl) {
        // Change text to reflect assigned jobs
        totalJobsEl.parentNode.querySelector('strong').textContent = 'Total Jobs Handled:';
        totalJobsEl.textContent = myAssignedBookings.length;
    }
}

// --- DATA LOADING & FILTERING FUNCTIONS ---

function loadAllData() {
    loadBookings();
    loadInventory(); // Load inventory so mechanic can see parts list
    loadJobCards(); // Load job cards assigned to this mechanic
}

function loadBookings() {
    console.log('Loading bookings...');
    // The API (bookings.php) should ideally filter by staff_id, 
    // but for now, we filter on the client-side.
    const mechanicStaffId = currentUser.staff_id || currentUser.id;

    fetch(`${API_BASE}/bookings.php`)
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            return response.json();
        })
        .then(data => {
            allBookings = data;

            // IMPORTANT: Filter bookings to show ONLY jobs assigned to this mechanic
            myAssignedBookings = allBookings.filter(b => b.staff_id == mechanicStaffId);
            console.log('Mechanic assigned bookings loaded:', myAssignedBookings.length, 'bookings');

            renderBookingsTable();
            updateStats();
        })
        .catch(error => {
            console.error('Error loading bookings:', error);
            window.alert('Error loading bookings: ' + error.message);
        });
}

function loadInventory() {
    // Mechanic needs to see stock levels and part names
    fetch(`${API_BASE}/inventory.php`)
        .then(response => response.json())
        .then(data => {
            inventory = data;
            // Removed renderInventoryTable() call, as the admin inventory table is removed.
            // Mechanic usually only needs a 'Parts List' view, which would be a simpler function.
        })
        .catch(error => {
            console.error('Error loading inventory:', error);
        });
}

function updateStats() {
    // Stats relevant to the Mechanic (use the IDs present in the HTML)
    const totalJobs = myJobCards && myJobCards.length ? myJobCards.length : myAssignedBookings.length;
    const inProgress = (myJobCards || myAssignedBookings).filter(b => (b.booking_status || b.status) === 'In Progress').length;
    const completed = (myJobCards || myAssignedBookings).filter(b => (b.booking_status || b.status) === 'Completed').length;

    const totalJobsEl = document.getElementById('totalJobsCount');
    if (totalJobsEl) totalJobsEl.textContent = totalJobs;

    const inProgressEl = document.getElementById('inProgressCount');
    if (inProgressEl) inProgressEl.textContent = inProgress;

    const completedEl = document.getElementById('completedMonthCount');
    if (completedEl) completedEl.textContent = completed;

    const completionRateEl = document.getElementById('completionRate');
    if (completionRateEl) {
        const rate = totalJobs > 0 ? Math.round((completed / totalJobs) * 100) : 0;
        completionRateEl.textContent = `${rate}%`;
    }

    // Update profile completed count
    const profileCompletedEl = document.getElementById('profileCompletedCount');
    if (profileCompletedEl) profileCompletedEl.textContent = completed;
}

// Render completed jobs into the history table
function renderCompletedJobsTable() {
    const tbody = document.getElementById('completedJobsTable');
    if (!tbody) return;

    const completedJobs = (myJobCards || []).filter(jc => (jc.booking_status || jc.status) === 'Completed');
    if (!completedJobs || completedJobs.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="no-data">No completed jobs yet.</td></tr>';
        return;
    }

    tbody.innerHTML = completedJobs.map(jc => {
        const completedDate = jc.end_time ? new Date(jc.end_time).toLocaleDateString() : '';
        const customer = (jc.customer_first_name || '') + ' ' + (jc.customer_last_name || '');
        return `
            <tr>
                <td>${jc.job_card_id}</td>
                <td>${jc.make || 'N/A'} ${jc.model || ''} (${jc.license_plate || 'N/A'})</td>
                <td>${customer}</td>
                <td>${jc.service_name || 'General'}</td>
                <td>${completedDate}</td>
                <td>${jc.diagnosis || ''}</td>
                <td><button class="btn btn-small" onclick="openJobCard(${jc.job_card_id})">View</button></td>
            </tr>
        `;
    }).join('');
}

// --- RENDERING FUNCTIONS ---

function renderBookingsTable() {
    // Assuming the mechanic uses the 'allBookingsTable' tbody for their tasks
    const bookingsTbody = document.getElementById('assignedJobsTable');

    if (!bookingsTbody) {
        console.warn('Bookings table body not found (assignedJobsTable).');
        return;
    }

    if (myAssignedBookings.length === 0) {
        bookingsTbody.innerHTML = '<tr><td colspan="7" class="no-data">You have no jobs currently assigned to you.</td></tr>';
        return;
    }

    bookingsTbody.innerHTML = myAssignedBookings.map(booking => {
        const statusClass = (booking.status || 'Scheduled').toLowerCase().replace(' ', '-');
        let statusTag = `<span class="status status-${statusClass}">${(booking.status || 'Scheduled').toUpperCase()}</span>`;

        let actionButton;
        // Mechanic actions: 'Start Job' or 'Mark Complete'
        if (booking.status === 'Scheduled') {
            actionButton = `<button class="action-btn view" onclick="updateJobStatus(${booking.booking_id}, 'In Progress')">Start Job</button>`;
        } else if (booking.status === 'In Progress') {
            actionButton = `<button class="btn btn-primary btn-small" onclick="showCompleteJobModal(${booking.booking_id})">Mark Complete</button>`;
        } else {
            // For 'Ready for Review', 'Completed', etc.
            actionButton = `<span class="text-muted">No Action</span>`;
        }

        return `
            <tr>
                <td>${booking.booking_id}</td>
                <td>${booking.make || 'N/A'} ${booking.model || ''} (${booking.license_plate || 'N/A'})</td>
                <td>${booking.service_name || 'General Service'}</td>
                <td>${new Date(booking.booking_date).toLocaleDateString()}</td>
                <td>${statusTag}</td>
                <td>
                    ${actionButton}
                </td>
            </tr>
        `;
    }).join('');

    // NOTE: The unassigned bookings table (unassignedBookingsTable) is now irrelevant
    // and should be removed from the HTML for a cleaner view.
}

// --- JOB CARDS (Mechanic Tasks) ---
let myJobCards = [];

function loadJobCards() {
    const mechanicStaffId = currentUser.staff_id || currentUser.id;
    fetch(`${API_BASE}/job_cards.php?staff_id=${mechanicStaffId}`)
        .then(response => response.json())
        .then(data => {
            myJobCards = data || [];
            // Keep assigned bookings for backward compatibility
            myAssignedBookings = myAssignedBookings || [];
            if (myJobCards.length > 0) {
                renderJobCardsTable();
            } else {
                renderBookingsTable();
            }
            renderCompletedJobsTable();
            updateStats();
        })
        .catch(err => {
            console.error('Error loading job cards:', err);
        });
}

function renderJobCardsTable() {
    const tbody = document.getElementById('assignedJobsTable');
    if (!tbody) return;

    if (!myJobCards || myJobCards.length === 0) {
        // If there are no job cards, don't overwrite the assigned jobs table
        // Let renderBookingsTable() act as the fallback so assigned jobs remain visible.
        return;
    }

    tbody.innerHTML = myJobCards.map(jc => {
        const status = jc.booking_status || jc.status || 'Scheduled';
        const statusClass = (status || 'Scheduled').toLowerCase().replace(' ', '-');
        let statusTag = `<span class="status status-${statusClass}">${(status || 'Scheduled').toUpperCase()}</span>`;

        let actionBtn = '';
        if (status === 'Scheduled') {
            actionBtn = `<button class="action-btn view" onclick="openUpdateStatusModal(${jc.job_card_id}, ${jc.booking_id}, 'Scheduled')">Update Status</button>`;
        } else if (status === 'In Progress') {
            actionBtn = `<button class="btn btn-primary btn-small" onclick="openUpdateStatusModal(${jc.job_card_id}, ${jc.booking_id}, 'In Progress')">Update Status</button>`;
        } else {
            actionBtn = `<span class="text-muted">No Action</span>`;
        }

        const customer = (jc.customer_first_name || '') + ' ' + (jc.customer_last_name || '');
        return `
            <tr>
                <td>${jc.job_card_id}</td>
                <td>${customer}</td>
                <td>${jc.service_name || 'General'}</td>
                <td>${new Date(jc.booking_date).toLocaleDateString()}</td>
                <td>${statusTag}</td>
                <td>
                    ${actionBtn}
                    <button class="btn btn-small" onclick="openJobCard(${jc.job_card_id})">Manage</button>
                </td>
            </tr>
        `;
    }).join('');
}

window.updateBookingStatus = function(bookingId, newStatus) {
    // Keep original bookings.php-based status update for compatibility
    const updateData = { booking_id: bookingId, status: newStatus, staff_id: currentUser.staff_id || currentUser.id };
    fetch(`${API_BASE}/bookings.php`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData)
    })
    .then(res => res.json())
    .then(r => {
        if (r.success) {
            loadJobCards();
            loadBookings();
            window.alert('Status updated.');
        } else {
            window.alert('Error: ' + (r.message || 'Unable to update status'));
        }
    })
    .catch(err => {
        console.error('Error updating status:', err);
        window.alert('Error updating status.');
    });
}

// Open a simple prompt to collect labor cost and then call job_cards.php?action=complete
window.openCompleteJobPrompt = function(jobCardId) {
    const labor = window.prompt('Enter labor cost for this job (numeric):', '0');
    if (labor === null) return; // cancelled
    const laborNum = parseFloat(labor);
    if (isNaN(laborNum)) { window.alert('Please enter a valid number.'); return; }

    // Call job_cards.php to complete job
    fetch(`${API_BASE}/job_cards.php?action=complete`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_card_id: jobCardId, labor_cost: laborNum })
    })
    .then(res => res.json())
    .then(r => {
        if (r.success) {
            loadJobCards();
            loadBookings();
            window.alert('Job marked complete. Invoice generated.');
        } else {
            window.alert('Error completing job: ' + (r.message || 'Server error'));
        }
    })
    .catch(err => {
        console.error('Error completing job:', err);
        window.alert('Error completing job.');
    });
}


// --- MECHANIC ACTION FUNCTIONS ---

window.updateJobStatus = function (bookingId, newStatus) {
    if (newStatus === 'In Progress' && !window.confirm(`Start work on Booking #${bookingId}?`)) {
        return;
    }

    // Logic to update status via API (e.g., using PUT to /bookings.php)
    const updateData = {
        booking_id: bookingId,
        status: newStatus,
        staff_id: currentUser.staff_id // Ensure the assignment is confirmed
    };

    fetch(`${API_BASE}/bookings.php`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData)
    })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                loadBookings(); // Reload to update table
                window.alert(`Job #${bookingId} status updated to ${newStatus}.`);
            } else {
                window.alert('Error updating job status: ' + (data.message || 'Server error'));
            }
        })
        .catch(error => {
            console.error('Error updating job status:', error);
            window.alert('Error updating job status. Please check connection.');
        });
}

window.showCompleteJobModal = function (bookingId) {
    // Placeholder for a modal where the mechanic adds labor/parts notes 
    window.alert(`Job #${bookingId} completion modal is being prepared. In the meantime, use the simple status update.`);
    // You would typically open a modal (like reviewJobModal in the HTML, or a new one) 
    // where the mechanic can input their final notes and parts used before marking it 'Ready for Review'.
}

// Open job card modal and populate details + parts used
window.openJobCard = function(jobCardId) {
    fetch(`${API_BASE}/job_cards.php?job_card_id=${jobCardId}`)
        .then(res => res.json())
        .then(data => {
            if (!data) return;
            document.getElementById('jobCardId').value = data.job_card_id || jobCardId;
            document.getElementById('jobCardBookingId').textContent = data.booking_id || '';
            document.getElementById('jobCardVehicle').textContent = `${data.make || ''} ${data.model || ''} (${data.license_plate || ''})`;
            document.getElementById('jobCardCustomer').textContent = `${data.customer_first_name || ''} ${data.customer_last_name || ''}`;
            document.getElementById('jobCardService').textContent = data.service_name || '';

            // diagnosis
            document.getElementById('diagnosisText').value = data.diagnosis || '';

            // parts used
            const partsTbody = document.getElementById('partsUsedTable');
            if (data.parts_used && data.parts_used.length > 0) {
                partsTbody.innerHTML = data.parts_used.map(p => `
                    <tr>
                        <td>${p.part_name}</td>
                        <td>${p.part_number}</td>
                        <td>${p.quantity_used}</td>
                        <td>${p.price_per_unit}</td>
                        <td><button class="btn btn-small" onclick="removePart(${p.part_used_id})">Remove</button></td>
                    </tr>
                `).join('');
            } else {
                partsTbody.innerHTML = '<tr><td colspan="5" class="no-data">No parts used yet</td></tr>';
            }

            // Populate parts select
            const partSelect = document.getElementById('partSelect');
            partSelect.innerHTML = '<option value="">Select a part</option>';
            inventory.forEach(i => {
                const opt = document.createElement('option');
                opt.value = i.part_id;
                opt.textContent = `${i.part_name} (${i.part_number}) - ${i.stock_quantity} in stock`;
                partSelect.appendChild(opt);
            });

            // show modal
            document.getElementById('jobCardModal').style.display = 'block';
        })
        .catch(err => console.error('Error loading job card:', err));
}

window.openAddPartModal = function() {
    // ensure a job card is selected
    const jcId = document.getElementById('jobCardId').value;
    if (!jcId) { window.alert('Open a job card first.'); return; }
    document.getElementById('addPartModal').style.display = 'block';
}

window.addPartToJob = function() {
    const jcId = document.getElementById('jobCardId').value;
    const partId = document.getElementById('partSelect').value;
    const qty = parseInt(document.getElementById('partQuantity').value, 10);
    if (!jcId || !partId || !qty || qty <= 0) { window.alert('Please select a part and quantity.'); return; }

    fetch(`${API_BASE}/job_cards.php?action=add_part`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_card_id: jcId, part_id: partId, quantity_used: qty })
    })
    .then(res => res.json())
    .then(r => {
        if (r.success) {
            window.alert('Part added. Inventory updated.');
            document.getElementById('addPartModal').style.display = 'none';
            loadInventory();
            loadJobCards();
        } else {
            window.alert('Error adding part: ' + (r.message || 'server error'));
        }
    })
    .catch(err => { console.error('Error adding part:', err); window.alert('Error adding part.'); });
}

window.saveDiagnosis = function() {
    const jcId = document.getElementById('jobCardId').value;
    const diagnosis = document.getElementById('diagnosisText').value;
    if (!jcId) return;

    fetch(`${API_BASE}/job_cards.php?action=update_diagnosis`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_card_id: jcId, diagnosis })
    })
    .then(res => res.json())
    .then(r => {
        if (r.success) {
            window.alert('Diagnosis saved.');
            loadJobCards();
        } else {
            window.alert('Error saving diagnosis: ' + (r.message || 'server error'));
        }
    })
    .catch(err => { console.error('Error saving diagnosis:', err); window.alert('Error saving diagnosis.'); });
}

window.removePart = function(partUsedId) {
    if (!confirm('Remove this part from job and return to inventory?')) return;
    fetch(`${API_BASE}/job_cards.php?part_used_id=${partUsedId}`, { method: 'DELETE' })
        .then(res => res.json())
        .then(r => {
            if (r.success) { window.alert('Part removed.'); loadInventory(); loadJobCards(); }
            else window.alert('Error: ' + (r.message || 'server error'));
        })
        .catch(err => { console.error('Error removing part:', err); window.alert('Error removing part.'); });
}

// --- DYNAMIC DASHBOARD SETUP --- (Kept for navigation)

function setupDynamicDashboard() {
    // ... (Navigation logic remains the same)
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


function setupForms() {
    // Since this is a mechanic dashboard, all 'Add Mechanic' and 'Add Part' forms/functions are removed.
    // This section would be used for the 'Job Completion' form submission, if implemented.
}

window.logout = function () {
    sessionStorage.removeItem('currentUser');
    window.location.href = 'login.html';
}
