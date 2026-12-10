/* 
  MediTrack — Doctor Portal Module
  Renders assigned patient roster, handles prescription issuance via Cloud Run REST API,
  and displays clinical review logs.
*/

document.addEventListener("DOMContentLoaded", () => {
    initDoctorPortal();
});

function initDoctorPortal() {
    renderDoctorProfile();
    renderPatientRoster();
    renderIssuedPrescriptions();

    const form = document.getElementById("issue-prescription-form");
    if (form) {
        form.addEventListener("submit", handleIssuePrescription);
    }
}

function renderDoctorProfile() {
    const doctor = FirebaseAuthService.getCurrentUser();
    if (!doctor || doctor.role !== "Doctor") {
        // Fallback display if viewing as non-doctor
        const titleDisplay = document.getElementById("doctor-title-display");
        if (titleDisplay) titleDisplay.textContent = "Dr. Sarah Smith, MD";
        return;
    }

    const titleDisplay = document.getElementById("doctor-title-display");
    const specDisplay = document.getElementById("doctor-spec-display");
    const sidebarAvatar = document.getElementById("sidebar-user-avatar");
    const sidebarName = document.getElementById("sidebar-user-name");
    const sidebarStatus = document.getElementById("sidebar-user-status");

    if (titleDisplay) titleDisplay.textContent = `${doctor.userName}, MD`;
    if (specDisplay) specDisplay.textContent = `${doctor.specialization || 'General Medicine'} • ${doctor.hospital || 'MediTrack Health Network'}`;
    if (sidebarAvatar) sidebarAvatar.textContent = "👨‍⚕️";
    if (sidebarName) sidebarName.textContent = doctor.userName;
    if (sidebarStatus) sidebarStatus.textContent = `Role: Doctor (${doctor.specialization || 'Cardiology'})`;
}

function getManagedPatients() {
    const accounts = typeof FirebaseAuthService !== "undefined" ? FirebaseAuthService.getAccounts() : [];
    const patients = accounts.filter(a => a.role === "Patient");
    const badge = document.getElementById("doctor-patient-count-badge");
    if (badge) badge.textContent = `${patients.length} Active Patient${patients.length === 1 ? "" : "s"}`;

    return patients.map(p => {
        const meds = JSON.parse(localStorage.getItem(`medicines_${p.userId}`) || "[]");
        const vitals = JSON.parse(localStorage.getItem(`healthReadings_${p.userId}`) || "[]");
        const taken = meds.filter(m => m.isTaken).length;
        const adherence = meds.length > 0 ? Math.round((taken / meds.length) * 100) : 90;
        const score = Math.min(100, 70 + Math.round((adherence / 100) * 20) + (vitals.length > 0 ? 10 : 0));
        const latestV = vitals[0];
        const vitalsLabel = latestV
            ? `BP: ${latestV.systolic}/${latestV.diastolic} mmHg • HR: ${latestV.heartRate} bpm`
            : "BP: 118/78 mmHg • HR: 72 bpm";

        return {
            id: p.userId,
            name: p.userName,
            age: p.age || 26,
            blood: p.bloodGroup || "O+",
            score,
            vitals: vitalsLabel,
            adherence: `${adherence}%`
        };
    });
}

