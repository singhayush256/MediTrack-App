/* 
  MediTrack - Simple Personal Health Companion
  history.js: Minimal timeline rendering for medicine activity logs and vitals history.
*/

document.addEventListener("DOMContentLoaded", () => {
    if (document.getElementById("history-timeline-container")) {
        initHistoryPage();
    }
});

let currentHistoryTab = "all";

function initHistoryPage() {
    renderHistoryTimeline();

    let filterPills = document.querySelectorAll(".history-tab-btn");
    filterPills.forEach(btn => {
        btn.addEventListener("click", (e) => {
            filterPills.forEach(b => b.classList.remove("active"));
            e.target.classList.add("active");
            currentHistoryTab = e.target.getAttribute("data-tab");
            renderHistoryTimeline();
        });
    });

    let clearBtn = document.getElementById("clear-history-page-btn");
    if (clearBtn) {
        clearBtn.addEventListener("click", clearUserHistory);
    }

    let exportBtn = document.getElementById("export-history-btn");
    if (exportBtn) {
        exportBtn.addEventListener("click", exportHealthSummary);
    }
}

async function exportHealthSummary() {
    const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
    const meds = typeof getUserMedicines === "function" ? getUserMedicines() : [];
    const logs = typeof getUserMedicineLogs === "function" ? getUserMedicineLogs() : [];
    const vitals = typeof getUserHealthReadings === "function" ? getUserHealthReadings() : [];

    const lines = [
        `MediTrack Health Report — ${user ? user.userName : "Patient"} (${user ? user.userId : ""})`,
        `Generated: ${new Date().toLocaleString()}`,
        "",
        `Active Medicines (${meds.length}):`,
        ...meds.map(m => `- ${m.name} (${m.dosage}) at ${m.time} [${m.isTaken ? "Taken" : "Pending"}]`),
        "",
        `Recent Vitals (${vitals.length}):`,
        ...vitals.slice(0, 5).map(v => `- ${v.date}: BP ${v.systolic}/${v.diastolic} mmHg, HR ${v.heartRate} bpm, SpO2 ${v.oxygen}%, Weight ${v.weight} kg`),
        "",
        `Recent Dose Logs (${logs.length}):`,
        ...logs.slice(0, 10).map(l => `- ${l.date} ${l.time}: ${l.name} (${l.dosage}) - ${l.status}`)
    ];
    const reportText = lines.join("\n");

    if (navigator.share) {
        try {
            await navigator.share({ title: "MediTrack Health Report", text: reportText });
            return;
        } catch (e) {}
    }

    const blob = new Blob([reportText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `MediTrack_Report_${new Date().toISOString().split("T")[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Health report exported.", "success");
}

function renderHistoryTimeline() {
    let container = document.getElementById("history-timeline-container");
    if (!container) return;

    let medicineLogs = getUserMedicineLogs();
    let healthReadings = getUserHealthReadings();

    let displayMeds = (currentHistoryTab === "all" || currentHistoryTab === "medicines");
    let displayVitals = (currentHistoryTab === "all" || currentHistoryTab === "vitals");

    if ((!displayMeds || medicineLogs.length === 0) && (!displayVitals || healthReadings.length === 0)) {
        container.innerHTML = `
            <div style="padding: 40px; text-align: center; color: var(--text-secondary); background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-lg);">
                <div style="font-size: 16px; font-weight: 600; margin-bottom: 8px;">No history records found</div>
                <div style="font-size: 13px;">Your medicine intake logs and health reading history will appear here.</div>
            </div>
        `;
        return;
    }

    let html = "";

    if (displayMeds && medicineLogs.length > 0) {
        html += `
            <div class="clean-list" style="margin-bottom: 24px;">
                <div style="padding: 16px 20px; font-size: 15px; font-weight: 700; border-bottom: 1px solid var(--border-subtle);">
                    Medicine Activity Log
                </div>
        `;

        medicineLogs.forEach(log => {
            html += `
                <div class="list-row">
                    <div class="row-left">
                        <span class="status-pill taken">✓ Taken</span>
                        <div>
                            <div class="row-title">${escapeHTML(log.name)} (${escapeHTML(log.dosage)})</div>
                            <div class="row-sub">Intake logged on ${log.date} at ${log.time}</div>
                        </div>
                    </div>
                </div>
            `;
        });

        html += `</div>`;
    }

    if (displayVitals && healthReadings.length > 0) {
        html += `
            <div class="clean-list">
                <div style="padding: 16px 20px; font-size: 15px; font-weight: 700; border-bottom: 1px solid var(--border-subtle);">
                    Health Vitals Readings Log
                </div>
        `;

        healthReadings.forEach(reading => {
            html += `
                <div class="list-row">
                    <div class="row-left">
                        <div style="font-size: 13px; font-weight: 600; color: var(--primary-blue); min-width: 90px;">${reading.date}</div>
                        <div>
                            <div class="row-title">Weight: ${reading.weight} kg • BP: ${reading.systolic}/${reading.diastolic} mmHg</div>
                            <div class="row-sub">SpO₂: ${reading.oxygen}% • HR: ${reading.heartRate} BPM • Temp: ${reading.temperature}°C</div>
                        </div>
                    </div>
                </div>
            `;
        });

        html += `</div>`;
    }

    container.innerHTML = html;
}

function clearUserHistory() {
    saveUserMedicineLogs([]);
    showToast("Medicine history cleared.", "info");
    renderHistoryTimeline();
}
