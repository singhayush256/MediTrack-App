/* 
  MediTrack - Simple Personal Health Companion
  vitals.js: Material 3 health readings display, metric surfaces, and history list.
*/

let healthReadings = [];

document.addEventListener("DOMContentLoaded", () => {
    healthReadings = getUserHealthReadings();

    if (document.getElementById("vitals-form")) {
        initVitalsPage();
    }

    if (document.getElementById("dashboard-latest-vitals")) {
        renderDashboardVitals();
    }
});

function initVitalsPage() {
    renderLatestVitals();
    renderVitalsHistoryTable();
    renderVitalsChart();

    let addVitalsBtn = document.getElementById("add-vitals-btn");
    let closeBtn = document.getElementById("vitals-modal-close");
    let cancelBtn = document.getElementById("vitals-modal-cancel");

    if (addVitalsBtn) addVitalsBtn.addEventListener("click", openAddVitalsModal);
    if (closeBtn) closeBtn.addEventListener("click", closeVitalsModal);
    if (cancelBtn) cancelBtn.addEventListener("click", closeVitalsModal);

    let form = document.getElementById("vitals-form");
    if (form) form.addEventListener("submit", handleVitalsFormSubmit);
}

function renderLatestVitals() {
    let latestContainer = document.getElementById("latest-vitals-grid");
    if (!latestContainer) return;

    healthReadings = getUserHealthReadings();

    if (healthReadings.length === 0) {
        latestContainer.innerHTML = `
            <div style="grid-column: 1 / -1; padding: 36px; text-align: center; color: var(--text-secondary); background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-lg);">
                <div style="font-size: 15px; font-weight: 600; margin-bottom: 8px;">No health vitals recorded yet</div>
                <div style="font-size: 13px; margin-bottom: 20px;">Record your weight, BP, SpO₂, and heart rate to monitor changes.</div>
                <button class="btn btn-primary" onclick="openAddVitalsModal()">+ Add Reading</button>
            </div>
        `;
        return;
    }

    let latest = healthReadings[0];

    latestContainer.innerHTML = `
        <div class="metric-surface">
            <div class="metric-label">Weight</div>
            <div class="metric-val">${latest.weight} <span class="metric-unit">kg</span></div>
        </div>

        <div class="metric-surface">
            <div class="metric-label">Blood Pressure</div>
            <div class="metric-val">${latest.systolic}/${latest.diastolic} <span class="metric-unit">mmHg</span></div>
        </div>

        <div class="metric-surface">
            <div class="metric-label">SpO₂ Oxygen</div>
            <div class="metric-val">${latest.oxygen}%</div>
        </div>

        <div class="metric-surface">
            <div class="metric-label">Heart Rate</div>
            <div class="metric-val">${latest.heartRate} <span class="metric-unit">BPM</span></div>
        </div>

        <div class="metric-surface">
            <div class="metric-label">Temperature</div>
            <div class="metric-val">${latest.temperature}°C</div>
        </div>
    `;
}

function renderVitalsHistoryTable() {
    let container = document.getElementById("vitals-history-list");
    if (!container) return;

    healthReadings = getUserHealthReadings();

    if (healthReadings.length === 0) {
        container.innerHTML = "";
        return;
    }

    let html = `
        <div class="clean-list">
            <div style="padding: 16px 20px; font-size: 15px; font-weight: 700; border-bottom: 1px solid var(--border-subtle);">
                Vitals History Log
            </div>
    `;

    healthReadings.forEach(reading => {
        html += `
            <div class="list-row">
                <div class="row-left">
                    <div style="font-size: 13px; font-weight: 600; color: var(--text-secondary); min-width: 100px;">
                        ${reading.date}
                    </div>
                    <div>
                        <div class="row-title">Weight: ${reading.weight} kg • BP: ${reading.systolic}/${reading.diastolic} mmHg</div>
                        <div class="row-sub">SpO₂: ${reading.oxygen}% • HR: ${reading.heartRate} BPM • Temp: ${reading.temperature}°C</div>
                    </div>
                </div>

                <button class="btn btn-danger btn-sm" onclick="deleteVitalReading(${reading.id})" title="Delete">
                    <svg class="icon-svg sm" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                </button>
            </div>
        `;
    });

    html += `</div>`;

    container.innerHTML = html;
}

