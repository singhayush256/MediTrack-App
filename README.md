# 🏥 MediNexa — AI-Powered Smart Health Tracker & Doctor Portal

MediNexa is a sleek, modern personal health tracking web application and clinical management system. It provides dual **Patient** and **Doctor** workspace portals, simulated **Firebase Hosting**, **Google Cloud Run REST API microservices**, **Firestore Database**, **Cloud Storage**, **AI Chatbot**, **Report AI diagnostic analyzer**, **OCR Prescription Scanner**, and **Smart Health Insights**.

---

## 🏗️ Technical Architecture Diagram

```
                    MediNexa
                        │
          ┌─────────────┴─────────────┐
          ↓                           ↓
      PATIENT                       DOCTOR
   (Health Logs)                 (Prescribe & Review)
          │                           │
          └─────────────┬─────────────┘
                        ↓
                FIREBASE HOSTING
                        ↓
             GOOGLE CLOUD RUN REST API
            (http://localhost:5000/api/v1)
                        ↓
       ┌────────────────┼────────────────┐
       ↓                ↓                ↓
 Firebase Auth     Firestore DB    Cloud Storage
 (Role Sessions)  (Live JSON DB)  (Base64 Bucket)
       │                │                │
       └────────────────┼────────────────┘
                        ↓
                 AI / ML SERVICES
                        │
        ┌───────────────┼───────────────┐
        ↓               ↓               ↓
   AI Chatbot       Report AI         OCR
(Symptom Checker) (Lab Analyzer) (Prescription Scanner)
        │               │               │
        └───────────────┼───────────────┘
                        ↓
               Smart Health Insights
             (Calculated Risk Engine)
```

---

## ✨ Features

- **👥 Dual User Portals**:
  - **Patient Portal**: Monitor daily medicines, log vitals, track long-term health history.
  - **Doctor Portal (`doctor.html`)**: Manage assigned patients, issue digital prescriptions that sync live to the patient's schedule, and inspect lab reports.
- **⚡ Google Cloud Run REST API Gateway (`server/server.js`)**: Express backend microservices serving endpoints for auth, prescriptions, vitals, storage, and AI processing.
- **🤖 AI / ML Services Hub (`ai-services.html`)**:
  - **AI Chatbot**: Conversational medical assistant with quick prompt suggestions aware of patient vitals and active drugs.
  - **Report AI**: Diagnostic lab analyzer for CBC, Lipid, and Metabolic panels with abnormal value detection and clinical advice.
  - **OCR Prescription Scanner**: Optical Character Recognition scanner for prescriptions with 1-click import into medicine schedule.
  - **Smart Health Insights**: Predictive risk scores (Cardiovascular, Glycemic, Compliance) and personalized AI health cards.

---

## 🚀 How to Run Locally

### 1. Run Node.js Full-Stack Server (Backend + Frontend)
```bash
# Navigate to server directory
cd server

# Install dependencies
npm install

# Start Express REST API Server
node server.js
```
Open your browser and navigate to: **[http://localhost:5000](http://localhost:5000)**

### 2. Standalone Frontend (LocalStorage Fallback)
```bash
# Run python server in project root
python -m http.server 8000
```
Open your browser and navigate to: **[http://localhost:8000](http://localhost:8000)**

---

## 🌐 Live Cloud Deployment

### Deploying Live to Vercel (1-Click)
1. Install Vercel CLI: `npm install -g vercel`
2. Run `vercel` in the project root directory.
3. Your app will be live with a URL like `https://medinexa-live.vercel.app` serving both Node.js API endpoints and HTML pages!

### Deploying Live to GitHub Pages
1. Push this repository to GitHub: `git push -u origin main`
2. Go to **Settings -> Pages** in your repository.
3. Select **GitHub Actions** as the source. Your site will automatically build and go live at `https://singhayush256.github.io/MediNexa/`!

---

## 🔐 Quick Demo Accounts

| Role | User ID | Password | Portal Target |
| :--- | :--- | :--- | :--- |
| **Patient** | `AYUSH001` | `1234` | Patient Dashboard (`index.html`) |
| **Patient** | `DEMO001` | `1234` | Patient Dashboard (`index.html`) |
| **Doctor** | `DR_SMITH` | `1234` | Doctor Workspace (`doctor.html`) |
| **Doctor** | `DR_RAO` | `1234` | Doctor Workspace (`doctor.html`) |
