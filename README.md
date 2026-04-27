# 👁️ Eye Arena – AI Digital Eye Health Platform

A complete, production-ready web application for AI-powered eye health monitoring, therapy, and diagnostics.

## 📁 Folder Structure

```
eye-arena/
├── index.html              ← Landing / Home Page
├── css/
│   └── dashboard.css       ← Shared dashboard styles
├── js/
│   └── shared.js           ← Shared JS (sidebar, header, chatbot, voice)
└── pages/
    ├── login.html           ← Sign In / Sign Up page
    ├── dashboard.html       ← Module 1: Dashboard Overview
    ├── livescan.html        ← Module 2: Live Eye Scan
    ├── vision.html          ← Module 3: Vision Test
    ├── analysis.html        ← Module 4: Eye Analysis
    ├── fatigue.html         ← Module 5: Fatigue Monitor
    ├── therapy.html         ← Module 6: Eye Therapy (6 exercises)
    ├── report.html          ← Module 9: Smart Health Report (PDF)
    └── recommendations.html ← Module 10: AI Recommendations
```

## 🚀 How to Run


1. **Open** `index.html` in any modern browser (Chrome recommended)
2. Click **Get Started** → Login → Dashboard
3. Allow **camera access** when prompted for live scan/analysis

> ⚠️ Best experienced in **Google Chrome** or **Microsoft Edge** for full camera and voice API support.

## 🧩 Modules Included

| Module | Page | Features |
|--------|------|----------|
| Dashboard | dashboard.html | Health cards, webcam preview, score, quick access |
| Live Eye Scan | livescan.html | Webcam + AI mesh simulation, EAR, blink rate |
| Vision Test | vision.html | Snellen letters, timer, score, levels |
| Eye Analysis | analysis.html | Pixel redness detection, dryness, strain |
| Fatigue Monitor | fatigue.html | EAR gauge, blink counter, drowsiness levels |
| Eye Therapy | therapy.html | 6 fullscreen canvas exercises |
| Health Report | report.html | PDF download via jsPDF |
| Recommendations | recommendations.html | 20-20-20 timer, water tracker, daily schedule |

## 🤖 AI Features

- **Voice Assistant** (🎙️ button in header) – Speak commands like:
  - *"Start scan"* → opens Live Scan
  - *"Open vision test"* → opens Vision Test
  - *"Start exercise"* → opens Eye Therapy
  - Supports **English** and **Telugu**

- **AI Chatbot** (💬 floating button) – Ask eye health questions:
  - Eye strain, dry eyes, redness, exercises
  - Bilingual: English / Telugu

- **Smart PDF Report** – Download comprehensive health report

## 🏋️ Eye Therapy Exercises

1. **Moving Dot Tracking** – Follow glowing dot across patterns
2. **Focus Shift** – Alternate between near/far dots (2s intervals)
3. **Circular Movement** – Follow dot on circular path (CW/CCW)
4. **Blink Training** – Sync blinks with animated eye, count tracker
5. **Infinity Tracking** – Follow ∞ lemniscate path
6. **Target Pop Game** – Click appearing targets for score + reaction time

All exercises open in **fullscreen** with completion messages.

## 💻 Technologies Used

- **Vanilla HTML5/CSS3/JavaScript** – No frameworks required
- **Web Speech API** – Voice commands and responses
- **getUserMedia API** – Live webcam access
- **Canvas API** – All animations and exercises
- **jsPDF (CDN)** – PDF report generation
- **Google Fonts** – Syne + DM Sans typography

## 🎨 Design System

- **Colors**: Blue (#0ea5e9) + Indigo (#2563eb) + Cyan (#06b6d4)
- **Typography**: Syne (headings) + DM Sans (body)
- **Style**: Glassmorphism cards, smooth gradients, medical-professional UI
- **Responsive**: Works on desktop, tablet, and mobile

## ⚠️ Medical Disclaimer

This platform is for **preliminary screening purposes only**. It is **NOT** a substitute for professional medical advice, diagnosis, or treatment. Always consult a licensed ophthalmologist for accurate eye health assessment.

---
© 2026 Eye Arena – AI Digital Eye Health Platform