function renderDashboardVitals() {
    let weightElem = document.getElementById("summary-current-weight");
    let bpElem = document.getElementById("summary-latest-bp");
    let cardContainer = document.getElementById("dashboard-latest-vitals");

    healthReadings = getUserHealthReadings();

    if (healthReadings.length > 0) {
        let latest = healthReadings[0];
        if (weightElem) weightElem.innerHTML = `${latest.weight} <span class="metric-unit">kg</span>`;
        if (bpElem) bpElem.textContent = `${latest.systolic}/${latest.diastolic}`;

        if (cardContainer) {
            cardContainer.innerHTML = `
                <div class="metrics-row">
                    <div class="metric-surface">
                        <div class="metric-label">Weight</div>
                        <div class="metric-val">${latest.weight} <span class="metric-unit">kg</span></div>
                    </div>
                    <div class="metric-surface">
                        <div class="metric-label">Blood Pressure</div>
                        <div class="metric-val">${latest.systolic}/${latest.diastolic} <span class="metric-unit">mmHg</span></div>
                    </div>
                    <div class="metric-surface">
                        <div class="metric-label">SpO₂</div>
                        <div class="metric-val">${latest.oxygen}%</div>
                    </div>
                    <div class="metric-surface">
                        <div class="metric-label">Heart Rate</div>
                        <div class="metric-val">${latest.heartRate} <span class="metric-unit">BPM</span></div>
                    </div>
                </div>
            `;
        }
    } else {
        if (weightElem) weightElem.innerHTML = `-- <span class="metric-unit">kg</span>`;
        if (bpElem) bpElem.textContent = "--/--";
        if (cardContainer) {
            cardContainer.innerHTML = `
                <div style="padding: 24px; text-align: center; color: var(--text-secondary); background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-lg);">
                    <div style="font-size: 14px; margin-bottom: 12px;">No vitals recorded yet.</div>
                    <a href="vitals.html" class="btn btn-outline btn-sm">+ Record Vitals</a>
                </div>
            `;
        }
    }
}

function openAddVitalsModal() {
    let modal = document.getElementById("vitals-modal");
    let form = document.getElementById("vitals-form");
    if (form) form.reset();

    let today = new Date().toISOString().split("T")[0];
    let dateInput = document.getElementById("vital-date");
    if (dateInput) dateInput.value = today;

    if (modal) modal.classList.add("active");
}

function closeVitalsModal() {
    let modal = document.getElementById("vitals-modal");
    if (modal) modal.classList.remove("active");
}

function handleVitalsFormSubmit(event) {
    event.preventDefault();

    healthReadings = getUserHealthReadings();

    let weight = parseFloat(document.getElementById("vital-weight").value);
    let systolic = parseInt(document.getElementById("vital-systolic").value, 10);
    let diastolic = parseInt(document.getElementById("vital-diastolic").value, 10);
    let oxygen = parseInt(document.getElementById("vital-oxygen").value, 10);
    let heartRate = parseInt(document.getElementById("vital-heart-rate").value, 10);
    let temperature = parseFloat(document.getElementById("vital-temperature").value);
    let date = document.getElementById("vital-date").value;

    if (isNaN(weight) || isNaN(systolic) || isNaN(diastolic) || isNaN(oxygen) || isNaN(heartRate) || isNaN(temperature)) {
        showToast("Please enter valid numerical values.", "danger");
        return;
    }

    let now = new Date();
    let timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    let newReading = {
        id: Date.now(),
        date: date,
        time: timeStr,
        weight: weight,
        systolic: systolic,
        diastolic: diastolic,
        oxygen: oxygen,
        heartRate: heartRate,
        temperature: temperature
    };

    healthReadings.unshift(newReading);
    saveUserHealthReadings(healthReadings);

    showToast("Health reading saved successfully!", "success");

    closeVitalsModal();
    renderLatestVitals();
    renderVitalsHistoryTable();
    renderDashboardVitals();
    renderVitalsChart();
    if (typeof updateNotificationBadge === "function") updateNotificationBadge();
}

function deleteVitalReading(id) {
    healthReadings = getUserHealthReadings().filter(r => r.id !== id);
    saveUserHealthReadings(healthReadings);
    showToast("Reading deleted.", "info");

    renderLatestVitals();
    renderVitalsHistoryTable();
    renderDashboardVitals();
    renderVitalsChart();
    if (typeof updateNotificationBadge === "function") updateNotificationBadge();
}