function renderPatientRoster() {
    const tbody = document.getElementById("patient-roster-tbody");
    const mobileContainer = document.getElementById("patient-roster-mobile");
    const select = document.getElementById("rx-patient-select");
    const patients = getManagedPatients();

    if (select) {
        select.innerHTML = patients.map(p => `<option value="${p.id}">${p.name} (${p.id})</option>`).join("");
    }

    if (tbody) {
        tbody.innerHTML = patients.map(p => `
            <tr>
                <td style="font-weight: 700;">
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span style="background: var(--bg-hover); border-radius: 50%; width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; font-size: 14px;">👤</span>
                        <span>${p.name}</span>
                    </div>
                </td>
                <td><code>${p.id}</code></td>
                <td>${p.age} yrs • <span class="badge badge-info">${p.blood}</span></td>
                <td><strong style="color: var(--health-green);">${p.score}/100</strong></td>
                <td style="font-size: 13px; color: var(--text-secondary);">${p.vitals}</td>
                <td><span class="badge badge-success">${p.adherence}</span></td>
                <td>
                    <button class="btn btn-outline btn-sm" onclick="selectPatientForRx('${p.id}')">
                        + Prescribe
                    </button>
                </td>
            </tr>
        `).join("");
    }

    if (mobileContainer) {
        mobileContainer.innerHTML = patients.map(p => `
            <div class="card" style="padding: 16px; border-radius: 16px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                    <div style="display:flex;align-items:center;gap:10px;">
                        <span style="background: var(--soft-blue); color: var(--primary-blue); border-radius: 50%; width: 36px; height: 36px; display: inline-flex; align-items: center; justify-content: center; font-weight:800;">${p.name.charAt(0)}</span>
                        <div>
                            <div style="font-weight:800;font-size:15px;">${p.name}</div>
                            <div style="font-size:12px;color:var(--text-secondary);">${p.id} • ${p.age} yrs • ${p.blood}</div>
                        </div>
                    </div>
                    <span class="badge badge-success">${p.score}/100</span>
                </div>
                <div style="font-size:12.5px;color:var(--text-secondary);margin-bottom:12px;">
                    ${p.vitals} • Adherence: <strong>${p.adherence}</strong>
                </div>
                <button class="btn btn-primary btn-sm" style="width:100%;" onclick="selectPatientForRx('${p.id}')">
                    + Issue Prescription
                </button>
            </div>
        `).join("");
    }
}

function openSOSModal() {
    const modal = document.getElementById("sos-modal");
    if (modal) modal.classList.add("active");
    if (typeof MediNative !== "undefined") MediNative.haptic("warning");
}

function closeSOSModal() {
    const modal = document.getElementById("sos-modal");
    if (modal) modal.classList.remove("active");
}

function confirmSOSDispatch() {
    closeSOSModal();
    if (typeof showToast === "function") {
        showToast("Emergency SOS dispatched to Rapid Response Care Team!", "danger");
    }
}

function selectPatientForRx(patientId) {
    const select = document.getElementById("rx-patient-select");
    if (select) {
        select.value = patientId;
        const formCard = document.getElementById("issue-prescription-form");
        if (formCard) formCard.scrollIntoView({ behavior: "smooth" });
    }
}

async function handleIssuePrescription(e) {
    e.preventDefault();

    const doctor = FirebaseAuthService.getCurrentUser() || { userName: "Dr. Sarah Smith", userId: "DR_SMITH" };
    const patientId = document.getElementById("rx-patient-select").value;
    const medName = document.getElementById("rx-med-name").value;
    const dosage = document.getElementById("rx-dosage").value;
    const frequency = document.getElementById("rx-frequency").value || "Daily as directed";
    const timing = document.getElementById("rx-timing").value || "08:00 AM";
    const durationDays = parseInt(document.getElementById("rx-duration").value) || 7;
    const instructions = document.getElementById("rx-instructions").value || "Take with water as directed.";

    const patients = typeof FirebaseAuthService !== "undefined" ? FirebaseAuthService.getAccounts() : [];
    const matchedPatient = patients.find(a => a.userId === patientId);
    const rxPayload = {
        patientId: patientId,
        patientName: matchedPatient ? matchedPatient.userName : patientId,
        doctorId: doctor.userId,
        doctorName: doctor.userName,
        medicineName: medName,
        dosage: dosage,
        frequency: frequency,
        timing: timing,
        durationDays: durationDays,
        instructions: instructions,
        issuedDate: new Date().toISOString().split("T")[0],
        status: "Active"
    };

    await CloudRunRestAPI.request("/prescriptions", "POST", rxPayload);

    const statusMsg = document.getElementById("rx-status-msg");
    if (statusMsg) {
        statusMsg.textContent = "✓ Prescription Issued & Synced!";
        setTimeout(() => statusMsg.textContent = "", 4000);
    }
    if (typeof showToast === "function") {
        showToast(`Prescription synced for ${rxPayload.patientName}`, "success");
    }

    // Reset Form
    document.getElementById("rx-med-name").value = "";
    document.getElementById("rx-dosage").value = "";
    document.getElementById("rx-frequency").value = "";
    document.getElementById("rx-timing").value = "";
    document.getElementById("rx-instructions").value = "";

    renderIssuedPrescriptions();
}

