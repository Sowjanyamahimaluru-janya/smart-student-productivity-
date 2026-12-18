# Smart Student Productivity & Attendance Assistant

> **"Track Attendance, Manage Tasks, Improve Productivity."**

A centralized, full-stack academic management web platform built for college students to monitor attendance with 75% threshold alerts, manage assignments and deadlines, track study hours with Pomodoro, plan examinations with revision checklists, visualize academic analytics, and generate official downloadable PDF reports.

---

## 🌟 Key Features

### 1. Attendance Management & Future Predictor
- **Course-by-Course Tracking**: Add subjects, log sessions (*Present* or *Absent*), and calculate attendance percentages automatically.
- **75% Shortage Alerts**: Instant visual badges (Green for $\ge 75\%$, Red for $< 75\%$) and warning banners to prevent semester exam shortages.
- **Interactive Future Attendance Simulator**: Computes predicted attendance based on actual records:
  $$\text{Predicted \%} = \frac{\text{Current Attended} + \text{Planned Attended}}{\text{Current Total} + \text{Planned Attended} + \text{Planned Missed}} \times 100$$
  Informs students exactly how many consecutive classes they must attend to recover to 75%, or how many classes they can safely skip without dropping below 75%.
- **Session History**: Detailed audit trail of past class dates, statuses, and lecture topics.

### 2. Assignment & Deadline Tracker
- **Deliverable Management**: Categorize by Assignment, Quiz/Test, Lab Report, or Project Deliverable with High, Medium, or Low priorities.
- **Automated Deadline Warnings**: Highlights overdue items and displays active banners for tasks due today or tomorrow.
- **Filter & Sort**: Fast search, filtering by priority, and sorting by impending deadline.

### 3. Study Tracker & Pomodoro
- **Focus Timer Modes**: 25-minute Pomodoro, 5-minute Short Break, 15-minute Long Break, and continuous Stopwatch.
- **Study Statistics**: Computes Today's, Weekly, and Monthly study hours strictly from saved study sessions.
- **Consecutive Study Streak**: Accurately tracks daily streaks across consecutive active study dates.
- **Daily Study Goals**: Customizable daily goals (e.g. 3 hours/day) with real-time circular SVG progress meters.
- **Manual Logging**: Log offline study sessions with subject name, minutes, date, and notes.

### 4. Exam Planner & Revision Checklist
- **Live Day Countdown**: Displays upcoming exams with live remaining days calculation (e.g. `12 days left`, `Today`).
- **Critical Exam Reminders**: Alerts students 5 days before scheduled examinations.
- **Topic Revision Checklist**: Add important textbook topics, theorems, and units with completion status (*Pending*, *Mastered*).

### 5. Multi-Factor Academic Analytics
- **Visual Charts**:
  - *Graph 1*: Subject-wise attendance bar chart with a 75% threshold reference line.
  - *Graph 2*: Daily study hours over the past 7 days vs daily goal.
  - *Graph 3*: Donut chart of completed, pending, and overdue deliverables.
- **Productivity Score (0-100)**: Evaluates student performance using a weighted formula:
  $$\text{Score} = 35\% \times \text{Attendance \%} + 35\% \times \text{Assignment Completion \%} + 30\% \times \text{Study Goal Attainment}$$
- **Actionable AI Recommendations**: Highlights shortage risks, overdue deliverables, and study streaks.

### 6. Official PDF Report Generation
- **Attendance Report PDF**: Formatted document containing student roll number, department, overall attendance %, and subject-wise table.
- **Productivity Report PDF**: Comprehensive report of study metrics, assignment completion stats, and productivity score.
- **Web Share**: One-click sharing of summary metrics to clipboard or native device share sheet.

### 7. Automated Smart Notifications
- Dynamic alerts generated from live records:
  1. Low attendance shortage alerts ($< 75\%$).
  2. Assignments due tomorrow or overdue.
  3. Exams approaching within 5 days.
  4. Daily study goal reminders.

