/* 
  MediTrack — Local Firebase & Cloud Run REST API Microservice Simulation Layer
  Provides mock services for:
  - Firebase Hosting & REST API Gateway
  - Google Cloud Run Microservices
  - Firebase Authentication (Patient & Doctor roles)
  - Firestore Database (Indexed local collections)
  - Cloud Storage (Base64 local bucket URL generator)
  - AI / ML Services (AI Chatbot, Report AI, OCR Scanner, Smart Health Insights)
*/

const MEDITRACK_CLOUD_CONFIG = {
    projectId: "meditrack-cloud-prod",
    hostingUrl: "https://meditrack-cloud.web.app",
    restEndpoint: "https://cloudrun-api-gateway-meditrack.a.run.app/v1",
    storageBucket: "gs://meditrack-storage.appspot.com",
    version: "2.4.0-cloudrun"
};

// -------------------------------------------------------------
// 1. FIRESTORE DATABASE SIMULATOR (LOCALSTORAGE BACKED)
// -------------------------------------------------------------

class LocalFirestoreDB {
    constructor() {
        this.initCollections();
    }

    initCollections() {
        const collections = [
            "users",
            "patients",
            "doctors",
            "prescriptions",
            "vitals",
            "reports",
            "ai_chats",
            "ocr_scans",
            "insights"
        ];

        collections.forEach(col => {
            if (!localStorage.getItem(`firestore_${col}`)) {
                localStorage.setItem(`firestore_${col}`, JSON.stringify([]));
            }
        });

        // Initialize default demo seed data if missing
        this.seedInitialData();
    }

    getCollection(name) {
        try {
            const data = localStorage.getItem(`firestore_${name}`);
            return data ? JSON.parse(data) : [];
        } catch (e) {
            console.error(`Error reading Firestore collection ${name}:`, e);
            return [];
        }
    }

    saveCollection(name, items) {
        localStorage.setItem(`firestore_${name}`, JSON.stringify(items));
    }

    addDocument(collectionName, doc) {
        const items = this.getCollection(collectionName);
        const newDoc = {
            id: doc.id || `doc_${Date.now()}_${Math.floor(Math.random()*1000)}`,
            createdAt: new Date().toISOString(),
            ...doc
        };
        items.unshift(newDoc);
        this.saveCollection(collectionName, items);
        return newDoc;
    }

    query(collectionName, filterFn) {
        const items = this.getCollection(collectionName);
        return items.filter(filterFn);
    }

    updateDocument(collectionName, docId, updates) {
        const items = this.getCollection(collectionName);
        const index = items.findIndex(d => d.id === docId);
        if (index !== -1) {
            items[index] = { ...items[index], ...updates, updatedAt: new Date().toISOString() };
            this.saveCollection(collectionName, items);
            return items[index];
        }
        return null;
    }

    deleteDocument(collectionName, docId) {
        let items = this.getCollection(collectionName);
        items = items.filter(d => d.id !== docId);
        this.saveCollection(collectionName, items);
    }

