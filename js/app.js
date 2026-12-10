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

            if (typeof MediNative !== "undefined") {
                MediNative.syncStatusBar(nextTheme);
                MediNative.haptic("light");
            }

            showToast(`Switched to ${nextTheme === "dark" ? "Dark Mode" : "Light Mode"}`, "info");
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

function escapeHTML(str) {
    if (!str) return "";
    return String(str).replace(/[&<>'"]/g,
        tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
}

function getTimeGreeting() {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
}

function updateUserProfileUI() {
    let currentUser = getCurrentUser();
    if (!currentUser) return;

    let userNameElem = document.getElementById("sidebar-user-name");
    let userIdElem = document.getElementById("sidebar-user-status");
    let avatarElem = document.getElementById("sidebar-user-avatar");
    let dashboardGreeting = document.getElementById("dashboard-user-greeting");
    let dateDisplay = document.getElementById("current-date-display");

    if (userNameElem) userNameElem.textContent = currentUser.userName;
    if (userIdElem) {
        userIdElem.textContent = currentUser.role === "Doctor"
            ? `${currentUser.specialization || "Specialist"} • ${currentUser.userId}`
            : `ID: ${currentUser.userId}`;
    }
    if (avatarElem) avatarElem.textContent = currentUser.userName.charAt(0).toUpperCase();

    if (dashboardGreeting) {
        const firstName = currentUser.userName.split(" ")[0];
        dashboardGreeting.textContent = `${getTimeGreeting()}, ${firstName} 👋`;
    }

    if (dateDisplay) {
        let now = new Date();
        let options = { weekday: 'short', month: 'short', day: 'numeric' };
        dateDisplay.textContent = now.toLocaleDateString('en-US', options);
    }

    renderHealthEnergyScoreUI();
    updateNotificationBadge();
}

function getPendingNotifications() {
    const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
    if (!user) return [];
    const items = [];
    const meds = getUserMedicines();
    meds.filter(m => !m.isTaken).forEach(m => {
        items.push({
            id: `med_${m.id}`,
            title: `Dose Pending: ${m.name}`,
            sub: `${m.dosage} • Scheduled at ${formatTime12Hour(m.time) || m.time}`,
            href: "medicines.html",
            badge: "Medication"
        });
    });

    if (typeof firestoreDB !== "undefined") {
        const rx = firestoreDB.getCollection("prescriptions").filter(r => r.patientId === user.userId);
        rx.slice(0, 2).forEach(r => {
            items.push({
                id: `rx_${r.id}`,
                title: `Rx by ${r.doctorName || "Doctor"}`,
                sub: `${r.medicineName} (${r.dosage}) • ${r.frequency || ""}`,
                href: "medicines.html",
                badge: "Prescription"
            });
        });
    }

    const vitals = getUserHealthReadings();
    if (vitals.length === 0) {
        items.push({
            id: "vit_empty",
            title: "Log Today's Vitals",
            sub: "Record BP, heart rate, and SpO2 to keep your Health Score accurate.",
            href: "vitals.html",
            badge: "Reminder"
        });
    }
    return items;
}

function updateNotificationBadge() {
    const count = getPendingNotifications().length;
    document.querySelectorAll(".notif-badge-dot").forEach(dot => {
        dot.style.display = count > 0 ? "flex" : "none";
        dot.textContent = count > 9 ? "9+" : String(count);
    });
}

function toggleNotificationDrawer() {
    let drawer = document.getElementById("notif-drawer");
    if (!drawer) {
        drawer = document.createElement("div");
        drawer.id = "notif-drawer";
        drawer.className = "notif-drawer";
        document.body.appendChild(drawer);
    }

    if (drawer.classList.contains("active")) {
        drawer.classList.remove("active");
        return;
    }

    const items = getPendingNotifications();
    drawer.innerHTML = `
        <div class="notif-drawer-card">
            <div class="notif-drawer-head">
                <div>
                    <div style="font-weight:800;font-size:16px;">Care Notifications</div>
                    <div style="font-size:12px;color:var(--text-secondary);">${items.length} active update${items.length === 1 ? "" : "s"}</div>
                </div>
                <button class="notif-close-btn" aria-label="Close notifications">&times;</button>
            </div>
            <div class="notif-drawer-list">
                ${items.length === 0
                    ? `<div style="padding:28px;text-align:center;color:var(--text-secondary);font-size:13.5px;">All caught up! Your daily medicines &amp; vitals are on track.</div>`
                    : items.map(n => `
                        <a href="${n.href}" class="notif-item">
                            <span class="badge badge-info" style="align-self:flex-start;">${n.badge}</span>
                            <div style="font-weight:700;font-size:14px;color:var(--text-primary);margin-top:4px;">${n.title}</div>
                            <div style="font-size:12.5px;color:var(--text-secondary);">${n.sub}</div>
                        </a>
                    `).join("")
                }
            </div>
        </div>
    `;
    drawer.querySelector(".notif-close-btn").addEventListener("click", () => drawer.classList.remove("active"));
    drawer.addEventListener("click", (e) => {
        if (e.target === drawer) drawer.classList.remove("active");
    });
    drawer.classList.add("active");
    if (typeof MediNative !== "undefined") MediNative.haptic("light");
}

function initMobileTopBarNotifications() {
    const topBar = document.querySelector(".mobile-top-bar");
    if (!topBar) return;
    const rightGroup = topBar.lastElementChild;
    if (!rightGroup || rightGroup.querySelector(".notif-bell-btn")) return;

    const bellBtn = document.createElement("button");
    bellBtn.className = "notif-bell-btn";
    bellBtn.setAttribute("aria-label", "Notifications");
    bellBtn.innerHTML = `
        <svg class="icon-svg sm" viewBox="0 0 24 24"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
        <span class="notif-badge-dot" style="display:none;">0</span>
    `;
    bellBtn.addEventListener("click", toggleNotificationDrawer);
    rightGroup.insertBefore(bellBtn, rightGroup.firstChild);
    updateNotificationBadge();
}

function showToast(message, type = "info") {
    if (typeof MediNative !== "undefined") {
        if (type === "success") MediNative.haptic("success");
        else if (type === "danger") MediNative.haptic("warning");
    }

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

function initMobileBottomNav() {
    if (!document.querySelector(".app-layout")) return;
    if (document.querySelector(".mobile-bottom-nav")) return;

    let currentPath = window.location.pathname.split("/").pop() || "index.html";
    let currentUser = typeof getCurrentUser === "function" ? getCurrentUser() : null;
    let isDoctor = currentUser && (currentUser.role || "").toLowerCase() === "doctor";

    const navItems = isDoctor
        ? [
            { href: "doctor.html", label: "Patients", icon: `<path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><polyline points="17 11 19 13 23 9"/>` },
            { href: "ai-services.html", label: "AI & OCR", icon: `<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm1 14h-2v-2h2zm0-4h-2V7h2z"/>` },
            { href: "history.html", label: "History", icon: `<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>` },
            { href: "settings.html", label: "Profile", icon: `<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>` }
        ]
        : [
            { href: "index.html", label: "Home", icon: `<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>` },
            { href: "medicines.html", label: "Meds", icon: `<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>` },
            { href: "vitals.html", label: "Vitals", icon: `<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>` },
            { href: "ai-services.html", label: "AI Care", icon: `<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm1 14h-2v-2h2zm0-4h-2V7h2z"/>` },
            { href: "settings.html", label: "Profile", icon: `<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>` }
        ];

    const nav = document.createElement("nav");
    nav.className = "mobile-bottom-nav";
    nav.setAttribute("aria-label", "Mobile navigation");
    nav.innerHTML = navItems.map(item => `
        <a href="${item.href}" class="mobile-bottom-nav-item ${currentPath === item.href ? "active" : ""}">
            <svg viewBox="0 0 24 24">${item.icon}</svg>
            <span>${item.label}</span>
        </a>
    `).join("");

    nav.querySelectorAll("a").forEach(a => {
        a.addEventListener("click", () => {
            if (typeof MediNative !== "undefined") MediNative.haptic("light");
        });
    });

    document.body.appendChild(nav);
}

function adaptSidebarForApp() {
    const isNative = typeof MediNative !== "undefined" && MediNative.isNative();
    if (isNative) {
        const landingLinks = document.querySelectorAll('.sidebar-menu a[href="landing.html"]');
        landingLinks.forEach(el => {
            el.style.display = "none";
        });
    }
}

function initPWAAndInstallPrompt() {
    const isCapacitor = typeof window.Capacitor !== "undefined";
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;

    if ("serviceWorker" in navigator && !isCapacitor && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
        navigator.serviceWorker.register("sw.js").catch(() => {});
    }

    if (isCapacitor || isStandalone) return;

    let deferredPrompt = null;
    window.addEventListener("beforeinstallprompt", (e) => {
        e.preventDefault();
        deferredPrompt = e;
        if (sessionStorage.getItem("pwa_dismissed") === "1") return;

        let banner = document.getElementById("pwa-install-banner");
        if (!banner) {
            banner = document.createElement("div");
            banner.id = "pwa-install-banner";
            banner.className = "pwa-install-banner";
            banner.innerHTML = `
                <div style="display:flex;align-items:center;gap:10px;">
                    <div class="brand-logo-sq" style="width:36px;height:36px;border-radius:10px;flex-shrink:0;">
                        <svg class="icon-svg sm" viewBox="0 0 24 24"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                    </div>
                    <div>
                        <div style="font-weight:700;font-size:13.5px;">Install MediTrack App</div>
                        <div style="font-size:11.5px;color:var(--text-secondary);">Offline access &amp; home screen shortcut</div>
                    </div>
                </div>
                <div style="display:flex;gap:6px;flex-shrink:0;">
                    <button id="pwa-dismiss-btn" class="btn btn-outline btn-sm" style="padding:6px 10px;min-height:36px;">Later</button>
                    <button id="pwa-install-btn" class="btn btn-primary btn-sm" style="padding:6px 12px;min-height:36px;">Install</button>
                </div>
            `;
            document.body.appendChild(banner);

            document.getElementById("pwa-dismiss-btn").addEventListener("click", () => {
                banner.classList.remove("visible");
                sessionStorage.setItem("pwa_dismissed", "1");
            });

            document.getElementById("pwa-install-btn").addEventListener("click", async () => {
                if (!deferredPrompt) return;
                deferredPrompt.prompt();
                await deferredPrompt.userChoice;
                deferredPrompt = null;
                banner.classList.remove("visible");
            });
        }
        banner.classList.add("visible");
    });
}

document.addEventListener("DOMContentLoaded", () => {
    initThemeToggle();
    let currentUser = getCurrentUser();
    if (currentUser) {
        initializeUserSampleData(currentUser.userId);
        updateUserProfileUI();
    }
    highlightActiveNav();
    adaptSidebarForApp();
    initMobileSidebar();
    initMobileTopBarNotifications();
    initMobileBottomNav();
    initPWAAndInstallPrompt();
    initScrollableBackground();
    initScrollReveal();
});
