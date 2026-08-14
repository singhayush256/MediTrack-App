/* 
  MediTrack - Simple Personal Health Companion
  app.js: Storage helpers, Health Score calculator, dynamic scroll wallpaper,
  persistent theme toggle (light/dark), profile UI, and reveal observers.
*/

// -------------------------------------------------------------
// 0. IMMEDIATE THEME INITIALIZATION (PREVENT FLASH ON LOAD)
// -------------------------------------------------------------
(function applySavedTheme() {
    let savedTheme = localStorage.getItem("meditrack_theme") || "light";
    document.documentElement.setAttribute("data-theme", savedTheme);
})();

// -------------------------------------------------------------
// 1. USER-SCOPED STORAGE HELPER FUNCTIONS
// -------------------------------------------------------------

function getUserMedicines() {
    let currentUser = getCurrentUser();
    if (!currentUser) return [];
    let data = localStorage.getItem(`medicines_${currentUser.userId}`);
    return data ? JSON.parse(data) : [];
}

function saveUserMedicines(medicinesArray) {
    let currentUser = getCurrentUser();
    if (!currentUser) return;
    localStorage.setItem(`medicines_${currentUser.userId}`, JSON.stringify(medicinesArray));
}

function getUserHealthReadings() {
    let currentUser = getCurrentUser();
    if (!currentUser) return [];
    let data = localStorage.getItem(`healthReadings_${currentUser.userId}`);
    return data ? JSON.parse(data) : [];
}

function saveUserHealthReadings(readingsArray) {
    let currentUser = getCurrentUser();
    if (!currentUser) return;
    localStorage.setItem(`healthReadings_${currentUser.userId}`, JSON.stringify(readingsArray));
}

function getUserMedicineLogs() {
    let currentUser = getCurrentUser();
    if (!currentUser) return [];
    let data = localStorage.getItem(`medicineLogs_${currentUser.userId}`);
    return data ? JSON.parse(data) : [];
}

function saveUserMedicineLogs(logsArray) {
    let currentUser = getCurrentUser();
    if (!currentUser) return;
    localStorage.setItem(`medicineLogs_${currentUser.userId}`, JSON.stringify(logsArray));
}

// -------------------------------------------------------------
// 2. PERSISTENT THEME TOGGLE (LIGHT / DARK MODE)
// -------------------------------------------------------------

const MOON_SVG = `<svg class="icon-svg" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
const SUN_SVG = `<svg class="icon-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`;

function updateThemeToggleButtons(theme) {
    let toggleBtns = document.querySelectorAll(".theme-toggle-btn");
    toggleBtns.forEach(btn => {
        if (theme === "dark") {
            btn.innerHTML = SUN_SVG;
            btn.setAttribute("title", "Switch to Light Mode");
        } else {
            btn.innerHTML = MOON_SVG;
            btn.setAttribute("title", "Switch to Dark Mode");
        }
    });
}

function initThemeToggle() {
    let currentTheme = localStorage.getItem("meditrack_theme") || "light";
    document.documentElement.setAttribute("data-theme", currentTheme);
    updateThemeToggleButtons(currentTheme);

    let toggleBtns = document.querySelectorAll(".theme-toggle-btn");
    toggleBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            let activeTheme = document.documentElement.getAttribute("data-theme");
            let nextTheme = activeTheme === "dark" ? "light" : "dark";
            
            document.documentElement.setAttribute("data-theme", nextTheme);
            localStorage.setItem("meditrack_theme", nextTheme);
            updateThemeToggleButtons(nextTheme);
            
            showToast(`Switched to ${nextTheme === "dark" ? "Dark Mode 🌙" : "Light Mode ☀️"}`, "info");
        });
    });
}

// -------------------------------------------------------------
// 3. OVERALL HEALTH SCORE CALCULATOR
// -------------------------------------------------------------

