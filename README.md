# RoadWatch

RoadWatch is a Firebase-hosted Next.js dashboard for camera-based traffic violation detection.

## Deployment

The website deploys with Firebase App Hosting.

Required env vars:
- `NEXT_PUBLIC_APP_URL`
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `FB_ADMIN_PROJECT_ID`
- `FB_ADMIN_CLIENT_EMAIL`
- `FB_ADMIN_PRIVATE_KEY`
- `INGEST_API_SECRET`
- `PLATE_RECOGNIZER_API_TOKEN` (optional; defaults to the bundled Snapshot Cloud token)
- `OPENAI_API_KEY`

Build and deploy:

```bash
npm install
npm run build
npm run deploy
```

## Camera Onboarding

Camera onboarding is website-first from `Admin -> Cameras -> Connect Camera`.

The flow is now:
1. Register a camera in the website.
2. Download the Windows or macOS camera kit ZIP.
3. Extract the ZIP, run `START_HERE`, and wait for the first live detection.

Each generated ZIP contains:
- `camera.config`
- `setup_wizard.py`
- `models/`
- `models/easyocr/model/`
- platform launchers from `camera-runtime/templates`

The generated config always uses `model_dir: "./models"`.

## Canonical Camera Runtime

The only maintained runtime source lives in `camera-runtime/`.

Key folders:
- `camera-runtime/source/`: camera wizard runtime
- `camera-runtime/models/`: shipped YOLO weights
- `camera-runtime/templates/`: common and platform-specific kit files

The website bundle route is:

```text
GET /api/cameras/[cameraId]/bundle?platform=windows|macos
```

That route validates admin access, injects a fresh `camera.config`, and streams a ZIP built from the canonical runtime assets.

## Template Builds

The repo includes `.github/workflows/build-camera-kit-templates.yml` as the packaging entrypoint for future native Windows and macOS runtime builds.

Today the generated kits already contain the full runtime source and all model files. Platform-specific signed app or exe templates can be dropped into `camera-runtime/templates/{platform}` without changing the bundle API or website flow.
