# 🌾 KrishiOS — Offline-First Edge AI Operating System for Agriculture

<!-- uc-header:start -->

<p align="center">
  <img src="https://img.shields.io/badge/Hackathon-Induction%20demo%20day-6b3fa0?style=flat-square" alt="Hackathon: Induction demo day">
  <img src="https://img.shields.io/badge/Team-4%20Brain-15131a?style=flat-square" alt="Team 4 Brain">
  <img src="https://img.shields.io/badge/Status-Live-2f8f5b?style=flat-square" alt="Status: Live">
  <img src="https://img.shields.io/badge/Flutter-30363d?style=flat-square" alt="Flutter">
  <img src="https://img.shields.io/badge/PyTorch-30363d?style=flat-square" alt="PyTorch">
  <img src="https://img.shields.io/badge/ONNX-30363d?style=flat-square" alt="ONNX">
  <img src="https://img.shields.io/badge/Next.js-30363d?style=flat-square" alt="Next.js">
</p>

<p align="center"><a href="https://krishios.vercel.app/"><b>Open the live site</b></a> · <a href="../README.md">All hackathon projects</a></p>

<!-- uc-header:end -->


[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)
[![Flutter](https://img.shields.io/badge/Flutter-3.27+-02569B?logo=flutter)](https://flutter.dev)
[![Next.js 16](https://img.shields.io/badge/Next.js-16.2.11-000000?logo=nextdotjs)](https://nextjs.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688?logo=fastapi)](https://fastapi.tiangolo.com)
[![ONNX Runtime](https://img.shields.io/badge/ONNX_Runtime-Edge_AI-blue?logo=onnx)](https://onnxruntime.ai)

> *"KrishiOS — where krishi (cultivation) meets wisdom. Built for the farmer who works the land, not the internet. krishi · संस्कृति · cultivation"*

---

## 🌟 Overview & Key Innovations

**KrishiOS** is an enterprise-grade, offline-first operating system designed specifically for smallholder farmers working in remote, low-connectivity agricultural zones. By embedding **ONNX Edge AI models** directly inside Flutter mobile and web clients, KrishiOS delivers instantaneous crop disease diagnosis (`14ms` latency) with **zero internet dependency**.

```
                           +------------------------------------+
                           |        KrishiOS Client Platform    |
                           |   (Flutter Mobile App / Web App)   |
                           +-----------------+------------------+
                                             |
                                             v
                      +----------------------------------------------+
                      |         ONNX On-Device Neural Engine        |
                      |   (38-Class MobileNetV3 / ResNet Backbone)   |
                      +----------------------+-----------------------+
                                             |
                     +-----------------------+-----------------------+
                     |                                               |
                     v                                               v
     +-------------------------------+               +-------------------------------+
     |  Offline AES-256 Storage      |               |  Vercel / Cloud FastAPI Gateway|
     |  (Hive Encrypted Database)    |               |  (Remote Fallback & Telemetry)|
     +-------------------------------+               +-------------------------------+
```

---

## 📚 Official Technology & Documentation Matrix

| Technology Component | Official Documentation & References | Description |
| :--- | :--- | :--- |
| **On-Device ONNX Edge AI** | [https://onnx.ai/](https://onnx.ai/) | Runs full 38-class neural classification directly on device. |
| **ONNX Runtime (Mobile/Edge)** | [https://onnxruntime.ai/](https://onnxruntime.ai/) | High-performance inference engine for Mobile/Web. |
| **Flutter Cross-Platform** | [https://flutter.dev/](https://flutter.dev/) | Single codebase for Android, iOS, Web, and Desktop. |
| **Next.js 16 Platform** | [https://nextjs.org/](https://nextjs.org/) | Production SSR/SSG Web platform with Turbopack. |
| **FastAPI Backend Gateway** | [https://fastapi.tiangolo.com/](https://fastapi.tiangolo.com/) | High-throughput Python ASGI API server. |
| **PyTorch & TorchScript** | [https://pytorch.org/](https://pytorch.org/) | Deep learning model training & C++ JIT compilation. |
| **Open-Meteo Weather API** | [https://open-meteo.com/](https://open-meteo.com/) | Free hyper-local weather & biotic risk radar. |
| **Firebase Services** | [https://firebase.google.com/](https://firebase.google.com/) | Authentication, Firestore, and Storage. |

---

## ⚡ Features & Capabilities

- 🔬 **Instant Crop Disease Diagnostics**: 38-class plant pathology recognition (Tomatoes, Potatoes, Rice, Wheat, Apples, Corn, Grapes).
- 🎙️ **Kavya Voice Advisory**: Native voice assistant in 7 regional Indian languages (English, Hindi, Bengali, Telugu, Tamil, Kannada, Marathi).
- 📊 **Yield & Health Analytics**: Field diagnostic telemetry, lifetime scan tracking, and biotic risk radar for humidity alerts.
- 💬 **Farmer Community Forum**: Offline-synced community discussion board for sharing remedies and extension advice.
- 📱 **Unified Mobile Top Header**: Clean responsive navigation with brand logo, drawer toggle, and status indicators.

---

## 🛠️ Step-by-Step Local Setup Guide

### 1. Prerequisites
Ensure you have the following installed on your developer workstation:
- **Flutter SDK**: `>= 3.27.0` ([Install Guide](https://docs.flutter.dev/get-started/install))
- **Node.js**: `>= 20.0.0` ([Download Node.js](https://nodejs.org/))
- **Python**: `>= 3.10` ([Download Python](https://www.python.org/))
- **Git**: Latest version

---

### 2. Clone Repository
```bash
git clone https://github.com/ZoroDev0/university-chronicles.git
cd university-chronicles/hackathons/krishios
```

---

### 3. Run Python AI Backend Gateway locally

```bash
cd backend

# Create virtual environment
python -m venv .venv

# Activate virtual environment (Windows PowerShell)
.\.venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start FastAPI Uvicorn Server on Port 8000
python app.py
```
> Server will start at: `http://localhost:8000` (Swagger docs at `http://localhost:8000/docs`).

---

### 4. Run Next.js 16 Website & App Server

```bash
cd ../website

# Install Node dependencies
npm install

# Start Next.js Development Server (with automatic Python API Proxying)
npm run dev
```
> Website live at: `http://localhost:3000`  
> Web App Workstation live at: `http://localhost:3000/app/index.html`

---

### 5. Run Flutter Mobile App (Android / Desktop / Web)

```bash
cd ../frontend

# Fetch Flutter packages
flutter pub get

# Run on Chrome Web
flutter run -d chrome

# Build Release APK for Android Devices
flutter build apk --release
```
> APK location: `frontend/build/app/outputs/flutter-apk/app-release.apk`

---

## 🌐 Production Deployment Guide

### Deploying Everything to Vercel (100% Free • No Credit Card Needed)

1. Sign up/Log in to [Vercel.com](https://vercel.com).
2. Click **Add New Project** ➔ Import `ZoroDev0/university-chronicles`.
3. Set **Root Directory**: `hackathons/krishios/website`
4. Click **Deploy**.

Vercel deploys the entire application stack under **one link** (the live copy):
- 🌐 **Landing Page**: `https://krishios.vercel.app`
- 📱 **Flutter Web App**: `https://krishios.vercel.app/app/index.html`
- 🐍 **Serverless Python Backend**: `https://krishios.vercel.app/api/predict`

---

## 📂 Project Directory Structure

```
KrishiOS/
├── ai/                      # Jupyter Notebooks & ML Training Scripts
├── backend/                 # FastAPI REST API Gateway & Dockerfile
│   ├── app.py               # Main FastAPI Server
│   ├── requirements.txt     # Python Dependencies
│   └── Dockerfile           # Production Container Spec
├── frontend/                # Flutter Cross-Platform Application
│   ├── lib/
│   │   ├── features/        # Scan, Stats, Weather, Community, Auth
│   │   ├── shared/          # Models, Services, Widgets (KrishiMobileHeader)
│   │   └── main.dart        # Entrypoint
│   └── pubspec.yaml         # App Manifest & Assets
└── website/                 # Next.js 16 Editorial Web Platform
    ├── public/app/          # Embedded Compiled Flutter Web App
    ├── api/index.py         # Serverless Python Function for Vercel
    ├── src/components/      # UI Components (Hero, Navbar, Features, Footer)
    └── next.config.ts       # Next.js Config & API Rewrites
```

---

## 👥 Team 4 Brain

Built with passion by **Team 4 Brain** for smallholder farmers.

> *"KrishiOS — where krishi (cultivation) meets wisdom. Built for the farmer who works the land, not the internet."*

<!-- uc-footer:start -->

---

<p align="center"><a href="../README.md">← All hackathon projects</a> · <a href="../../README.md">University Chronicles</a> · Made by <a href="https://github.com/ZoroDev0">Zoro</a></p>

<!-- uc-footer:end -->