    seedInitialData() {
        // Seed Doctors
        const doctors = this.getCollection("doctors");
        if (doctors.length === 0) {
            this.saveCollection("doctors", [
                {
                    id: "DR_SMITH",
                    userId: "DR_SMITH",
                    name: "Dr. Sarah Smith",
                    role: "Doctor",
                    specialization: "Cardiology & General Health",
                    hospital: "Metropolitan Wellness Center",
                    email: "sarah.smith@meditrack.org",
                    assignedPatients: ["AYUSH001", "DEMO001", "STUDENT001"],
                    avatar: "👩‍⚕️"
                },
                {
                    id: "DR_RAO",
                    userId: "DR_RAO",
                    name: "Dr. Rajesh Rao",
                    role: "Doctor",
                    specialization: "Endocrinology & Preventive Care",
                    hospital: "City Health Institute",
                    email: "rajesh.rao@meditrack.org",
                    assignedPatients: ["AYUSH001", "DEMO001"],
                    avatar: "👨‍⚕️"
                }
            ]);
        }

        // Seed Sample Prescriptions issued by Doctors
        const rx = this.getCollection("prescriptions");
        if (rx.length === 0) {
            this.saveCollection("prescriptions", [
                {
                    id: "rx_101",
                    patientId: "AYUSH001",
                    patientName: "Ayush",
                    doctorId: "DR_SMITH",
                    doctorName: "Dr. Sarah Smith",
                    medicineName: "Amoxicillin",
                    dosage: "500 mg",
                    frequency: "Twice daily after meals",
                    durationDays: 7,
                    timing: "08:00 AM, 08:00 PM",
                    instructions: "Take with water. Finish full course.",
                    issuedDate: "2026-08-10",
                    status: "Active"
                },
                {
                    id: "rx_102",
                    patientId: "AYUSH001",
                    patientName: "Ayush",
                    doctorId: "DR_RAO",
                    doctorName: "Dr. Rajesh Rao",
                    medicineName: "Metformin",
                    dosage: "850 mg",
                    frequency: "Once daily with breakfast",
                    durationDays: 30,
                    timing: "08:30 AM",
                    instructions: "Keep hydrated. Check blood sugar weekly.",
                    issuedDate: "2026-08-05",
                    status: "Active"
                }
            ]);
        }
    }
}

const firestoreDB = new LocalFirestoreDB();

// -------------------------------------------------------------
// 2. FIREBASE AUTHENTICATION SERVICE (ROLE AWARE)
// -------------------------------------------------------------

