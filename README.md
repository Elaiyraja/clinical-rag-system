# ClinicalCare AI — Beginner-friendly full-stack starter

A student project for **synthetic-data clinical record monitoring**.

## What this project does
- Register and view synthetic/demo patients.
- Store previous and current clinical observations in Firebase Firestore.
- Update the dashboard in realtime with Firestore `onSnapshot`.
- Compare structured historical observations (change/trend display, not diagnosis).
- Ask Gemini to produce a clinician-facing summary of supplied records.
- Display GREEN / YELLOW / RED workflow labels **only after an authorized clinician approves them**.
- Keep disease categories modular: cancer, heart, brain/neurology, liver, kidney, diabetes, fracture, and other.

## Important medical limitation
This is an educational prototype, **not a medical device, diagnostic tool, clinical trial system, or substitute for care**. Do not enter real patient data. Use synthetic records only unless your institution has completed the required ethics, privacy, security, and regulatory reviews. The sample rules are intentionally not medical thresholds. A clinician must select and approve a status after reviewing the case. RED is an escalation workflow label, not an AI diagnosis. Emergency symptoms should be handled through local emergency services, not this application.

Cancer stage is not inferred by this app. A stage can only be entered as a clinician-confirmed documented value, with its source and date.

## Requirements
- Node.js 24.x (LTS)
- npm
- VS Code
- A Firebase project
- A Gemini API key (Google AI Studio)

## 1. Open the project
Unzip the project, open the `ClinicalCare-AI` folder in VS Code.

## 2. Configure Firebase
1. Create a Firebase project at https://console.firebase.google.com/
2. Add a **Web app** and copy its config.
3. Enable **Firestore Database**.
4. Enable **Authentication → Sign-in method → Email/Password**.
5. Create a user for yourself in Authentication.
6. In Firestore, create a database.
7. In Firebase Console → Project settings → Service accounts, generate a private key for the backend service account. Keep it private.

### Frontend environment
Copy `frontend/.env.example` to `frontend/.env` and fill in the Firebase Web App values. The `VITE_` values are public client configuration, not secrets. Security is enforced by Firebase Auth and Firestore Rules.

### Firestore rules
Publish the contents of `firebase/firestore.rules` in Firebase Console → Firestore → Rules.

The starter rules permit signed-in users to read/write app data for a classroom demo. For a real deployment, replace this with verified roles, least-privilege access, institution-specific authorization, and a security review. Do not use this demo rule set with real patient data.

## 3. Configure backend secrets
Copy `backend/.env.example` to `backend/.env`.
- `GEMINI_API_KEY`: create at https://aistudio.google.com/apikey
- `FIREBASE_SERVICE_ACCOUNT_PATH`: absolute path to your downloaded service-account JSON file, outside the project folder if possible.
- `FIREBASE_PROJECT_ID`: Firebase project ID.

Never put Gemini keys or Firebase Admin credentials in frontend code, GitHub, screenshots, or public repositories. `.env` and service-account JSON files are ignored by Git.

## 4. Install dependencies
Open two VS Code terminals.

Terminal 1:
```bash
cd backend
npm install
npm run dev
```

Terminal 2:
```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal (usually http://localhost:5173).

## 5. Sign in and load demo records
1. Sign in using the Email/Password account you created in Firebase Authentication.
2. Click **Load synthetic demo patients**.
3. Open a patient to view their records.
4. Add a synthetic observation if needed.
5. Ask Gemini for a summary. The summary is advisory and must be reviewed by a clinician.
6. A clinician can select GREEN / YELLOW / RED and provide a reason. The status is saved with the clinician's UID and timestamp.

## API routes
- `GET /api/health` — backend health check
- `POST /api/ai/summarize` — Gemini summary of supplied synthetic record text

The backend verifies Firebase ID tokens for API requests. The frontend sends the current user's Firebase ID token.

## Deploy the whole site to Vercel
Deploy this project as **one Vercel project**. In Vercel, set the Root Directory to the folder containing this README and the root `package.json` (the `ClinicalCare-AI` folder). The root Vercel configuration builds the frontend and routes `/api/*` to the backend function, so both use the same domain.

Add these environment variables to the Vercel project:
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `FIREBASE_API_KEY` — the Firebase Web API key, used by the backend to verify ID tokens
- `FIREBASE_PROJECT_ID`
- `GEMINI_API_KEY`

Set them for the Production environment (and Preview if needed), then deploy. The frontend uses same-origin `/api` requests in production; no separate backend URL or second Vercel project is needed. Verify the deployment at `/api/health`.

Do not set `FIREBASE_SERVICE_ACCOUNT_PATH` on Vercel; it is only for local development because the path refers to a file on your computer. Keep `GEMINI_API_KEY` private.

## Deploy the frontend to Firebase Hosting
The Firebase project `clinical-ai-bfa39` has a registered Web app. Its public Firebase client configuration is in `frontend/.env.example`; copy it to `frontend/.env` for local builds. Firebase Hosting serves the built frontend from `frontend/dist`. The `(default)` Firestore database was created in `asia-south1` (Mumbai) with deletion protection enabled, and the demo Firestore rules are deployed.

```bash
npx firebase-tools login
npm install
npm run build
npx firebase-tools deploy --only hosting --project clinical-ai-bfa39
```

Firebase Hosting deploys the frontend only. The Gemini API backend is not deployed by this Hosting configuration, so AI summaries are unavailable until a backend is deployed and configured with a private `GEMINI_API_KEY`. To sign in, enable Email/Password and Google providers in Firebase Authentication and create a synthetic-data test user. The deployed Firestore rules allow any signed-in user to read and write demo records; they are not suitable for real patient data. This prototype must only use synthetic records; do not enter protected health information.

## Project structure
```text
ClinicalCare-AI/
├── api/
├── frontend/
├── backend/
├── firebase/
└── README.md
```

## Before any real-world pilot
You would need, at minimum: clinical governance, validated disease-specific protocols, clinician credential/role verification, informed consent, ethics approval where applicable, privacy impact assessment, secure hosting, encryption/key management, audit logging, retention/deletion policy, incident response, accessibility testing, and applicable Indian legal/regulatory review. A student prototype should remain on synthetic data.
