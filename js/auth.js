/* 
  MediTrack - Simple Personal Health Companion
  auth.js: Predefined demo users array, authentication helper functions, route guard, and logout.
*/

// Predefined Demo Accounts for Viva Demo
const demoUsers = [
    {
        userId: "AYUSH001",
        password: "1234",
        userName: "Ayush"
    },
    {
        userId: "DEMO001",
        password: "1234",
        userName: "Demo User"
    },
    {
        userId: "STUDENT001",
        password: "1234",
        userName: "Student"
    }
];

// LocalStorage key for storing active user session
const STORAGE_KEY_CURRENT_USER = "currentUserId";

/**
 * Get the currently logged-in user object.
 * Returns null if no user is logged in.
 */
function getCurrentUser() {
    if (typeof FirebaseAuthService !== "undefined") {
        return FirebaseAuthService.getCurrentUser();
    }
    let activeUserId = localStorage.getItem(STORAGE_KEY_CURRENT_USER);
    if (!activeUserId) return null;
    let matchedUser = demoUsers.find(user => user.userId === activeUserId);
    return matchedUser || null;
}

/**
 * Log in with user ID and password.
 * Saves active user ID to localStorage upon success.
 */
function loginUser(userIdInput, passwordInput) {
    if (typeof FirebaseAuthService !== "undefined") {
        return FirebaseAuthService.login(userIdInput, passwordInput);
    }
    let cleanId = userIdInput.trim().toUpperCase();
    let cleanPass = passwordInput.trim();

    let user = demoUsers.find(u => u.userId === cleanId && u.password === cleanPass);

    if (user) {
        localStorage.setItem(STORAGE_KEY_CURRENT_USER, user.userId);
        return { success: true, user: user };
    } else {
        return { success: false, message: "Invalid User ID or Password." };
    }
}

/**
 * Log out the current user session and redirect to login page.
 */
function logoutUser() {
    if (typeof FirebaseAuthService !== "undefined") {
        FirebaseAuthService.logout();
        return;
    }
    localStorage.removeItem(STORAGE_KEY_CURRENT_USER);
    window.location.href = "login.html";
}

/**
 * Route guard: Ensure user is authenticated to view protected pages.
 * Redirects to login.html if not authenticated.
 */
function checkAuth() {
    let currentPage = window.location.pathname.split("/").pop();

    // Pages that require login
    let protectedPages = ["index.html", "medicines.html", "vitals.html", "history.html", "settings.html", "doctor.html", "ai-services.html"];

    // Default root path acts like index.html
    if (!currentPage || currentPage === "") {
        currentPage = "index.html";
    }

    let currentUser = getCurrentUser();

    if (protectedPages.includes(currentPage) && !currentUser) {
        // User not logged in, redirect to login page
        window.location.href = "login.html";
    }
}

// Automatically check authentication on page load
document.addEventListener("DOMContentLoaded", () => {
    checkAuth();

    // Initialize Login Page Event Handlers if on login.html
    let loginForm = document.getElementById("login-form");
    if (loginForm) {
        loginForm.addEventListener("submit", (e) => {
            e.preventDefault();
            let userIdVal = document.getElementById("user-id-input").value;
            let passVal = document.getElementById("password-input").value;
            let errorAlert = document.getElementById("login-error-alert");

            let result = loginUser(userIdVal, passVal);
            if (result.success) {
                // Initialize sample data for this user if first login
                if (typeof initializeUserSampleData === "function") {
                    initializeUserSampleData(result.user.userId);
                }

                if (result.user.role === "Doctor") {
                    window.location.href = "doctor.html";
                } else {
                    window.location.href = "index.html";
                }
            } else {
                if (errorAlert) {
                    errorAlert.textContent = result.message;
                    errorAlert.style.display = "block";
                }
            }
        });
    }
});

/**
 * Helper function called by demo chip buttons on login page to quick-fill credentials.
 */
function fillDemoLogin(userId, password) {
    let idInput = document.getElementById("user-id-input");
    let passInput = document.getElementById("password-input");
    if (idInput && passInput) {
        idInput.value = userId;
        passInput.value = password;
    }
}
