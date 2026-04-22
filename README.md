# AI Physiotherapy Posture Coach

An end-to-end physiotherapy posture coaching product that checks exercise form from both a live camera feed and uploaded images. It detects body landmarks, scores posture quality, and gives correction suggestions so the user can improve form during practice.

- `frontend`: React + Vite UI
- `backend`: Node.js + Express API gateway
- `ai-service`: Python Flask service for pose detection and posture scoring

## What is included

- Product-style React UI with exercise selection
- Live camera mode for repeated posture checks during exercise
- Configurable accuracy alert threshold with correction popup
- Image upload mode for one-off posture analysis
- Express API for analysis requests
- Python AI service with MediaPipe Pose Landmarker integration
- Rule-based posture scoring and correction suggestions
- Annotated image response support for skeleton overlays

## Project structure

```text
frontend/     React client
backend/      Node.js API
ai-service/   Python AI service
```

## Quick start

### 1. Backend

```bash
cd backend
npm install
npm run dev
```

Runs on `http://localhost:4000`.

If you see `EADDRINUSE` for port `4000`, the backend is already running. Open the frontend directly, or stop the old backend first:

```bash
lsof -nP -iTCP:4000 -sTCP:LISTEN
kill <PID>
```

### 2. AI service

```bash
cd ai-service
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
python3 app.py
```

Runs on `http://localhost:5050`.

Port `5050` is used because macOS often reserves port `5000` for AirPlay Receiver. If you are currently in the project root, make sure you run `cd ai-service` before installing requirements because `requirements.txt` lives inside `ai-service/`.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Runs on `http://localhost:5173`.

## Product flow

The app supports two posture checking flows:

- **Live Camera**: starts the webcam, captures a frame every few seconds, and shows whether correction is needed.
- **Upload Image**: lets the user upload an exercise photo and receive the same score, detected mistakes, and correction tips.

MongoDB progress history, PDF reports, user accounts, and exercise plans can be added next.

## Environment notes

- The backend defaults to `http://127.0.0.1:5050` for the AI service.
- The frontend defaults to `http://localhost:4000` for the backend API.
- The AI service uses the MediaPipe Tasks `PoseLandmarker` API for real posture analysis.
- The expected model path is `ai-service/models/pose_landmarker_full.task`.
- If the model file is missing, the service attempts to download it from Google's official model storage on first run.
- The current scoring rules include:
  - overhead arm raise
  - side arm raise
  - squat hold
  - bicep curl hold
  - front arm raise
  - standing knee raise
  - forward lunge
  - shoulder press hold
