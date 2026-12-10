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
    setupProfileEditorAndBackup();
}

/**
 * Display active user profile details on Settings page
 */
function renderUserProfileDetails() {
    let currentUser = getCurrentUser();
    if (!currentUser) return;

    let nameElem = document.getElementById("settings-user-name");
    let idElem = document.getElementById("settings-user-id");
    let extraLabel = document.getElementById("settings-extra-label");
    let extraVal = document.getElementById("settings-extra-value");

    if (nameElem) nameElem.textContent = currentUser.userName;
    if (idElem) idElem.textContent = `${currentUser.userId} • ${currentUser.role || "Patient"}`;

    if (extraLabel && extraVal) {
        if (currentUser.role === "Doctor") {
            extraLabel.textContent = "Clinical Practice";
            extraVal.textContent = `${currentUser.specialization || "General Medicine"} • ${currentUser.hospital || "MediTrack Network"}`;
        } else {
            extraLabel.textContent = "Age & Blood Group";
            extraVal.textContent = `${currentUser.age || 26} yrs • ${currentUser.bloodGroup || "O+"}`;
        }
    }
}

function setupProfileEditorAndBackup() {
    const editBtn = document.getElementById("edit-profile-btn");
    const modal = document.getElementById("edit-profile-modal");
    const closeBtn = document.getElementById("profile-modal-close");
    const cancelBtn = document.getElementById("profile-modal-cancel");
    const form = document.getElementById("edit-profile-form");
    const exportBtn = document.getElementById("export-backup-btn");

    const closeModal = () => { if (modal) modal.classList.remove("active"); };

    if (editBtn && modal) {
        editBtn.addEventListener("click", () => {
            const user = getCurrentUser();
            if (!user) return;
            document.getElementById("profile-edit-name").value = user.userName || "";
            const isDoc = user.role === "Doctor";
            document.getElementById("profile-patient-fields").style.display = isDoc ? "none" : "grid";
            document.getElementById("profile-doctor-fields").style.display = isDoc ? "flex" : "none";
            if (isDoc) {
                document.getElementById("profile-edit-spec").value = user.specialization || "";
            } else {
                document.getElementById("profile-edit-age").value = user.age || 26;
                document.getElementById("profile-edit-blood").value = user.bloodGroup || "O+";
            }
            modal.classList.add("active");
        });
    }

    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    if (cancelBtn) cancelBtn.addEventListener("click", closeModal);

    if (form) {
        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const user = getCurrentUser();
            if (!user || typeof FirebaseAuthService === "undefined") return;
            const updates = { userName: document.getElementById("profile-edit-name").value.trim() };
            if (user.role === "Doctor") {
                updates.specialization = document.getElementById("profile-edit-spec").value.trim();
            } else {
                updates.age = parseInt(document.getElementById("profile-edit-age").value, 10) || 26;
                updates.bloodGroup = document.getElementById("profile-edit-blood").value;
            }
            FirebaseAuthService.updateCurrentUserProfile(updates);
            renderUserProfileDetails();
            if (typeof updateUserProfileUI === "function") updateUserProfileUI();
            closeModal();
            showToast("Profile updated!", "success");
        });
    }

    if (exportBtn) {
        exportBtn.addEventListener("click", () => {
            const user = getCurrentUser();
            if (!user) return;
            const payload = {
                exportedAt: new Date().toISOString(),
                profile: { userId: user.userId, userName: user.userName, role: user.role },
                medicines: getUserMedicines(),
                vitals: getUserHealthReadings(),
                logs: getUserMedicineLogs()
            };
            const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `MediTrack_Backup_${user.userId}.json`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
            showToast("Health data backup exported.", "success");
        });
    }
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
                "Are you sure you want to delete ALL your medicines, health vitals, and history records? Other accounts on this device will not be affected.",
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
