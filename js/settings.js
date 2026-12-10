/* 
  MediTrack - Simple Personal Health Companion
  settings.js: User settings, profile summary, and safe data management with confirmation modals.
*/

let pendingClearAction = null; // Holds function to execute if user confirms modal

document.addEventListener("DOMContentLoaded", () => {
    if (document.getElementById("settings-page-container")) {
        initSettingsPage();
    }
});

function initSettingsPage() {
    renderUserProfileDetails();
    setupDataManagementButtons();
}

/**
 * Display active user profile details on Settings page
 */
function renderUserProfileDetails() {
    let currentUser = getCurrentUser();
    if (!currentUser) return;

    let nameElem = document.getElementById("settings-user-name");
    let idElem = document.getElementById("settings-user-id");

    if (nameElem) nameElem.textContent = currentUser.userName;
    if (idElem) idElem.textContent = currentUser.userId;
}

/**
 * Setup Clear Data button event listeners and confirmation modal handlers
 */
function setupDataManagementButtons() {
    let clearMedsBtn = document.getElementById("clear-meds-btn");
    let clearVitalsBtn = document.getElementById("clear-vitals-btn");
    let clearHistoryBtn = document.getElementById("clear-history-btn");
    let clearAllBtn = document.getElementById("clear-all-btn");

    let modalCloseBtn = document.getElementById("confirm-modal-close");
    let modalCancelBtn = document.getElementById("confirm-modal-cancel");
    let modalConfirmBtn = document.getElementById("confirm-modal-delete");

    if (clearMedsBtn) {
        clearMedsBtn.addEventListener("click", () => {
            openConfirmModal(
                "Clear Medicine Data",
                "Are you sure you want to delete all your saved medicine entries? This action cannot be undone.",
                clearMedicineData
            );
        });
    }

    if (clearVitalsBtn) {
        clearVitalsBtn.addEventListener("click", () => {
            openConfirmModal(
                "Clear Health Vitals",
                "Are you sure you want to delete all your recorded health vitals? This action cannot be undone.",
                clearHealthData
            );
        });
    }

    if (clearHistoryBtn) {
        clearHistoryBtn.addEventListener("click", () => {
            openConfirmModal(
                "Clear Medicine History",
                "Are you sure you want to clear your medicine activity log history?",
                clearMedicineLogsData
            );
        });
    }

    if (clearAllBtn) {
        clearAllBtn.addEventListener("click", () => {
            openConfirmModal(
                "⚠️ DANGER: Clear ALL My Data",
                "Are you sure you want to delete ALL your medicines, health vitals, and history records? Other demo user accounts will NOT be affected.",
                clearAllUserData
            );
        });
    }

    if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeConfirmModal);
    if (modalCancelBtn) modalCancelBtn.addEventListener("click", closeConfirmModal);

    if (modalConfirmBtn) {
        modalConfirmBtn.addEventListener("click", () => {
            if (typeof pendingClearAction === "function") {
                pendingClearAction();
            }
            closeConfirmModal();
        });
    }
}

/**
 * Open confirmation modal dialog with custom title and message
 */
function openConfirmModal(title, message, actionFunction) {
    let modal = document.getElementById("confirm-modal");
    let titleElem = document.getElementById("confirm-modal-title");
    let msgElem = document.getElementById("confirm-modal-message");

    if (titleElem) titleElem.textContent = title;
    if (msgElem) msgElem.textContent = message;

    pendingClearAction = actionFunction;

    if (modal) modal.classList.add("active");
}

function closeConfirmModal() {
    let modal = document.getElementById("confirm-modal");
    if (modal) modal.classList.remove("active");
    pendingClearAction = null;
}

// -------------------------------------------------------------
// DATA DELETION ACTION FUNCTIONS (SCOPED TO CURRENT USER ONLY)
// -------------------------------------------------------------

function clearMedicineData() {
    let currentUser = getCurrentUser();
    if (!currentUser) return;

    localStorage.removeItem(`medicines_${currentUser.userId}`);
    showToast("All medicine data cleared for your account.", "info");
}

function clearHealthData() {
    let currentUser = getCurrentUser();
    if (!currentUser) return;

    localStorage.removeItem(`healthReadings_${currentUser.userId}`);
    showToast("All health vitals cleared for your account.", "info");
}

function clearMedicineLogsData() {
    let currentUser = getCurrentUser();
    if (!currentUser) return;

    localStorage.removeItem(`medicineLogs_${currentUser.userId}`);
    showToast("Medicine history log cleared for your account.", "info");
}

function clearAllUserData() {
    let currentUser = getCurrentUser();
    if (!currentUser) return;

    localStorage.removeItem(`medicines_${currentUser.userId}`);
    localStorage.removeItem(`healthReadings_${currentUser.userId}`);
    localStorage.removeItem(`medicineLogs_${currentUser.userId}`);

    showToast("ALL data cleared for your account.", "danger");
}