### 8. Student Profile & Security
- Student full name, roll number, department/branch, and academic year.
- Secure password change functionality.
- Roll number format validation (`4-15 alphanumeric characters`, e.g. `21CS108`).

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, Lucide React, Recharts, jsPDF, jspdf-autotable, Canvas Confetti |
| **Backend API** | Node.js, Express.js, CORS, Dotenv |
| **Database** | Firebase Firestore (with seamless LocalStorage fallback adapter) |
| **Authentication** | Firebase Authentication (Email/Password, OTP verification flow, password reset) |

---

## 📁 Project Architecture

```text
smart-student-productivity-assistant/
├── client/                          # React + Vite Frontend
│   ├── src/
│   │   ├── components/              # Reusable UI components
│   │   │   ├── Navbar.jsx           # Top navbar with user dropdown & notification bell
│   │   │   ├── Sidebar.jsx          # Collapsible responsive sidebar navigation
│   │   │   ├── StatCard.jsx         # Metric display cards
│   │   │   ├── CircularProgress.jsx # SVG circular progress meter
│   │   │   ├── PredictionCalculator.jsx # Live attendance prediction simulator
│   │   │   ├── TaskCard.jsx         # Assignment item with priority & overdue badges
│   │   │   ├── Modal.jsx            # Accessible modal dialog
│   │   │   └── EmptyState.jsx       # Clean empty state graphics
│   │   ├── pages/                   # Application pages
│   │   │   ├── LandingPage.jsx      # Website opening page with hero & preview
│   │   │   ├── SignupPage.jsx       # Registration with OTP verification flow
│   │   │   ├── LoginPage.jsx        # Login with email/roll number & forgot password
│   │   │   ├── DashboardPage.jsx    # Quick statistics, tasks, and quick actions
│   │   │   ├── AttendancePage.jsx   # Course attendance & live prediction calculator
│   │   │   ├── AssignmentsPage.jsx  # Task tracker with priority & overdue alerts
│   │   │   ├── StudyTrackerPage.jsx # Pomodoro timer & study streak telemetry
│   │   │   ├── ExamPlannerPage.jsx  # Exam countdowns & revision checklist
│   │   │   ├── AnalyticsPage.jsx    # Visual charts & productivity score
│   │   │   ├── ReportsPage.jsx      # PDF report generation and download
│   │   │   ├── NotificationsPage.jsx# Attendance, task, and exam notifications
│   │   │   ├── ProfilePage.jsx      # Profile details & password management
│   │   │   └── AboutPage.jsx        # Official project description
│   │   ├── layouts/                 # MainLayout (Sidebar + Navbar) & AuthLayout
│   │   ├── services/                # Services (Firebase, Attendance, Assignment, Study, Exam, PDF)
│   │   ├── context/                 # AuthContext & NotificationContext
│   │   ├── hooks/                   # useAuth, useNotifications, useTimer
│   │   └── styles/                  # Tailwind CSS styling
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── server/                          # Node.js + Express Backend
│   ├── routes/                      # API routes (auth, reports, notifications)
│   ├── controllers/                 # Auth & report controllers
│   ├── middleware/                  # Auth middleware
│   ├── services/                    # Dynamic notification generator
│   ├── server.js                    # Server entrypoint (Port 5000)
│   └── package.json
├── database/                        # Database schemas & documentation
├── firestore.rules                  # Firestore security rules per student UID
├── .env.example                     # Environment template
└── package.json                     # Root scripts for running client & server concurrently
```

---

## 🚀 Installation & Running the Application

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher

### Step 1: Install Dependencies
Run the install command from the root directory:
```bash
npm run install:all
```
*(Or install in each directory individually: `npm install && npm install --prefix server && npm install --prefix client`)*

### Step 2: Configure Environment Variables
Copy the `.env.example` file to create your `.env` in the root (and client directory if required):
```bash
cp .env.example client/.env
```

```env
# Optional: Live Firebase Configuration
# If omitted or left blank, the application automatically uses the built-in
# LocalStorage Mock Firebase Adapter with full multi-user and UID separation!
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

### Step 3: Start Frontend and Backend Concurrently
Run both the Node.js backend server (port 5000) and the Vite frontend (port 5173) with a single command:
```bash
npm start
```
- **Frontend Web App**: `http://localhost:5173`
- **Backend API**: `http://localhost:5000/api/health`

---

## 🔥 Firebase Setup & Firestore Rules