function calculateHealthEnergyScore() {
    let medicines = getUserMedicines();
    let vitals = getUserHealthReadings();

    let score = 70; // Base baseline score

    if (medicines.length > 0) {
        let takenCount = medicines.filter(m => m.isTaken).length;
        let medRatio = takenCount / medicines.length;
        score += Math.round(medRatio * 20); // Add up to 20 points for medicines
    } else {
        score += 10;
    }

    if (vitals.length > 0) {
        score += 10; // Add 10 points for keeping vitals logged
    }

    if (score > 100) score = 100;
    return score;
}

function renderHealthEnergyScoreUI() {
    let score = calculateHealthEnergyScore();
    let scoreNumElem = document.getElementById("health-score-val");
    let scoreRingElem = document.getElementById("health-score-ring-fill");

    if (scoreNumElem) {
        scoreNumElem.textContent = score;
    }

    if (scoreRingElem) {
        let offset = 251 - (251 * (score / 100));
        scoreRingElem.style.strokeDashoffset = offset;
    }
}

// -------------------------------------------------------------
// 4. SAMPLE DATA INITIALIZATION (PER USER)
// -------------------------------------------------------------

function initializeUserSampleData(userId) {
    let medKey = `medicines_${userId}`;
    let vitKey = `healthReadings_${userId}`;

    if (!localStorage.getItem(medKey)) {
        let sampleMedicines = [
            {
                id: 1,
                name: "Paracetamol",
                dosage: "500 mg",
                frequency: "Once a day",
                time: "09:00",
                foodInstruction: "After food",
                startDate: "2026-08-01",
                endDate: "2026-08-30",
                isTaken: true
            },
            {
                id: 2,
                name: "Vitamin B12",
                dosage: "1 tablet",
                frequency: "Once a day",
                time: "20:00",
                foodInstruction: "After food",
                startDate: "2026-08-01",
                endDate: "2026-08-30",
                isTaken: true
            },
            {
                id: 3,
                name: "Omega 3 Fish Oil",
                dosage: "1000 mg",
                frequency: "Once a day",
                time: "13:00",
                foodInstruction: "With food",
                startDate: "2026-08-05",
                endDate: "2026-08-25",
                isTaken: false
            }
        ];
        localStorage.setItem(medKey, JSON.stringify(sampleMedicines));
    }

    if (!localStorage.getItem(vitKey)) {
        let sampleVitals = [
            {
                id: 1,
                date: "2026-08-11",
                time: "08:30 AM",
                weight: 64.2,
                systolic: 118,
                diastolic: 76,
                oxygen: 98,
                heartRate: 72,
                temperature: 36.7
            }
        ];
        localStorage.setItem(vitKey, JSON.stringify(sampleVitals));
    }
}

// -------------------------------------------------------------
// 5. DYNAMIC SCROLLABLE BACKGROUND & BLOB MOVEMENTS
// -------------------------------------------------------------

function initScrollableBackground() {
    let wallpaper = document.querySelector(".landing-wallpaper");
    if (!wallpaper) return;

    let header = document.querySelector(".landing-header");
    let blobTop = document.querySelector(".blob-top-blue");
    let blobMidCyan = document.querySelector(".blob-mid-cyan");
    let blobMidGreen = document.querySelector(".blob-mid-green");
    let blobBottom = document.querySelector(".blob-bottom-lavender");

    window.addEventListener("scroll", () => {
        let scrollPos = window.scrollY;

        // Elevation header shadow
        if (header) {
            if (scrollPos > 20) {
                header.classList.add("scrolled");
            } else {
                header.classList.remove("scrolled");
            }
        }

        // Parallax movement for subtle ambient blobs
        if (blobTop) blobTop.style.transform = `translate(${scrollPos * 0.05}px, ${scrollPos * 0.08}px)`;
        if (blobMidCyan) blobMidCyan.style.transform = `translate(${-scrollPos * 0.06}px, ${scrollPos * 0.04}px)`;
        if (blobMidGreen) blobMidGreen.style.transform = `translate(${scrollPos * 0.04}px, ${-scrollPos * 0.05}px)`;
        if (blobBottom) blobBottom.style.transform = `translate(${-scrollPos * 0.03}px, ${-scrollPos * 0.04}px)`;
    }, { passive: true });
}