let vitalsChartInstance = null;

function renderOfflineSVGBPTrend(container, labels, systolicData, diastolicData) {
    const w = 520;
    const h = 210;
    const padX = 28;
    const padY = 24;
    const minV = 55;
    const maxV = 165;
    const plotW = w - padX * 2;
    const plotH = h - padY * 2;
    const count = Math.max(labels.length, 1);

    const toY = (val) => padY + plotH - ((Math.min(Math.max(val, minV), maxV) - minV) / (maxV - minV)) * plotH;
    const toX = (idx) => count === 1 ? padX + plotW / 2 : padX + (idx / (count - 1)) * plotW;

    const sysPts = systolicData.map((v, i) => `${toX(i).toFixed(1)},${toY(v).toFixed(1)}`).join(" ");
    const diaPts = diastolicData.map((v, i) => `${toX(i).toFixed(1)},${toY(v).toFixed(1)}`).join(" ");

    const sysDots = systolicData.map((v, i) => `<circle cx="${toX(i).toFixed(1)}" cy="${toY(v).toFixed(1)}" r="4.5" fill="#1a73e8" />`).join("");
    const diaDots = diastolicData.map((v, i) => `<circle cx="${toX(i).toFixed(1)}" cy="${toY(v).toFixed(1)}" r="4.5" fill="#34a853" />`).join("");

    container.innerHTML = `
        <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:100%;display:block;">
            <line x1="${padX}" y1="${toY(140)}" x2="${w - padX}" y2="${toY(140)}" stroke="var(--border-subtle)" stroke-dasharray="4" />
            <line x1="${padX}" y1="${toY(120)}" x2="${w - padX}" y2="${toY(120)}" stroke="var(--border-subtle)" stroke-dasharray="4" />
            <line x1="${padX}" y1="${toY(80)}" x2="${w - padX}" y2="${toY(80)}" stroke="var(--border-subtle)" stroke-dasharray="4" />
            <polyline fill="none" stroke="#1a73e8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${sysPts}" />
            <polyline fill="none" stroke="#34a853" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${diaPts}" />
            ${sysDots}
            ${diaDots}
        </svg>
        <div style="display:flex;justify-content:center;gap:18px;font-size:12px;color:var(--text-secondary);margin-top:4px;">
            <span><strong style="color:#1a73e8;">●</strong> Systolic (${systolicData[systolicData.length - 1]} mmHg)</span>
            <span><strong style="color:#34a853;">●</strong> Diastolic (${diastolicData[diastolicData.length - 1]} mmHg)</span>
        </div>
    `;
}

function renderVitalsChart() {
    const canvas = document.getElementById("vitals-chart-canvas");
    const container = document.getElementById("vitals-chart-container") || (canvas ? canvas.parentElement : null);
    if (!container) return;

    const readings = getUserHealthReadings().slice(0, 10).reverse();

    const labels = readings.length > 0 ? readings.map(r => r.date) : ["Day 1", "Day 2", "Day 3", "Day 4", "Day 5"];
    const systolicData = readings.length > 0 ? readings.map(r => r.systolic) : [120, 118, 122, 119, 118];
    const diastolicData = readings.length > 0 ? readings.map(r => r.diastolic) : [80, 78, 82, 79, 78];

    if (!canvas || typeof Chart === "undefined") {
        renderOfflineSVGBPTrend(container, labels, systolicData, diastolicData);
        return;
    }

    if (vitalsChartInstance) {
        vitalsChartInstance.destroy();
    }

    const ctx = canvas.getContext("2d");
    vitalsChartInstance = new Chart(ctx, {
        type: "line",
        data: {
            labels: labels,
            datasets: [
                {
                    label: "Systolic BP (mmHg)",
                    data: systolicData,
                    borderColor: "#1a73e8",
                    backgroundColor: "rgba(26, 115, 232, 0.1)",
                    borderWidth: 3,
                    fill: true,
                    tension: 0.3
                },
                {
                    label: "Diastolic BP (mmHg)",
                    data: diastolicData,
                    borderColor: "#34a853",
                    backgroundColor: "rgba(52, 168, 83, 0.1)",
                    borderWidth: 3,
                    fill: true,
                    tension: 0.3
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: "top" }
            },
            scales: {
                y: { min: 60, max: 160 }
            }
        }
    });
}