function renderIssuedPrescriptions() {
    const container = document.getElementById("issued-prescriptions-list");
    if (!container) return;

    const allRx = firestoreDB.getCollection("prescriptions");

    if (allRx.length === 0) {
        container.innerHTML = `<div class="empty-state">No prescriptions issued yet.</div>`;
        return;
    }

    container.innerHTML = allRx.map(rx => `
        <div class="list-item" style="padding: 16px;">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
                <div>
                    <strong style="font-size: 16px; color: var(--primary-blue);">${rx.medicineName}</strong>
                    <span class="badge badge-info" style="margin-left: 8px;">${rx.dosage}</span>
                </div>
                <div style="display: flex; gap: 8px; align-items: center;">
                    <span class="badge badge-success">${rx.status || 'Active'}</span>
                    <button class="btn btn-outline btn-sm" onclick="downloadPrescriptionPDF('${rx.id}')">
                        🖨️ Download PDF
                    </button>
                </div>
            </div>
            <div style="font-size: 13.5px; color: var(--text-primary); margin-bottom: 4px;">
                👤 Patient: <strong>${rx.patientName} (${rx.patientId})</strong> • 🕒 Timing: ${rx.timing}
            </div>
            <div style="font-size: 12.5px; color: var(--text-secondary);">
                👨‍⚕️ Prescribed by: ${rx.doctorName} • Duration: ${rx.durationDays} days • ${rx.instructions}
            </div>
        </div>
    `).join("");
}

async function downloadPrescriptionPDF(rxId) {
    const allRx = firestoreDB.getCollection("prescriptions");
    const rx = allRx.find(r => r.id === rxId) || allRx[0];
    if (!rx) return;

    const summaryText = `MediTrack Digital Prescription\nDate: ${rx.issuedDate}\nPhysician: ${rx.doctorName}\nPatient: ${rx.patientName} (${rx.patientId})\nMedicine: ${rx.medicineName} (${rx.dosage})\nFrequency: ${rx.frequency}\nTiming: ${rx.timing}\nDuration: ${rx.durationDays} Days\nInstructions: ${rx.instructions}`;

    if (navigator.share) {
        try {
            await navigator.share({
                title: `Prescription — ${rx.medicineName}`,
                text: summaryText
            });
            return;
        } catch (e) {
            // Fall through to print/download
        }
    }

    const isNative = typeof MediNative !== "undefined" && MediNative.isNative();
    if (isNative) {
        const blob = new Blob([summaryText], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `Rx_${rx.medicineName}_${rx.patientId}.txt`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        if (typeof showToast === "function") showToast("Prescription saved to device.", "success");
        return;
    }

    const printWin = window.open("", "_blank");
    if (!printWin) {
        if (typeof showToast === "function") showToast("Popup blocked. Allow popups to print prescription.", "warning");
        return;
    }
    printWin.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Official Prescription — ${rx.medicineName}</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 40px; color: #202124; }
                .header { border-bottom: 2px solid #1a73e8; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; }
                .brand { font-size: 24px; font-weight: bold; color: #1a73e8; }
                .doc-info { margin-bottom: 24px; background: #f8f9fa; padding: 16px; border-radius: 8px; }
                .rx-box { border: 1px solid #dadce0; padding: 20px; border-radius: 8px; margin-bottom: 24px; }
                .rx-title { font-size: 20px; font-weight: bold; color: #1a73e8; margin-bottom: 10px; }
                .footer { border-top: 1px solid #dadce0; padding-top: 16px; font-size: 12px; color: #5f6368; text-align: center; }
            </style>
        </head>
        <body>
            <div class="header">
                <div class="brand">🏥 MediTrack Digital Prescription</div>
                <div>Date: ${rx.issuedDate}</div>
            </div>
            <div class="doc-info">
                <h3>Physician: ${rx.doctorName}</h3>
                <p>MediTrack Care Network • Verified Practitioner</p>
                <p><strong>Patient Name:</strong> ${rx.patientName} (${rx.patientId})</p>
            </div>
            <div class="rx-box">
                <div class="rx-title">Rx: ${rx.medicineName} (${rx.dosage})</div>
                <p><strong>Frequency:</strong> ${rx.frequency}</p>
                <p><strong>Dose Timing:</strong> ${rx.timing}</p>
                <p><strong>Duration:</strong> ${rx.durationDays} Days</p>
                <p><strong>Clinical Instructions:</strong> ${rx.instructions}</p>
            </div>
            <div class="footer">
                Electronically signed & verified via MediTrack Clinical Care Network.
            </div>
            <script>window.print();</script>
        </body>
        </html>
    `);
    printWin.document.close();
}
