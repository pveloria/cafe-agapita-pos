/**
 * Login Page - API Integration
 * Handles form validation and credential submission for user authentication
 * Manages role-based redirects after successful login
 */
const loginForm = document.getElementById("loginForm");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");
const loginError = document.getElementById("loginError");
const signInButton = document.querySelector(".sign-in-button");

// SHOW / HIDE PASSWORD
togglePassword.addEventListener("click", function () {
    const isHidden = passwordInput.type === "password";

    passwordInput.type = isHidden ? "text" : "password";

    const passwordIcon = togglePassword.querySelector("i");

    if (passwordIcon) {
        passwordIcon.className = isHidden
            ? "bx bx-hide"
            : "bx bx-show";
    }

    togglePassword.setAttribute(
        "aria-label",
        isHidden ? "Hide password" : "Show password"
    );

    togglePassword.setAttribute(
        "aria-pressed",
        String(isHidden)
    );
});

// LOGIN VALIDATION - Now uses API
loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    // Disable button during request
    signInButton.disabled = true;
    signInButton.textContent = "Signing in...";
    loginError.hidden = true;

    try {
        const result = await api.login(username, password);

        if (result.ok && result.data) {
            // Store user info
            const user = result.data;
            sessionStorage.setItem("userRole", user.role_name?.toLowerCase() || "cashier");
            sessionStorage.setItem("userName", user.full_name || user.username);
            sessionStorage.setItem("userId", user.user_id);

            // Redirect based on role
            const role = user.role_name?.toLowerCase();
            // Set flag for post-login welcome toast
            sessionStorage.setItem('justLoggedIn', 'true');
            if (role === "admin" || role === "manager") {
                window.location.href = "admin.html";
            } else if (role === "cashier") {
                window.location.href = "cashier.html";
            } else {
                // Default to cashier for other roles
                window.location.href = "cashier.html";
            }
        } else {
            loginError.textContent = result.error || "Invalid username or password.";
            loginError.hidden = false;
        }
    } catch (error) {
        console.error("Login error:", error);
        loginError.textContent = error.message || "Login failed. Please try again.";
        loginError.hidden = false;
    } finally {
        signInButton.disabled = false;
        signInButton.textContent = "Sign in";
    }
});

// Check if already logged in on page load
document.addEventListener("DOMContentLoaded", async () => {
    try {
        const result = await api.getCurrentUser();
        if (result.ok && result.data) {
            const user = result.data;
            const role = user.role_name?.toLowerCase();
            if (role === "admin" || role === "manager") {
                window.location.href = "admin.html";
            } else {
                window.location.href = "cashier.html";
            }
        }
    } catch (error) {
        // Not logged in, stay on login page
        console.debug("Not logged in, showing login form");
    }
});