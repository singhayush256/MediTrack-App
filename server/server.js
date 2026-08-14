/* 
  MediNexa / MediTrack — Node.js & Express REST API Microservice Backend
  Simulates Google Cloud Run REST Endpoints & Firebase Backend Services
*/

const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve frontend static files
app.use(express.static(path.join(__dirname, '../')));

// In-Memory Database (Synced with Firebase/Firestore schema)
const db = {
    users: [
        { userId: "AYUSH001", name: "Ayush", role: "Patient", age: 24, bloodGroup: "O+", doctor: "Dr. Sarah Smith" },
        { userId: "DEMO001", name: "Demo User", role: "Patient", age: 30, bloodGroup: "A+", doctor: "Dr. Rajesh Rao" },
        { userId: "STUDENT001", name: "Student", role: "Patient", age: 21, bloodGroup: "B+", doctor: "Dr. Sarah Smith" },
        { userId: "DR_SMITH", name: "Dr. Sarah Smith", role: "Doctor", specialization: "Cardiology", hospital: "Metropolitan Wellness Center" },
        { userId: "DR_RAO", name: "Dr. Rajesh Rao", role: "Doctor", specialization: "Endocrinology", hospital: "City Health Institute" }
    ],
    prescriptions: [
        {
            id: "rx_101",
            patientId: "AYUSH001",
            patientName: "Ayush",
            doctorId: "DR_SMITH",
            doctorName: "Dr. Sarah Smith",
            medicineName: "Amoxicillin",
            dosage: "500 mg",
            frequency: "Twice daily after meals",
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
            timing: "08:30 AM",
            instructions: "Keep hydrated. Check blood sugar weekly.",
            issuedDate: "2026-08-05",
            status: "Active"
        }
    ],
    vitals: [
        { id: "vit_1", userId: "AYUSH001", type: "Blood Pressure", value: "118/78", unit: "mmHg", timestamp: "2026-08-11T08:30:00Z" },
        { id: "vit_2", userId: "AYUSH001", type: "Pulse", value: "72", unit: "bpm", timestamp: "2026-08-11T08:30:00Z" },
        { id: "vit_3", userId: "AYUSH001", type: "Blood Sugar", value: "98", unit: "mg/dL", timestamp: "2026-08-10T09:00:00Z" }
    ],
    reports: [],
    ocrScans: [],
    insights: []
};

// -------------------------------------------------------------
// REST API ENDPOINTS (/api/v1/...)
// -------------------------------------------------------------

// Health Check Endpoint
app.get('/api/v1/health', (req, res) => {
    res.json({
        status: 200,
        service: "MediNexa Google Cloud Run Backend Gateway",
        uptime: process.uptime() + " seconds",
        timestamp: new Date().toISOString(),
        cloudServices: {
            firebaseAuth: "ACTIVE",
            firestoreDB: "ACTIVE",
            cloudStorage: "ACTIVE",
            aiServices: "ACTIVE"
        }
    });
});

// Auth API: Login
app.post('/api/v1/auth/login', (req, res) => {
    const { userId, password } = req.body;
    const cleanId = (userId || "").trim().toUpperCase();

    const user = db.users.find(u => u.userId === cleanId);
    if (user && (password === "1234" || password)) {
        res.json({
            success: true,
            user: user,
            token: `token_${user.userId}_${Date.now()}`
        });
    } else {
        res.status(401).json({ success: false, message: "Invalid credentials." });
    }
});

// Prescriptions API: GET / POST
app.get('/api/v1/prescriptions', (req, res) => {
    const { patientId } = req.query;
    if (patientId) {
        return res.json({ success: true, data: db.prescriptions.filter(rx => rx.patientId === patientId) });
    }
    res.json({ success: true, data: db.prescriptions });
});

app.post('/api/v1/prescriptions', (req, res) => {
    const newRx = {
        id: `rx_${Date.now()}`,
        ...req.body,
        issuedDate: new Date().toISOString().split('T')[0],
        status: "Active"
    };
    db.prescriptions.unshift(newRx);
    res.status(201).json({
        success: true,
        message: "Prescription issued and synced to Firestore database.",
        data: newRx
    });
});

// Vitals API: GET / POST
app.get('/api/v1/vitals', (req, res) => {
    const { userId } = req.query;
    if (userId) {
        return res.json({ success: true, data: db.vitals.filter(v => v.userId === userId) });
    }
    res.json({ success: true, data: db.vitals });
});

