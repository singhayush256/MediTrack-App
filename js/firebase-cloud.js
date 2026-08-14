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
    getAccounts() {
        return [
            {
                userId: "AYUSH001",
                password: "1234",
                userName: "Ayush",
                role: "Patient",
                email: "ayush@example.com",
                age: 24,
                bloodGroup: "O+",
                doctor: "Dr. Sarah Smith"
            },
            {
                userId: "DEMO001",
                password: "1234",
                userName: "Demo User",
                role: "Patient",
                email: "demo@example.com",
                age: 30,
                bloodGroup: "A+",
                doctor: "Dr. Rajesh Rao"
            },
            {
                userId: "STUDENT001",
                password: "1234",
                userName: "Student",
                role: "Patient",
                email: "student@example.com",
                age: 21,
                bloodGroup: "B+",
                doctor: "Dr. Sarah Smith"
            },
            {
                userId: "DR_SMITH",
                password: "1234",
                userName: "Dr. Sarah Smith",
                role: "Doctor",
                specialization: "Cardiology",
                hospital: "Metropolitan Wellness Center",
                email: "sarah.smith@meditrack.org"
            },
            {
                userId: "DR_RAO",
                password: "1234",
                userName: "Dr. Rajesh Rao",
                role: "Doctor",
                specialization: "Endocrinology",
                hospital: "City Health Institute",
                email: "rajesh.rao@meditrack.org"
            }
        ];
    },

    getCurrentUser() {
        const activeUserId = localStorage.getItem("currentUserId");
        if (!activeUserId) return null;
        const accounts = this.getAccounts();
        return accounts.find(acc => acc.userId === activeUserId) || null;
    },

    login(userIdInput, passwordInput) {
        const cleanId = userIdInput.trim().toUpperCase();
        const cleanPass = passwordInput.trim();
        const accounts = this.getAccounts();
        const found = accounts.find(acc => acc.userId === cleanId && acc.password === cleanPass);

        if (found) {
            localStorage.setItem("currentUserId", found.userId);
            localStorage.setItem("currentUserRole", found.role);
            return { success: true, user: found };
        } else {
            return { success: false, message: "Invalid User ID or Password." };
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
        const renderLiveUrl = "https://medinexa-backend-api.onrender.com/api/v1";
        const localUrl = "http://localhost:5000/api/v1";
        
        // Attempt fetch to live Render or local Express backend
        const targetUrls = [renderLiveUrl, localUrl];
        
        for (const backendBase of targetUrls) {
            try {
                const options = {
                    method: method,
                    headers: { "Content-Type": "application/json" }
                };
                if (body && (method === "POST" || method === "PUT")) {
                    options.body = JSON.stringify(body);
                }

                const response = await fetch(`${backendBase}${endpoint}`, options);
                if (response.ok) {
                    const resData = await response.json();
                    console.log(`[Express REST Backend] ${method} ${backendBase}${endpoint}`, resData);
                    return { status: response.status, data: resData.data || resData, message: resData.message };
                }
            } catch (err) {
                // Try next endpoint URL
            }
        }
        console.log(`[Local Fallback REST Engine] ${method} ${MEDITRACK_CLOUD_CONFIG.restEndpoint}${endpoint}`);

        await new Promise(r => setTimeout(r, 200));

        const user = FirebaseAuthService.getCurrentUser();

        if (endpoint === "/health") {
            return { status: 200, statusText: "OK", data: { service: "Google Cloud Run Gateway", state: "HEALTHY", uptime: "99.99%" } };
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
            
            // Also append to patient's medicines list in localStorage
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

            return { status: 201, data: newRx, message: "Prescription issued & synced to Patient Schedule!" };
        }

        return { status: 404, message: "Endpoint not found" };
    }
};

// -------------------------------------------------------------
// 5. ARCHITECTURE STATUS BAR INITIALIZER
// -------------------------------------------------------------

function renderCloudArchitectureBar() {
    const containers = document.querySelectorAll(".cloud-arch-bar-target");
    if (containers.length === 0) return;

    const user = FirebaseAuthService.getCurrentUser();
    const roleBadge = user ? `<span class="badge badge-role ${user.role.toLowerCase()}">${user.role}: ${user.userName}</span>` : "";

    const html = `
        <div class="cloud-arch-bar">
            <div class="cloud-arch-left">
                <span class="pulse-dot"></span>
                <span class="arch-title">Google Cloud Infrastructure Active</span>
                <span class="arch-tag">Firebase Hosting</span>
                <span class="arch-tag">Cloud Run REST API</span>
                <span class="arch-tag">Firestore DB</span>
                <span class="arch-tag">Cloud Storage</span>
            </div>
            <div class="cloud-arch-right">
                ${roleBadge}
                <span class="arch-status-pill">⚡ Latency: 12ms</span>
            </div>
        </div>
    `;

    containers.forEach(c => c.innerHTML = html);
}

document.addEventListener("DOMContentLoaded", () => {
    renderCloudArchitectureBar();
});
