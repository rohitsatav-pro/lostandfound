# Campus Lost & Found AI

College mini-project. React + Vite frontend, Flask backend, Firebase Authentication + Firestore (free plan, no Storage), CLIP image matching (Phase 6).

## Status
- Phase 1: landing page, routing, Flask skeleton
- Phase 2: register, login, logout, password reset, email verification, Google sign-in, protected routes, admin claim script
- Phase 3: dashboard, lost/found reports, photos (shrunk in the browser and stored in Firestore)
- Phase 4: voice-to-text (Web Speech API) in both report forms
- Phase 5: browse, search, filters, item details
- Phase 6: CLIP matching (backend) and match results page
- Phase 7: claims with verification questions, notifications, admin claim review (approve/reject/return)
- Phase 8: admin dashboard with charts, report/user management, security desk, hotspot analytics, automatic expiry
- Next: Phase 9-10 hardening, testing report and documentation

## Setup (Windows, PowerShell)

### 1. Firebase (console.firebase.google.com)
1. Create a project and register a Web app. Copy its config values.
2. Authentication -> Sign-in method: enable Email/Password (and Google, optional).
3. Firestore Database -> Create database, then Rules -> paste `firebase/firestore.rules` -> Publish.
4. Project settings -> Service accounts -> Generate new private key. Save the JSON OUTSIDE this folder (for example `D:\secrets\firebase-key.json`). Never share or commit it.

### 2. Backend (terminal 1)
```
cd backend
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env
```
Edit `backend\.env` so it contains: `GOOGLE_APPLICATION_CREDENTIALS=D:\secrets\firebase-key.json`
```
.\venv\Scripts\python.exe app.py
```

### 3. Frontend (terminal 2)
```
cd frontend
npm install
copy .env.example .env
```
Paste your Firebase web config values into `frontend\.env`, then:
```
npm run dev
```
(If PowerShell blocks npm, use `npm.cmd` instead.) Open http://localhost:5173 in Chrome.

### 4. First admin
Register on the site, then:
```
cd backend
.\venv\Scripts\python.exe scripts\set_admin.py your-email@example.com
```
Log out and back in.

## Security notes
- `.env` files and the service-account JSON are git-ignored. The VITE_FIREBASE_* values are public client identifiers; the service-account JSON is secret.
- Roles are Firebase custom claims set only by the script above.

## AI matching setup (Phase 6, one time)
```
cd backend
.\venv\Scripts\python.exe -m pip install torch --index-url https://download.pytorch.org/whl/cpu
.\venv\Scripts\python.exe -m pip install -r requirements-ai.txt
.\venv\Scripts\python.exe -m pip install pytest
```
The first match request downloads the CLIP model (about 600 MB) and can take several minutes. Run the unit tests with `.\venv\Scripts\python.exe -m pytest tests`.
The backend no longer auto-reloads: restart it (Ctrl+C, run again) after editing Python files.

## Roles
```
.\venv\Scripts\python.exe scripts\set_admin.py admin@example.com            (admin)
.\venv\Scripts\python.exe scripts\set_admin.py guard@example.com security   (security desk)
```
Claims, notifications and admin actions go through the Flask API (Firebase token verified); Firestore rules keep those collections closed to browsers.

## Expiry
Reports expire after the number of days set on Admin > Settings (default 30). The backend checks every hour while it is running.
If you do not keep it running, schedule `backend\scripts\expire_items.py` with Windows Task Scheduler.