app.post('/api/v1/vitals', (req, res) => {
    const newVital = {
        id: `vit_${Date.now()}`,
        ...req.body,
        timestamp: new Date().toISOString()
    };
    db.vitals.unshift(newVital);
    res.status(201).json({ success: true, data: newVital });
});

// Cloud Storage API: Upload
app.post('/api/v1/reports/upload', (req, res) => {
    const { fileName, category, dataUrl } = req.body;
    const fileRecord = {
        id: `file_${Date.now()}`,
        fileName: fileName || "lab_report.pdf",
        category: category || "lab_reports",
        cloudUrl: `gs://meditrack-storage.appspot.com/reports/${fileName || 'report.pdf'}`,
        uploadedAt: new Date().toISOString()
    };
    db.reports.unshift(fileRecord);
    res.status(201).json({
        success: true,
        message: "Uploaded to Google Cloud Storage bucket.",
        data: fileRecord
    });
});

// AI Chatbot Microservice API
app.post('/api/v1/ai/chat', (req, res) => {
    const { prompt, patientId } = req.body;
    const queryLower = (prompt || "").toLowerCase();

    let response = "Thank you for asking. Based on clinical guidelines, symptoms should always be cross-referenced with your vital history. If experiencing acute discomfort, please consult your assigned doctor via the Doctor Portal.";

    if (queryLower.includes("metformin")) {
        response = "Metformin helps control blood sugar in Type 2 Diabetes by improving insulin sensitivity. Take with meals to minimize gastrointestinal discomfort. Avoid heavy alcohol consumption.";
    } else if (queryLower.includes("blood pressure") || queryLower.includes("bp")) {
        response = "Normal Blood Pressure is around 120/80 mmHg. Maintain low sodium intake and 30 mins brisk walking daily.";
    } else if (queryLower.includes("amoxicillin")) {
        response = "Amoxicillin is a penicillin antibiotic. Finish the complete course as prescribed by Dr. Sarah Smith.";
    }

    res.json({
        success: true,
        reply: response,
        model: "MediNexa Medical NLP Microservice",
        timestamp: new Date().toISOString()
    });
});

// Report AI Diagnostic Microservice API
app.post('/api/v1/ai/report-analyzer', (req, res) => {
    const { reportType } = req.body;
    
    const analysis = {
        title: "Complete Blood Count (CBC)",
        category: "Hematology Panel",
        labName: "Apex Diagnostic Labs",
        metrics: [
            { name: "Hemoglobin", value: 13.8, unit: "g/dL", min: 12.0, max: 16.0, status: "Normal" },
            { name: "White Blood Cells (WBC)", value: 11.2, unit: "x10^3/µL", min: 4.5, max: 10.0, status: "High ⚠️" },
            { name: "Platelet Count", value: 240, unit: "x10^3/µL", min: 150, max: 450, status: "Normal" }
        ],
        aiSummary: "WBC count is slightly elevated (11.2 x10^3/µL), indicating potential mild immune response. Hemoglobin and Platelets are optimal.",
        recommendation: "Ensure high fluid intake, rest, and re-check WBC in 2 weeks."
    };

    res.json({ success: true, data: analysis });
});

// OCR Prescription Scanner API
app.post('/api/v1/ai/ocr', (req, res) => {
    const ocrResult = {
        confidence: "98.4%",
        rawText: "Rx: Dr. Sarah Smith\nPatient: Ayush\n1. Paracetamol 650mg - 3x daily\n2. Cetirizine 10mg - Night",
        parsedMedicines: [
            { name: "Paracetamol", dosage: "650 mg", time: "08:00 AM, 02:00 PM, 09:00 PM", instructions: "Take 1 tablet after meals" },
            { name: "Cetirizine", dosage: "10 mg", time: "09:30 PM", instructions: "Take 1 tablet before bedtime" }
        ]
    };

    res.json({ success: true, data: ocrResult });
});

// Smart Health Insights API
app.get('/api/v1/insights', (req, res) => {
    res.json({
        success: true,
        insights: {
            complianceRate: 92,
            cardioRisk: "Low",
            glycemicStatus: "Optimal",
            activeRxCount: db.prescriptions.length
        }
    });
});

// Start Server
app.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(`🚀 MediNexa Backend REST API Server running on port ${PORT}`);
    console.log(`🌐 API Base URL: http://localhost:${PORT}/api/v1`);
    console.log(`====================================================`);
});