const FirebaseAuthService = {
    getDefaultAccounts() {
        return [
            {
                userId: "AYUSH001",
                password: "1234",
                userName: "Ayush Singh",
                role: "Patient",
                email: "ayush@meditrack.health",
                age: 24,
                bloodGroup: "O+",
                doctor: "Dr. Sarah Smith"
            },
            {
                userId: "DEMO001",
                password: "1234",
                userName: "Demo Patient",
                role: "Patient",
                email: "demo@meditrack.health",
                age: 30,
                bloodGroup: "A+",
                doctor: "Dr. Rajesh Rao"
            },
            {
                userId: "DR_SMITH",
                password: "1234",
                userName: "Dr. Sarah Smith",
                role: "Doctor",
                specialization: "Cardiology",
                hospital: "Metropolitan Wellness Center",
                email: "sarah.smith@meditrack.health"
            },
            {
                userId: "DR_RAO",
                password: "1234",
                userName: "Dr. Rajesh Rao",
                role: "Doctor",
                specialization: "Endocrinology",
                hospital: "City Health Institute",
                email: "rajesh.rao@meditrack.health"
            }
        ];
    },

    getRegisteredAccounts() {
        try {
            const raw = localStorage.getItem("meditrack_registered_accounts");
            return raw ? JSON.parse(raw) : [];
        } catch (e) {
            return [];
        }
    },

    getAccounts() {
        const defaults = this.getDefaultAccounts();
        const custom = this.getRegisteredAccounts();
        const customMap = new Map(custom.map(acc => [acc.userId, acc]));
        const merged = defaults.map(acc => customMap.get(acc.userId) || acc);
        custom.forEach(acc => {
            if (!defaults.some(d => d.userId === acc.userId)) {
                merged.push(acc);
            }
        });
        return merged;
    },

    registerAccount(payload) {
        const cleanName = (payload.userName || "").trim();
        const cleanEmail = (payload.email || "").trim().toLowerCase();
        const cleanPass = (payload.password || "").trim();
        const role = payload.role === "Doctor" ? "Doctor" : "Patient";

        if (!cleanName || cleanPass.length < 4) {
            return { success: false, message: "Enter your full name and a password (min 4 characters)." };
        }

        let userId = (payload.userId || "").trim().toUpperCase().replace(/[^A-Z0-9_]/g, "");
        if (!userId) {
            const prefix = role === "Doctor" ? "DR_" : "MT_";
            const slug = cleanName.split(/\s+/)[0].toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6) || "USER";
            userId = `${prefix}${slug}${Math.floor(100 + Math.random() * 900)}`;
        }

        const existing = this.getAccounts().find(
            acc => acc.userId === userId || (cleanEmail && acc.email && acc.email.toLowerCase() === cleanEmail)
        );
        if (existing) {
            return { success: false, message: "An account with this ID or email already exists. Please sign in." };
        }

        const newAccount = {
            userId,
            password: cleanPass,
            userName: cleanName,
            role,
            email: cleanEmail || `${userId.toLowerCase()}@meditrack.health`,
            age: parseInt(payload.age, 10) || 26,
            bloodGroup: payload.bloodGroup || "O+",
            specialization: role === "Doctor" ? (payload.specialization || "General Medicine") : undefined,
            hospital: role === "Doctor" ? (payload.hospital || "MediTrack Care Network") : undefined,
            doctor: role === "Patient" ? "Dr. Sarah Smith" : undefined,
            createdAt: new Date().toISOString()
        };

        const custom = this.getRegisteredAccounts();
        custom.push(newAccount);
        localStorage.setItem("meditrack_registered_accounts", JSON.stringify(custom));

        localStorage.setItem("currentUserId", newAccount.userId);
        localStorage.setItem("currentUserRole", newAccount.role);
        localStorage.setItem("meditrack_onboarded", "1");

        return { success: true, user: newAccount };
    },

    updateCurrentUserProfile(updates) {
        const current = this.getCurrentUser();
        if (!current) return null;

        const updated = { ...current, ...updates };
        const custom = this.getRegisteredAccounts();
        const idx = custom.findIndex(acc => acc.userId === current.userId);
        if (idx !== -1) {
            custom[idx] = updated;
        } else {
            custom.push(updated);
        }
        localStorage.setItem("meditrack_registered_accounts", JSON.stringify(custom));
        return updated;
    },

    getCurrentUser() {
        const activeUserId = localStorage.getItem("currentUserId");
        if (!activeUserId) return null;
        const accounts = this.getAccounts();
        return accounts.find(acc => acc.userId === activeUserId) || null;
    },

    login(userIdInput, passwordInput) {
        const cleanInput = userIdInput.trim();
        const cleanId = cleanInput.toUpperCase();
        const cleanEmail = cleanInput.toLowerCase();
        const cleanPass = passwordInput.trim();
        const accounts = this.getAccounts();
        const found = accounts.find(
            acc => (acc.userId === cleanId || (acc.email && acc.email.toLowerCase() === cleanEmail)) && acc.password === cleanPass
        );

        if (found) {
            localStorage.setItem("currentUserId", found.userId);
            localStorage.setItem("currentUserRole", found.role);
            localStorage.setItem("meditrack_onboarded", "1");
            return { success: true, user: found };
        } else {
            return { success: false, message: "Invalid User ID / Email or Password." };
        }
    },

    logout() {
        localStorage.removeItem("currentUserId");
        localStorage.removeItem("currentUserRole");
        window.location.href = "login.html";
    }
};

// -------------------------------------------------------------
// 3. CLOUD STORAGE BUCKET SERVICE
// -------------------------------------------------------------

const CloudStorageService = {
    uploadFile(file, category = "lab_reports") {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = function(e) {
                const base64Data = e.target.result;
                const fileId = `file_${Date.now()}_${Math.floor(Math.random()*1000)}`;
                const storageObject = {
                    fileId: fileId,
                    fileName: file.name,
                    fileSize: (file.size / 1024).toFixed(1) + " KB",
                    mimeType: file.type,
                    category: category,
                    cloudUrl: `${MEDITRACK_CLOUD_CONFIG.storageBucket}/${category}/${file.name}`,
                    dataUrl: base64Data,
                    uploadedAt: new Date().toISOString()
                };

                // Store object metadata in Firestore 'reports' collection
                firestoreDB.addDocument("reports", storageObject);

                setTimeout(() => {
                    resolve({
                        success: true,
                        fileId: fileId,
                        cloudUrl: storageObject.cloudUrl,
                        dataUrl: base64Data,
                        message: "Uploaded to Google Cloud Storage bucket."
                    });
                }, 400);
            };
            reader.readAsDataURL(file);
        });
    },

    getUserFiles() {
        return firestoreDB.getCollection("reports");
    }
};