// -------------------------------------------------------------
// 6. SCROLL REVEAL ANIMATIONS (INTERSECTION OBSERVER)
// -------------------------------------------------------------

function initScrollReveal() {
    let elements = document.querySelectorAll(".fade-up");
    if (!elements.length) return;

    let observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("visible");
            }
        });
    }, { threshold: 0.1 });

    elements.forEach(el => observer.observe(el));
}

// -------------------------------------------------------------
// 7. UI PROFILE & NAVIGATION UTILITIES
// -------------------------------------------------------------

function updateUserProfileUI() {
    let currentUser = getCurrentUser();
    if (!currentUser) return;

    let userNameElem = document.getElementById("sidebar-user-name");
    let userIdElem = document.getElementById("sidebar-user-status");
    let avatarElem = document.getElementById("sidebar-user-avatar");
    let dashboardGreeting = document.getElementById("dashboard-user-greeting");
    let dateDisplay = document.getElementById("current-date-display");

    if (userNameElem) userNameElem.textContent = currentUser.userName;
    if (userIdElem) userIdElem.textContent = `ID: ${currentUser.userId}`;
    if (avatarElem) avatarElem.textContent = currentUser.userName.charAt(0).toUpperCase();

    if (dashboardGreeting) {
        dashboardGreeting.textContent = `Good morning, ${currentUser.userName} 👋`;
    }

    if (dateDisplay) {
        let now = new Date();
        let options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateDisplay.textContent = now.toLocaleDateString('en-US', options);
    }

    renderHealthEnergyScoreUI();
}

function showToast(message, type = "info") {
    let container = document.getElementById("toast-container");
    if (!container) {
        container = document.createElement("div");
        container.id = "toast-container";
        container.className = "toast-container";
        document.body.appendChild(container);
    }

    let toast = document.createElement("div");
    toast.className = `toast ${type}`;
    
    let icon = "ℹ️";
    if (type === "success") icon = "✓";
    if (type === "danger") icon = "⚠️";

    toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transform = "translateY(10px)";
        toast.style.transition = "all 0.3s ease";
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function formatTime12Hour(time24) {
    if (!time24) return "";
    let parts = time24.split(":");
    let hours = parseInt(parts[0], 10);
    let minutes = parts[1];
    let ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12;
    hours = hours ? hours : 12;
    return `${hours}:${minutes} ${ampm}`;
}

function highlightActiveNav() {
    let currentPath = window.location.pathname.split("/").pop();
    if (!currentPath || currentPath === "") {
        currentPath = "index.html";
    }

    let menuLinks = document.querySelectorAll(".menu-link");
    menuLinks.forEach(item => {
        let href = item.getAttribute("href");
        if (href === currentPath) {
            item.classList.add("active");
        } else {
            item.classList.remove("active");
        }
    });
}

function initMobileSidebar() {
    let menuBtn = document.getElementById("menu-toggle-btn");
    let sidebar = document.getElementById("sidebar");
    let overlay = document.getElementById("sidebar-overlay");

    if (menuBtn && sidebar && overlay) {
        menuBtn.addEventListener("click", () => {
            sidebar.classList.toggle("mobile-open");
            overlay.classList.toggle("active");
        });

        overlay.addEventListener("click", () => {
            sidebar.classList.remove("mobile-open");
            overlay.classList.remove("active");
        });
    }
}

document.addEventListener("DOMContentLoaded", () => {
    initThemeToggle();
    let currentUser = getCurrentUser();
    if (currentUser) {
        initializeUserSampleData(currentUser.userId);
        updateUserProfileUI();
    }
    highlightActiveNav();
    initMobileSidebar();
    initScrollableBackground();
    initScrollReveal();
});
