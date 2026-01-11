
const API_BASE = '/Garagemanagementsystem/backend';

document.addEventListener('DOMContentLoaded', function () {
    const loginForm = document.getElementById('loginForm');
    const loginMessage = document.getElementById('loginMessage');

    // Helper function to clear all error feedback on the form
    function clearErrorFeedback() {
        if (loginMessage) {
            // Use the .show class toggle from auth.css for consistency
            loginMessage.classList.remove('show');
            loginMessage.textContent = '';
        }
        // Clear red borders on all inputs/selects in the form
        document.querySelectorAll('#loginForm input, #loginForm select').forEach(input => {
            input.classList.remove('error');
        });
    }

    // Helper function to display the main error message and highlight fields
    function displayLoginError(message, fieldsToHighlight = []) {
        if (loginMessage) {
            loginMessage.textContent = message;
            // Use the .show class from auth.css for consistency
            loginMessage.classList.add('show');
        }
        fieldsToHighlight.forEach(fieldId => {
            const input = document.getElementById(fieldId);
            if (input) {
                input.classList.add('error');
            }
        });
    }

    // Check if the login form element exists on the page
    if (loginForm) {
        loginForm.addEventListener('submit', async function (e) {
            e.preventDefault();

            clearErrorFeedback(); // Clear previous errors first

            const emailInput = document.getElementById('email');
            const passwordInput = document.getElementById('password');
            const email = emailInput.value.trim();
            const password = passwordInput.value;

            // 1. Client-side check for empty fields
            let emptyFields = [];
            if (!email) emptyFields.push('email');
            if (!password) emptyFields.push('password');

            if (emptyFields.length > 0) {
                // Highlight empty fields and show general message
                displayLoginError('Please fill in all fields.', emptyFields);
                return;
            }

            const submitButton = loginForm.querySelector('button[type="submit"]');
            submitButton.disabled = true; // Disable to prevent multiple submissions

            // --- Use the standard API_BASE constant ---
            const apiUrl = `${API_BASE}/auth.php`;
            // ------------------------------------------

            try {       
                const response = await fetch(apiUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        action: 'login',
                        email: email,
                        password: password
                    })
                });

                // Check for HTTP errors (like the 404 you received)
                if (!response.ok) {
                    console.error(`Attempted URL: ${apiUrl}`);
                    // Attempt to parse JSON error message if possible
                    try {
                        const errorResult = await response.json();
                        // Throw error with the specific message from PHP if available
                        throw new Error(errorResult.message || `HTTP error! status: ${response.status}`);
                    } catch (e) {
                        // If parsing fails, throw generic HTTP error
                        throw new Error(`HTTP error! status: ${response.status}`);
                    }
                }

                // Parse the JSON response from PHP Controller
                const result = await response.json();

                if (result.success) {
                    // Store user session in sessionStorage
                    const userType = result.type.toLowerCase(); // Ensure lowercase
                    const userData = result.user;

                    const userSession = {
                        accountType: userType, // Normalized type
                        firstName: userData.first_name || userData.firstName,
                        lastName: userData.last_name || userData.lastName,
                        id: userData.customer_id || userData.staff_id,
                        email: userData.email,
                        data: userData // Store original data as well
                    };
                    sessionStorage.setItem('currentUser', JSON.stringify(userSession));

                    // Redirect based on user type returned from backend
                    if (userType === 'customer') {
                        window.location.href = 'customer-dashboard.html';
                    }
                    // Use 'mechanic' for mechanic
                    else if (userType === 'mechanic') {
                        window.location.href = 'mechanic-dashboard.html';
                    }
                    // Use 'admin' admin dashboard
                    else if (userType === 'admin') {
                        window.location.href = 'admin-dashboard.html';
                    } else {
                        // Default fallback
                        window.location.href = 'customer-dashboard.html';
                    }
                }
                else {
                    // Login Failed (e.g., Invalid email/password)
                    displayLoginError(result.message || 'Login failed. Please check your credentials.');
                }

            } catch (error) {
                console.error('Error during login:', error);

                let friendlyMessage = 'An unexpected error occurred. Please try again.';
                if (error.message.includes('404')) {
                    friendlyMessage = `API not found (Error 404). Check the path: ${apiUrl}`;
                } else if (error.message.includes('Invalid')) {
                    friendlyMessage = 'Invalid email or password.';
                } else {
                    friendlyMessage = error.message;
                }
                displayLoginError(friendlyMessage);
            } finally {
                submitButton.disabled = false; // Re-enable the button
            }
        });
    } else {
        console.error('Login form not found on the page.');
    }
});