// -------------------------------------------------------------
// 4. GOOGLE CLOUD RUN REST API GATEWAY SIMULATOR
// -------------------------------------------------------------

const CloudRunRestAPI = {
    async request(endpoint, method = "GET", body = null) {
        const customEndpoint = localStorage.getItem("meditrack_api_url");
        const targetUrls = customEndpoint ? [customEndpoint] : ["https://medinexa-backend-api.onrender.com/api/v1"];

        if (navigator.onLine) {
            for (const backendBase of targetUrls) {
                const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
                const timer = controller ? setTimeout(() => controller.abort(), 1500) : null;
                try {
                    const options = {
                        method: method,
                        headers: { "Content-Type": "application/json" },
                        signal: controller ? controller.signal : undefined
                    };
                    if (body && (method === "POST" || method === "PUT")) {
                        options.body = JSON.stringify(body);
                    }

                    const response = await fetch(`${backendBase}${endpoint}`, options);
                    if (timer) clearTimeout(timer);
                    if (response.ok) {
                        const resData = await response.json();
                        return { status: response.status, data: resData.data || resData, message: resData.message };
                    }
                } catch (err) {
                    if (timer) clearTimeout(timer);
                }
            }
        }

        await new Promise(r => setTimeout(r, 120));

        const user = FirebaseAuthService.getCurrentUser();

        if (endpoint === "/health") {
            return { status: 200, statusText: "OK", data: { service: "MediTrack Care Sync", state: "HEALTHY", uptime: "99.99%" } };
        }

        if (endpoint === "/prescriptions" && method === "GET") {
            const allRx = firestoreDB.getCollection("prescriptions");
            if (user && user.role === "Patient") {
                return { status: 200, data: allRx.filter(rx => rx.patientId === user.userId) };
            }
            return { status: 200, data: allRx };
        }

        if (endpoint === "/prescriptions" && method === "POST") {
            const newRx = firestoreDB.addDocument("prescriptions", body);

            const patientId = body.patientId;
            const medKey = `medicines_${patientId}`;
            const existingMeds = JSON.parse(localStorage.getItem(medKey) || "[]");

            const newMed = {
                id: Date.now(),
                name: body.medicineName,
                dosage: body.dosage,
                time: body.timing || "08:00 AM",
                instructions: body.instructions || `Prescribed by ${body.doctorName || 'Doctor'}`,
                isTaken: false,
                source: "Doctor Prescription"
            };

            existingMeds.push(newMed);
            localStorage.setItem(medKey, JSON.stringify(existingMeds));

            return { status: 201, data: newRx, message: "Prescription issued & synced to patient schedule!" };
        }

        return { status: 404, message: "Endpoint not found" };
    }
};

// -------------------------------------------------------------
// 5. CARE SYNC STATUS BAR INITIALIZER
// -------------------------------------------------------------

function renderCloudArchitectureBar() {
    const containers = document.querySelectorAll(".cloud-arch-bar-target");
    if (containers.length === 0) return;

    const user = FirebaseAuthService.getCurrentUser();
    const roleBadge = user ? `<span class="badge badge-role ${user.role.toLowerCase()}">${user.role}: ${user.userName}</span>` : "";
    const onlineState = navigator.onLine ? "Cloud Sync Ready" : "Offline Vault Active";

    const html = `
        <div class="cloud-arch-bar">
            <div class="cloud-arch-left">
                <span class="pulse-dot"></span>
                <span class="arch-title">${onlineState}</span>
                <span class="arch-tag">Private Health Vault</span>
            </div>
            <div class="cloud-arch-right">
                ${roleBadge}
            </div>
        </div>
    `;

    containers.forEach(c => c.innerHTML = html);
}

document.addEventListener("DOMContentLoaded", () => {
    renderCloudArchitectureBar();
});
