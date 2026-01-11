// Registration Form Validation & Real-Time Feedback
document.addEventListener('DOMContentLoaded', function () {
    const form = document.getElementById('registerForm');
    const passwordInput = document.getElementById('password');
    const confirmPasswordInput = document.getElementById('confirmPassword');
    const strengthMeter = document.getElementById('passwordStrengthMeter');
    const strengthText = document.getElementById('passwordStrengthText');

    // --- Helper Functions for UI Feedback ---

    function updateInputFeedback(inputElement, isValid, messageElementId, errorMessage = null) {
        const errorElement = document.getElementById(messageElementId);

        // 1. Clear previous state
        inputElement.classList.remove('error', 'success');
        // REMOVED: Icon clearing logic
        errorElement.classList.remove('show');
        errorElement.textContent = '';

        // Only show feedback if the input has content
        if (inputElement.value.length > 0) {
            if (!isValid) {
                // Error state: Set red border and show error message text
                inputElement.classList.add('error');
                if (errorMessage) {
                    errorElement.textContent = errorMessage;
                    errorElement.classList.add('show');
                }
            } else {
                // Success state: Set green border (No text needed for success)
                inputElement.classList.add('success');
            }
        }
        // If value is empty, clear feedback (no border, no error message)
    }

    function checkPasswordStrength(password) {
        let score = 0;
        const requirements = {
            length: password.length >= 8,
            uppercase: /[A-Z]/.test(password),
            lowercase: /[a-z]/.test(password),
            number: /[0-9]/.test(password),
            special: /[^A-Za-z0-9]/.test(password)
        };

        if (requirements.length) score++;
        if (requirements.uppercase) score++;
        if (requirements.lowercase) score++;
        if (requirements.number) score++;
        if (requirements.special) score++;

        // Calculate strength percentage
        const percentage = (score / 5) * 100;

        let strengthLabel = "Weak";
        let strengthClass = "strength-low";

        if (score >= 4) {
            strengthLabel = "Strong";
            strengthClass = "strength-high";
        } else if (score >= 2) {
            strengthLabel = "Medium";
            strengthClass = "strength-medium";
        }

        return { score, percentage, strengthLabel, strengthClass, requirements };
    }

    function validatePasswordRealTime() {
        const password = passwordInput.value;
        const result = checkPasswordStrength(password);

        // Update strength meter UI
        strengthMeter.style.width = `${result.percentage}%`;
        strengthMeter.className = `strength-meter ${result.strengthClass}`;
        strengthText.className = `strength-text ${result.strengthClass}`;
        strengthText.textContent = result.score === 0 ? "Enter your password" : `Strength: ${result.strengthLabel}`;

        // Check for validity (must meet all 5 criteria for the final check)
        const isStrongEnough = result.score === 5;

        let errorMessage = '';
        if (password.length > 0 && !isStrongEnough) {
            errorMessage = 'Password must meet all strength criteria (8+ chars, upper, lower, number, special).';
        }

        updateInputFeedback(passwordInput, isStrongEnough, 'passwordError', errorMessage);

        // Also trigger confirmation check
        validateConfirmPasswordRealTime();
    }

    function validateConfirmPasswordRealTime() {
        const password = passwordInput.value;
        const confirmPassword = confirmPasswordInput.value;
        // Check for match AND that the field is not empty
        const isMatch = password === confirmPassword;

        let errorMessage = '';
        if (confirmPassword.length > 0 && !isMatch) {
            errorMessage = 'Passwords do not match.';
        }

        updateInputFeedback(confirmPasswordInput, isMatch && confirmPassword.length > 0, 'confirmPasswordError', errorMessage);
    }

    // --- Real-Time Event Listeners ---
    passwordInput.addEventListener('input', validatePasswordRealTime);
    confirmPasswordInput.addEventListener('input', validateConfirmPasswordRealTime);

    // Setup for other fields
    document.getElementById('firstName').addEventListener('input', (e) => {
        const isValid = /^[A-Za-z]+$/.test(e.target.value);
        updateInputFeedback(e.target, isValid, 'firstNameError', 'First name must contain only letters.');
    });

    document.getElementById('lastName').addEventListener('input', (e) => {
        const isValid = /^[A-Za-z]+$/.test(e.target.value);
        updateInputFeedback(e.target, isValid, 'lastNameError', 'Last name must contain only letters.');
    });

    document.getElementById('email').addEventListener('input', (e) => {
        const isValid = /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/.test(e.target.value);
        // Also check if email is unique (optional during typing, but helpful)
        const allUsers = JSON.parse(localStorage.getItem('users') || '[]');
        const isUnique = !allUsers.some(u => u.email.toLowerCase() === e.target.value.toLowerCase());

        let errorMessage = 'Please enter a valid email address.';
        if (e.target.value.length > 0 && !isUnique) {
            errorMessage = 'This email is already registered.';
        }

        updateInputFeedback(e.target, isValid && isUnique, 'emailError', isValid ? errorMessage : 'Please enter a valid email address.');
    });

    document.getElementById('phone').addEventListener('input', (e) => {
        const isValid = /^\d{10}$/.test(e.target.value);
        updateInputFeedback(e.target, isValid, 'phoneError', 'Phone must be exactly 10 digits.');
    });

    // Removed DOB and Account Type listeners


    // --- Form Submission Logic (Final Validation) ---

    // --- Form Submission Logic (Final Validation) ---

    form.addEventListener('submit', function (e) {
        e.preventDefault();

        const formData = {
            firstName: document.getElementById('firstName').value.trim(),
            lastName: document.getElementById('lastName').value.trim(),
            email: document.getElementById('email').value.trim(),
            phone: document.getElementById('phone').value.trim(),
            password: passwordInput.value,
            confirmPassword: confirmPasswordInput.value
        };

        let isValid = true;

        // Helper to perform validation and mark errors for submission
        const finalCheck = (check, inputId, errorMessage) => {
            const inputElement = document.getElementById(inputId);
            if (!check) {
                // Ensure field is marked as error and error message is shown
                updateInputFeedback(inputElement, false, `${inputId}Error`, errorMessage);
                isValid = false;
            } else {
                // Ensure field is marked as success or empty (cleared)
                updateInputFeedback(inputElement, true, `${inputId}Error`);
            }
        };

        // 1. Basic field checks (Ensure fields are not empty and meet basic criteria)
        finalCheck(/^[A-Za-z]+$/.test(formData.firstName), 'firstName', 'First name must contain only letters.');
        finalCheck(/^[A-Za-z]+$/.test(formData.lastName), 'lastName', 'Last name must contain only letters.');
        finalCheck(/^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/.test(formData.email), 'email', 'Please enter a valid email address.');
        finalCheck(/^\d{10}$/.test(formData.phone), 'phone', 'Phone must be 10 digits.');


        // 2. Password checks
        const passwordResult = checkPasswordStrength(formData.password);
        finalCheck(passwordResult.score === 5, 'password', 'Password must meet all strength criteria.');
        finalCheck(formData.password === formData.confirmPassword, 'confirmPassword', 'Passwords do not match.');


        if (isValid) {
            // Final check for existing user is handled by backend

            // Generate payload for backend
            const payload = {
                action: 'register_customer',
                first_name: formData.firstName,
                last_name: formData.lastName,
                email: formData.email,
                password: formData.password,
                phone: formData.phone,
            };

            const submitButton = form.querySelector('button[type="submit"]');
            if (submitButton) submitButton.disabled = true;

            fetch('../backend/auth.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            })
                .then(response => response.json())
                .then(data => {
                    if (data.success) {
                        showSuccessDialog(formData.firstName, 'Customer');
                    } else {
                        // Show error from backend
                        updateInputFeedback(document.getElementById('email'), false, 'emailError', data.message || 'Registration failed.');
                    }
                })
                .catch(error => {
                    console.error('Error:', error);
                    updateInputFeedback(document.getElementById('email'), false, 'emailError', 'An error occurred. Please try again.');
                })
                .finally(() => {
                    if (submitButton) submitButton.disabled = false;
                });
        }
    });

    // --- Utility Functions ---

    function calculateAge(birthDate) {
        if (!birthDate) return 0;
        const today = new Date();
        const birth = new Date(birthDate);
        let age = today.getFullYear() - birth.getFullYear();
        const monthDiff = today.getMonth() - birth.getMonth();

        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
            age--;
        }

        return age;
    }

    function showSuccessDialog(username, accountType) {
        const dialog = document.getElementById('successDialog');
        const message = document.getElementById('successMessage');

        message.textContent = `Welcome ${username}! You have successfully registered as a ${accountType}.`;
        dialog.classList.add('show');
    }

    // Function to close the dialog and redirect to login
    window.closeDialog = function () {
        window.location.href = 'login.html';
    };
});