### Setting Up Firebase Cloud (Optional for Live Deployment)
1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a project (e.g. `smart-student-assistant`).
2. **Enable Authentication**:
   - Navigate to **Build > Authentication > Sign-in method**.
   - Enable **Email/Password**.
3. **Enable Cloud Firestore**:
   - Navigate to **Build > Firestore Database > Create database**.
   - Select your region and choose **Start in production mode**.
4. **Copy Web App Credentials**:
   - Go to **Project Settings > General > Your apps > Web app**.
   - Copy the configuration object and paste into `client/.env`.

### Firestore Security Rules (`firestore.rules`)
Deploy the included `firestore.rules` via the Firebase Console or Firebase CLI:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // User profile document - only the authenticated student can read and write their profile
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Attendance records - scoped strictly by userId
    match /attendance/{recordId} {
      allow read, write: if request.auth != null && (
        resource == null || resource.data.userId == request.auth.uid
      ) && request.resource.data.userId == request.auth.uid;
    }
    
    // Assignment items - scoped strictly by userId
    match /assignments/{assignmentId} {
      allow read, write: if request.auth != null && (
        resource == null || resource.data.userId == request.auth.uid
      ) && request.resource.data.userId == request.auth.uid;
    }
    
    // Study sessions & timer logs - scoped strictly by userId
    match /studySessions/{sessionId} {
      allow read, write: if request.auth != null && (
        resource == null || resource.data.userId == request.auth.uid
      ) && request.resource.data.userId == request.auth.uid;
    }
    
    // Examination records - scoped strictly by userId
    match /exams/{examId} {
      allow read, write: if request.auth != null && (
        resource == null || resource.data.userId == request.auth.uid
      ) && request.resource.data.userId == request.auth.uid;
    }
    
    // Notifications - scoped strictly by userId
    match /notifications/{notificationId} {
      allow read, write: if request.auth != null && (
        resource == null || resource.data.userId == request.auth.uid
      ) && request.resource.data.userId == request.auth.uid;
    }
    
    // Revision plans - scoped strictly by userId
    match /revisionPlans/{planId} {
      allow read, write: if request.auth != null && (
        resource == null || resource.data.userId == request.auth.uid
      ) && request.resource.data.userId == request.auth.uid;
    }

    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

---

## 🧪 Testing Verification Checklist

- [x] **Website Opening Page**: Professional hero, tagline, previews, navbar, and quick access.
- [x] **Student Signup**: Validation for roll number format (`21CS108`), password length, matching password, and 6-digit OTP verification.
- [x] **Student Login**: Authentication with either Email ID or Roll Number, password toggle, and complete Forgot Password OTP flow.
- [x] **Main Dashboard**: Top statistics cards (Attendance $\ge 75\%$ green/$< 75\%$ red, Study timer circular meter, Exam countdown), Middle Task Tracker with filters, and Bottom Quick Actions.
- [x] **Attendance Management**: Mark attendance (*Present*/*Absent*), calculate attendance %, alert for $< 75\%$, and live future attendance prediction calculator based on real numbers.
- [x] **Assignment Tracker**: Add, Edit, Delete, filter by priority, highlight overdue assignments, and due-tomorrow alerts.
- [x] **Study Tracker**: 25m Pomodoro timer, Stopwatch, start/stop/reset controls, today/weekly/monthly study hours, consecutive study streaks, and daily goals.
- [x] **Exam Planner**: Upcoming exams with live countdown in days, revision topics checklist, and preparation alerts within 5 days.
- [x] **Productivity Analytics**: Graphs 1, 2, and 3 using Recharts and multi-factor productivity score out of 100 with actionable performance insights.
- [x] **PDF Reports**: Official Attendance Report PDF & Productivity Report PDF generation and instant download with jsPDF.
- [x] **Notifications**: Dynamic alerts for attendance shortage, tasks due tomorrow, approaching exams, and daily study goal reminders.
- [x] **Student Profile**: Real-time profile details, roll number, department, year, edit profile, and secure password updates.
- [x] **About Page**: Exact official application mission and pillars.
- [x] **Responsive Layout**: Designed for mobile, tablet, laptop, and desktop viewports.

---

## 📄 License
This project is open-source and created for academic excellence.
