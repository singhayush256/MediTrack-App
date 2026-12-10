/* 
  MediTrack - Simple Personal Health Companion
  medicines.js: Clean row list rendering, medicine CRUD, search/filter, and status toggle.
*/

let medicines = [];
let selectedMedicine = null;
let currentFilter = "all";
let searchQuery = "";

document.addEventListener("DOMContentLoaded", () => {
    medicines = getUserMedicines();

    if (document.getElementById("medicine-list-container")) {
        initMedicinesPage();
    }

    if (document.getElementById("dashboard-todays-medicines")) {
        renderDashboardMedicines();
        renderDashboardSummaryCards();
    }
});

function initMedicinesPage() {
    renderMedicineCards();

    let addBtn = document.getElementById("add-medicine-btn");
    if (addBtn) addBtn.addEventListener("click", openAddMedicineModal);

    let closeBtn = document.getElementById("modal-close-btn");
    let cancelBtn = document.getElementById("modal-cancel-btn");
    if (closeBtn) closeBtn.addEventListener("click", closeMedicineModal);
    if (cancelBtn) cancelBtn.addEventListener("click", closeMedicineModal);

    let form = document.getElementById("medicine-form");
    if (form) form.addEventListener("submit", handleMedicineFormSubmit);

    let searchInput = document.getElementById("search-medicine-input");
    if (searchInput) {
        searchInput.addEventListener("input", (e) => {
            searchQuery = e.target.value.toLowerCase().trim();
            renderMedicineCards();
        });
    }

    let filterPills = document.querySelectorAll(".filter-pill");
    filterPills.forEach(pill => {
        pill.addEventListener("click", (e) => {
            filterPills.forEach(p => p.classList.remove("active"));
            e.target.classList.add("active");
            currentFilter = e.target.getAttribute("data-filter");
            renderMedicineCards();
        });
    });
}

function renderAdherenceCard(allMeds) {
    const card = document.getElementById("meds-adherence-card");
    if (!card) return;
    const total = allMeds.length;
    const taken = allMeds.filter(m => m.isTaken).length;
    const pct = total > 0 ? Math.round((taken / total) * 100) : 0;
    card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
            <div>
                <div style="font-weight:800;font-size:14.5px;">Today's Medication Adherence</div>
                <div style="font-size:12.5px;color:var(--text-secondary);">${taken} of ${total} scheduled dose${total === 1 ? "" : "s"} completed</div>
            </div>
            <span class="badge ${pct >= 80 ? "badge-success" : "badge-info"}" style="font-size:13px;">${pct}%</span>
        </div>
        <div class="adherence-track">
            <div class="adherence-fill" style="width:${pct}%;"></div>
        </div>
    `;
}

function renderMedicineCards() {
    let container = document.getElementById("medicine-list-container");
    if (!container) return;

    medicines = getUserMedicines();
    renderAdherenceCard(medicines);

    let filteredList = medicines.filter(med => {
        if (currentFilter === "taken") return med.isTaken === true;
        if (currentFilter === "pending") return med.isTaken === false;
        return true;
    });

    if (searchQuery !== "") {
        filteredList = filteredList.filter(med => 
            med.name.toLowerCase().includes(searchQuery)
        );
    }

    if (filteredList.length === 0) {
        container.innerHTML = `
            <div style="padding: 40px; text-align: center; color: var(--text-secondary);">
                <div style="font-size: 16px; font-weight: 600; margin-bottom: 8px;">No medicines found</div>
                <div style="font-size: 13px; margin-bottom: 20px;">
                    ${medicines.length === 0 ? "Add your first medicine to start tracking your schedule." : "No medicines match your current search or filter."}
                </div>
                <button class="btn btn-primary" onclick="openAddMedicineModal()">+ Add Medicine</button>
            </div>
        `;
        return;
    }

    let html = "";
    filteredList.forEach(med => {
        let isTakenRow = med.isTaken ? "is-taken-row" : "";
        let statusBadge = med.isTaken ? 
            `<span class="status-pill taken">✓ Taken</span>` : 
            `<span class="status-pill pending">Pending</span>`;
        let toggleBtnText = med.isTaken ? "Taken ✓" : "Take";
        let toggleBtnClass = med.isTaken ? "btn-subtle-green" : "btn-primary";
        let rxTag = med.source ? `<span class="badge badge-info" style="font-size:10px;margin-left:6px;">${escapeHTML(med.source)}</span>` : "";

        html += `
            <div class="list-row ${isTakenRow}" style="flex-wrap:wrap;">
                <div class="row-left" style="flex:1;min-width:210px;">
                    <div style="width: 38px; height: 38px; background: var(--soft-blue); color: var(--primary-blue); border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                        <svg class="icon-svg sm" viewBox="0 0 24 24"><path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/></svg>
                    </div>
                    <div>
                        <div class="row-title">${escapeHTML(med.name)}${rxTag}</div>
                        <div class="row-sub">
                            ${escapeHTML(med.dosage)} • ${escapeHTML(med.frequency || "Daily")} • ${escapeHTML(med.foodInstruction || med.instructions || "")} • ${formatTime12Hour(med.time)}
                        </div>
                    </div>
                </div>

                <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                    ${statusBadge}
                    <button class="btn ${toggleBtnClass} btn-sm" onclick="toggleMedicineTaken(${med.id})">${toggleBtnText}</button>
                    <button class="btn btn-outline btn-sm" onclick="openEditMedicineModal(${med.id})" title="Edit">
                        <svg class="icon-svg sm" viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                    </button>
                    <button class="btn btn-danger btn-sm" onclick="deleteMedicine(${med.id})" title="Delete">
                        <svg class="icon-svg sm" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                    </button>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

function renderDashboardMedicines() {
    let container = document.getElementById("dashboard-todays-medicines");
    if (!container) return;

    medicines = getUserMedicines();

    if (medicines.length === 0) {
        container.innerHTML = `
            <div style="padding: 32px; text-align: center; color: var(--text-secondary);">
                <div style="font-size: 14px; font-weight: 600; margin-bottom: 8px;">No medicines scheduled for today</div>
                <a href="medicines.html" class="btn btn-primary btn-sm">+ Add Medicine</a>
            </div>
        `;
        return;
    }

    let html = "";
    medicines.forEach(med => {
        let isTakenRow = med.isTaken ? "is-taken-row" : "";
        let statusBadge = med.isTaken ? 
            `<span class="status-pill taken">✓ Taken</span>` : 
            `<span class="status-pill pending">Pending</span>`;
        let toggleBtnText = med.isTaken ? "Taken ✓" : "Take";
        let toggleBtnClass = med.isTaken ? "btn-subtle-green" : "btn-primary";

        html += `
            <div class="list-row ${isTakenRow}">
                <div class="row-left">
                    <div style="font-size: 13px; font-weight: 600; color: var(--primary-blue); min-width: 65px;">
                        ${formatTime12Hour(med.time)}
                    </div>
                    <div>
                        <div class="row-title">${escapeHTML(med.name)}</div>
                        <div class="row-sub">${escapeHTML(med.dosage)} • ${escapeHTML(med.foodInstruction)}</div>
                    </div>
                </div>

                <div style="display: flex; align-items: center; gap: 12px;">
                    ${statusBadge}
                    <button class="btn ${toggleBtnClass} btn-sm" onclick="toggleMedicineTaken(${med.id})">${toggleBtnText}</button>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

function renderDashboardSummaryCards() {
    let totalMedsElem = document.getElementById("summary-total-meds");
    let takenMedsElem = document.getElementById("summary-taken-meds");
    let percentElem = document.getElementById("summary-taken-percent");

    medicines = getUserMedicines();

    let total = medicines.length;
    let takenCount = medicines.filter(m => m.isTaken).length;

    if (totalMedsElem) totalMedsElem.textContent = total;
    if (takenMedsElem) takenMedsElem.textContent = `${takenCount} / ${total}`;

    let percentage = total > 0 ? Math.round((takenCount / total) * 100) : 0;
    if (percentElem) percentElem.textContent = `${percentage}% completed`;
}

function openAddMedicineModal() {
    selectedMedicine = null;
    let modal = document.getElementById("medicine-modal");
    let title = document.getElementById("modal-title");
    let form = document.getElementById("medicine-form");

    if (title) title.textContent = "Add New Medicine";
    if (form) form.reset();

    let today = new Date().toISOString().split("T")[0];
    let nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

    document.getElementById("medicine-start-date").value = today;
    document.getElementById("medicine-end-date").value = nextWeek;
    document.getElementById("medicine-time").value = "09:00";

    if (modal) modal.classList.add("active");
}

function openEditMedicineModal(id) {
    medicines = getUserMedicines();
    let med = medicines.find(m => m.id === id);
    if (!med) return;

    selectedMedicine = med;
    let modal = document.getElementById("medicine-modal");
    let title = document.getElementById("modal-title");

    if (title) title.textContent = "Edit Medicine";

    document.getElementById("medicine-name").value = med.name;
    document.getElementById("medicine-dosage").value = med.dosage;
    document.getElementById("medicine-frequency").value = med.frequency;
    document.getElementById("medicine-time").value = med.time;
    document.getElementById("medicine-food").value = med.foodInstruction;
    document.getElementById("medicine-start-date").value = med.startDate;
    document.getElementById("medicine-end-date").value = med.endDate;

    if (modal) modal.classList.add("active");
}

function closeMedicineModal() {
    let modal = document.getElementById("medicine-modal");
    if (modal) modal.classList.remove("active");
    selectedMedicine = null;
}

function handleMedicineFormSubmit(event) {
    event.preventDefault();

    medicines = getUserMedicines();

    let medicineName = document.getElementById("medicine-name").value.trim();
    let dosage = document.getElementById("medicine-dosage").value.trim();
    let frequency = document.getElementById("medicine-frequency").value;
    let medicineTime = document.getElementById("medicine-time").value;
    let foodInstruction = document.getElementById("medicine-food").value;
    let startDate = document.getElementById("medicine-start-date").value;
    let endDate = document.getElementById("medicine-end-date").value;

    if (!medicineName || !dosage || !medicineTime) {
        showToast("Please fill in all required fields.", "danger");
        return;
    }

    if (selectedMedicine) {
        let index = medicines.findIndex(m => m.id === selectedMedicine.id);
        if (index !== -1) {
            medicines[index].name = medicineName;
            medicines[index].dosage = dosage;
            medicines[index].frequency = frequency;
            medicines[index].time = medicineTime;
            medicines[index].foodInstruction = foodInstruction;
            medicines[index].startDate = startDate;
            medicines[index].endDate = endDate;
        }
        showToast("Medicine updated successfully!", "success");
    } else {
        let newMedicine = {
            id: Date.now(),
            name: medicineName,
            dosage: dosage,
            frequency: frequency,
            time: medicineTime,
            foodInstruction: foodInstruction,
            startDate: startDate,
            endDate: endDate,
            isTaken: false
        };

        medicines.push(newMedicine);
        showToast("New medicine added successfully!", "success");
    }

    saveUserMedicines(medicines);

    closeMedicineModal();
    renderMedicineCards();
    renderDashboardMedicines();
    renderDashboardSummaryCards();
    if (typeof updateNotificationBadge === "function") updateNotificationBadge();
}

function toggleMedicineTaken(id) {
    medicines = getUserMedicines();
    let med = medicines.find(m => m.id === id);
    if (!med) return;

    med.isTaken = !med.isTaken;
    saveUserMedicines(medicines);

    let logs = getUserMedicineLogs();
    let now = new Date();
    let dateStr = now.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    let timeStr = formatTime12Hour(med.time);

    if (med.isTaken) {
        logs.unshift({
            id: Date.now(),
            medicineId: med.id,
            name: med.name,
            dosage: med.dosage,
            status: "Taken",
            date: dateStr,
            time: timeStr
        });
        showToast(`${med.name} marked as taken!`, "success");
    } else {
        showToast(`${med.name} status updated to pending.`, "info");
    }
    saveUserMedicineLogs(logs);

    renderMedicineCards();
    renderDashboardMedicines();
    renderDashboardSummaryCards();
    if (typeof updateNotificationBadge === "function") updateNotificationBadge();
}

function deleteMedicine(id) {
    medicines = getUserMedicines();
    let med = medicines.find(m => m.id === id);
    if (!med) return;

    medicines = medicines.filter(m => m.id !== id);
    saveUserMedicines(medicines);
    showToast(`${med.name} removed from schedule.`, "info");

    renderMedicineCards();
    renderDashboardMedicines();
    renderDashboardSummaryCards();
    if (typeof updateNotificationBadge === "function") updateNotificationBadge();
}

function escapeHTML(str) {
    if (!str) return "";
    return str.replace(/[&<>'"]/g, 
        tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
}
