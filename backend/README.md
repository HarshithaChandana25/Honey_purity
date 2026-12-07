# HoneyLens – Backend & Database Module (Member 3 & Member 4)

Backend REST API, PostgreSQL database layer, and QR Traceability / Digital Honey Passport module for **HoneyLens: AI-Based Honey Quality Screening and Digital Traceability System**.

## Tech Stack
- **Python 3** + **FastAPI** + **Uvicorn**
- **PostgreSQL** + **SQLAlchemy 2.x** (`psycopg` v3 driver)
- **Pydantic v2** + **pydantic-settings**
- **JWT Authentication** (`PyJWT`) + **Argon2id** password hashing (`argon2-cffi`)
- **Python Multipart** + **Pillow** + **OpenCV** (`opencv-python-headless`)
- **QR Code Generation** (`qrcode` + `Pillow`)

---

## Project Structure

```text
backend/
  app/
    main.py                 # FastAPI app, CORS, lifespan DB init, /uploads static mount
    config.py               # Environment-based configuration
    database.py             # SQLAlchemy engine, session dependency, init_db & health check
    models/                 # SQLAlchemy ORM models (users, honey_samples, sample_images, screening_results)
    schemas/                # Pydantic v2 request/response schemas
    routers/                # REST API route handlers (auth, samples, images, screening, dashboard, passports)
    services/               # Business logic, QR generation, public passport, and AI/ML integration
    utils/                  # Security (JWT/Argon2), unique sample ID generator, image validation
  uploads/                  # Local storage for uploaded honey sample images
  qr_codes/                 # Local storage for generated sample QR code PNGs
  tests/                    # End-to-end API, QR traceability, and passport tests
  init_db.py                # Standalone database connectivity check & table creation script
  requirements.txt
  .env.example
  README.md
```

---

## Database Schema (PostgreSQL)

1. **`users`** — Registered users (`id`, `full_name`, `email`, `hashed_password`, `organization`, `role`, `is_active`, `created_at`, `updated_at`)
2. **`honey_samples`** — Traceable honey samples (`sample_id` PK e.g. `HL-20261207-A3F91C`, `user_id` FK -> `users.id`, `honey_type`, `producer_name`, `producer_location`, `honey_source`, `harvest_date`, `batch_number`, `collection_date`, `description`, `status`, `created_at`, `updated_at`)
3. **`sample_images`** — Uploaded JPG/JPEG/PNG image metadata (`id`, `sample_id` FK -> `honey_samples.sample_id`, `original_filename`, `stored_filename`, `file_path`, `content_type`, `file_size_bytes`, `width`, `height`, `uploaded_by`, `uploaded_at`)
4. **`screening_results`** — AI/ML quality screening outputs (`id`, `sample_id` FK -> `honey_samples.sample_id`, `image_id` FK -> `sample_images.id`, `user_id` FK -> `users.id`, `risk_category`, `prediction_confidence`, `colour_analysis`, `texture_analysis`, `clarity_analysis`, `crystallization_observations`, `bubble_observations`, `is_placeholder`, `model_version`, `notes`, `screened_at`)

---

## Setup & Execution Instructions

### 1. Create & Configure PostgreSQL
Create a PostgreSQL database named `honeylens`:
```sql
CREATE DATABASE honeylens;
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` inside `backend/` and update your credentials:
```bash
cd backend
cp .env.example .env
```
Edit `.env`:
```env
DATABASE_URL=postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/honeylens
DB_CONNECT_TIMEOUT=3
DB_POOL_TIMEOUT=10
JWT_SECRET_KEY=replace-with-a-strong-random-secret
FRONTEND_BASE_URL=http://localhost:5173
PASSPORT_PATH_PREFIX=/passport
QR_CODE_DIR=qr_codes
```

#### Configuring the Frontend Passport URL
Every generated QR code encodes `{FRONTEND_BASE_URL}{PASSPORT_PATH_PREFIX}/{sample_id}`:
- **React Frontend (local dev):** `FRONTEND_BASE_URL=http://localhost:5173` -> QR opens `http://localhost:5173/passport/HL-YYYYMMDD-XXXXXX`.
- **Production Frontend:** `FRONTEND_BASE_URL=https://honeylens.example.com` -> QR opens `https://honeylens.example.com/passport/HL-YYYYMMDD-XXXXXX`.
- **Standalone Phone Scan (without frontend running):** Bind Uvicorn to `0.0.0.0` and set `FRONTEND_BASE_URL=http://<YOUR_LAN_IP>:8000` (for example `http://192.168.1.25:8000`). The backend serves a mobile-friendly read-only HTML Digital Honey Passport directly at `GET /passport/{sample_id}`.
- If you change `FRONTEND_BASE_URL`, existing QR PNG files are automatically regenerated when next requested via `GET /api/samples/{sample_id}/qr` (or force via `?refresh=true`).

### 3. Create Virtual Environment & Install Dependencies
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### 4. Initialize Database Tables
```powershell
python init_db.py
```
*(Tables are also verified/created automatically when the FastAPI server starts.)*

### 5. Run the FastAPI Server
```powershell
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- **Swagger UI:** http://127.0.0.1:8000/docs
- **ReDoc:** http://127.0.0.1:8000/redoc
- **Health Check:** http://127.0.0.1:8000/health

### 6. Run Automated Tests
With PostgreSQL (or SQLite for quick local verification):
```powershell
cd backend
$env:DATABASE_URL="sqlite:///./test_honeylens.db"
.\.venv\Scripts\python.exe -m pytest -v
```

---

## API Endpoints

### Authentication
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | Public | Register a new user and return JWT |
| POST | `/api/auth/login` | Public | Login with email & password, return JWT |
| GET | `/api/auth/me` | Bearer | Get current authenticated user profile |

### Honey Samples
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/samples` | Bearer | Register a honey sample (auto-generates `sample_id`) |
| GET | `/api/samples` | Bearer | List all samples belonging to current user |
| GET | `/api/samples/{sample_id}` | Bearer | Get sample details, images, and screening results |
| PUT | `/api/samples/{sample_id}` | Bearer | Update sample traceability details |
| DELETE | `/api/samples/{sample_id}` | Bearer | Delete sample, DB children, and uploaded image/QR files |
| GET | `/api/samples/{sample_id}/qr` | Bearer | Retrieve (or download with `?download=true`) the sample's PNG QR code |

### QR Traceability & Digital Honey Passport (Public, Read-Only)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/public/passports/{sample_id}` | Public | Retrieve sanitized, read-only Digital Honey Passport JSON |
| GET | `/passport/{sample_id}` | Public | Render mobile-friendly read-only HTML Digital Honey Passport page |

### Images
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/samples/{sample_id}/upload` | Bearer | Upload JPG/JPEG/PNG image (`multipart/form-data`, key `file`) |
| GET | `/api/samples/{sample_id}/images` | Bearer | List uploaded images for a sample |

### AI Screening
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/samples/{sample_id}/screen` | Bearer | Run OpenCV + AI screening and store result |
| GET | `/api/samples/{sample_id}/results` | Bearer | Get screening history for a sample |

### Dashboard
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/dashboard/stats` | Bearer | Get counts and risk breakdown for current user |
| GET | `/api/dashboard/recent-samples` | Bearer | Get most recent samples for current user |

---

## Sample API Requests

### Register & Login
```bash
curl -X POST http://127.0.0.1:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "full_name": "Aarav Sharma",
    "email": "aarav@honeylens.local",
    "password": "StrongPassword123!",
    "organization": "HoneyLab"
  }'
```

### Register a Honey Sample
```bash
curl -X POST http://127.0.0.1:8000/api/samples \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "honey_type": "Wildflower Raw Honey",
    "producer_name": "Green Valley Apiaries",
    "producer_location": "Coorg, Karnataka",
    "honey_source": "Coffee Blossom Flora",
    "harvest_date": "2026-10-15",
    "batch_number": "BATCH-2026-104",
    "collection_date": "2026-10-20",
    "description": "Unfiltered amber honey lot #4."
  }'
```

### Upload Sample Image
```bash
curl -X POST http://127.0.0.1:8000/api/samples/HL-20261207-A3F91C/upload \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -F "file=@sample_honey.jpg"
```

### Run AI Screening
```bash
curl -X POST http://127.0.0.1:8000/api/samples/HL-20261207-A3F91C/screen \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"notes": "First visual screening"}'
```

### Generate & Retrieve Sample QR Code
A PNG QR code is automatically generated in `backend/qr_codes/{sample_id}.png` when a sample is registered via `POST /api/samples`. To retrieve or download it:
```bash
# Retrieve inline PNG QR code (owner only)
curl -X GET http://127.0.0.1:8000/api/samples/HL-20261207-A3F91C/qr \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  --output HL-20261207-A3F91C_qr.png

# Force attachment download or regenerate after changing FRONTEND_BASE_URL
curl -X GET "http://127.0.0.1:8000/api/samples/HL-20261207-A3F91C/qr?download=true&refresh=true" \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  --output HL-20261207-A3F91C_qr.png
```

### Retrieve Public Digital Honey Passport (No Auth)
```bash
curl -X GET http://127.0.0.1:8000/api/public/passports/HL-20261207-A3F91C
```

Example response (when screening is pending):
```json
{
  "title": "Digital Honey Passport",
  "brand": "HoneyLens",
  "sample_id": "HL-20261207-A3F91C",
  "batch_number": "BATCH-2026-104",
  "producer_name": "Green Valley Apiaries",
  "producer_location": "Coorg, Karnataka",
  "honey_type": "Wildflower Raw Honey",
  "honey_source": "Coffee Blossom Flora",
  "harvest_date": "2026-10-15",
  "collection_date": "2026-10-20",
  "registration_date": "2026-12-07T10:15:30Z",
  "status": "registered",
  "screening_status": "Screening Pending",
  "latest_risk_category": null,
  "latest_screening_date": null,
  "description": "Unfiltered amber honey lot #4.",
  "screening": {
    "screening_state": "pending",
    "status_label": "Screening Pending",
    "is_screened": false,
    "is_placeholder": false,
    "risk_category": null,
    "prediction_confidence": null,
    "model_version": null,
    "screened_at": null,
    "observations": null,
    "disclaimer": "Screening Pending: No AI visual quality screening has been recorded for this sample yet. Visual screening never certifies chemical purity."
  },
  "disclaimer": "HoneyLens AI image screening provides visual quality risk indicators only. It does not verify chemical purity and does not replace accredited laboratory testing."
}
```

Example response (when placeholder screening has been run):
```json
{
  "title": "Digital Honey Passport",
  "brand": "HoneyLens",
  "sample_id": "HL-20261207-A3F91C",
  "batch_number": "BATCH-2026-104",
  "producer_name": "Green Valley Apiaries",
  "producer_location": "Coorg, Karnataka",
  "honey_type": "Wildflower Raw Honey",
  "honey_source": "Coffee Blossom Flora",
  "harvest_date": "2026-10-15",
  "collection_date": "2026-10-20",
  "registration_date": "2026-12-07T10:15:30Z",
  "status": "screened",
  "screening_status": "Preliminary / Unavailable (Placeholder Screening)",
  "latest_risk_category": null,
  "latest_screening_date": "2026-12-07T10:20:00Z",
  "description": "Unfiltered amber honey lot #4.",
  "screening": {
    "screening_state": "placeholder",
    "status_label": "Preliminary / Unavailable (Placeholder Screening)",
    "is_screened": true,
    "is_placeholder": true,
    "risk_category": null,
    "prediction_confidence": null,
    "model_version": "placeholder-v1.0",
    "screened_at": "2026-12-07T10:20:00Z",
    "observations": {
      "colour_analysis": "[PLACEHOLDER - ML model not connected] ...",
      "texture_analysis": "[PLACEHOLDER - ML model not connected] ...",
      "clarity_analysis": "[PLACEHOLDER - ML model not connected] ...",
      "crystallization_observations": "[PLACEHOLDER - ML model not connected] ...",
      "bubble_observations": "[PLACEHOLDER - ML model not connected] ..."
    },
    "disclaimer": "Preliminary placeholder screening output: automated ML risk scoring is currently unavailable. Image screening never certifies chemical purity."
  },
  "disclaimer": "HoneyLens AI image screening provides visual quality risk indicators only. It does not verify chemical purity and does not replace accredited laboratory testing."
}
```

Example response (when actual AI screening has completed):
```json
{
  "title": "Digital Honey Passport",
  "brand": "HoneyLens",
  "sample_id": "HL-20261207-A3F91C",
  "batch_number": "BATCH-2026-104",
  "producer_name": "Green Valley Apiaries",
  "producer_location": "Coorg, Karnataka",
  "honey_type": "Wildflower Raw Honey",
  "honey_source": "Coffee Blossom Flora",
  "harvest_date": "2026-10-15",
  "collection_date": "2026-10-20",
  "registration_date": "2026-12-07T10:15:30Z",
  "status": "screened",
  "screening_status": "AI Image Screened",
  "latest_risk_category": "Low",
  "latest_screening_date": "2026-12-07T10:25:00Z",
  "description": "Unfiltered amber honey lot #4.",
  "screening": {
    "screening_state": "completed",
    "status_label": "AI Image Screening Completed",
    "is_screened": true,
    "is_placeholder": false,
    "risk_category": "Low",
    "prediction_confidence": 0.91,
    "model_version": "honeylens-cnn-v1.0",
    "screened_at": "2026-12-07T10:25:00Z",
    "observations": {
      "colour_analysis": "Uniform golden amber HSV profile.",
      "texture_analysis": "Smooth viscous surface texture.",
      "clarity_analysis": "High optical clarity with minimal turbidity.",
      "crystallization_observations": "No coarse sugar crystal clusters detected.",
      "bubble_observations": "Natural micro-bubbles evenly dispersed."
    },
    "disclaimer": "AI Image Screening Completed: Risk category and visual observations reflect automated image analysis only and never claim or guarantee chemical purity."
  },
  "disclaimer": "HoneyLens AI image screening provides visual quality risk indicators only. It does not verify chemical purity and does not replace accredited laboratory testing."
}
```

### Scanning QR Codes with a Smartphone Camera
1. Ensure your phone and the HoneyLens server are on the same network (or deployed publicly over HTTPS).
2. Set `FRONTEND_BASE_URL` in `.env` to your reachable LAN/production host (for example `http://192.168.1.25:5173` for the React app, or `http://192.168.1.25:8000` to use the backend's built-in `/passport/{sample_id}` page).
3. Start the backend with `--host 0.0.0.0 --port 8000` so mobile devices can reach it.
4. Register a sample, fetch/display `GET /api/samples/{sample_id}/qr`, and scan it with your phone camera to open the Digital Honey Passport without logging in.

---

## Integration Notes for Team Members

### Member 1 (React Frontend) — Exact API Contract
- Base API URL: `http://127.0.0.1:8000` (configure via frontend env, e.g. `VITE_API_BASE_URL`).
- CORS is pre-configured for `http://localhost:3000` and `http://localhost:5173`.
- Send `Authorization: Bearer <access_token>` on all protected endpoints.
- Upload images using `FormData` with field name `file` to `POST /api/samples/{sample_id}/upload`.
- Display uploaded images using `<img src={`http://127.0.0.1:8000${image.image_url}`} />`.
- Check `is_placeholder` in screening responses: while Member 2's ML model is not connected yet, `is_placeholder` is `true`, `risk_category` is `null`, and `prediction_confidence` is `null`.

#### QR Code Display & Download (Protected — Sample Details Page)
- `POST /api/samples`, `GET /api/samples`, and `GET /api/samples/{sample_id}` include:
  - `qr_code_url`: `"/api/samples/{sample_id}/qr"`
  - `passport_url`: `"{FRONTEND_BASE_URL}/passport/{sample_id}"`
- **Endpoint:** `GET /api/samples/{sample_id}/qr`
  - **Headers:** `Authorization: Bearer <access_token>`
  - **Query params:** `download=true` (sets `Content-Disposition: attachment`), `refresh=true` (forces regeneration)
  - **200 Response:** `Content-Type: image/png` binary PNG image. Fetch as `Blob` (`URL.createObjectURL(blob)`).
  - **401 Response:** `{"detail": "Authentication credentials were not provided."}` (missing/invalid JWT)
  - **404 Response:** `{"detail": "Honey sample '{sample_id}' was not found."}` (unknown ID or not owned by user)

#### Public Digital Honey Passport (Unauthenticated — `/passport/:sampleId`)
- **Endpoint:** `GET /api/public/passports/{sample_id}`
  - **Headers:** None required (do NOT send `Authorization`).
  - **200 Response fields:**
    - `title` (`string`: `"Digital Honey Passport"`), `brand` (`string`: `"HoneyLens"`)
    - `sample_id`, `batch_number`, `producer_name`, `producer_location`, `honey_type`, `honey_source`, `harvest_date` (`YYYY-MM-DD`), `collection_date` (`YYYY-MM-DD`), `registration_date` (ISO datetime), `description` (`string | null`), `status` (`"registered" | "image_uploaded" | "screened"`)
    - `screening_status` (`string`), `latest_risk_category` (`"Low" | "Medium" | "High" | null`), `latest_screening_date` (`string | null`), `disclaimer` (`string`)
    - `screening`: `{ screening_state ("pending" | "placeholder" | "completed"), status_label, is_screened, is_placeholder, risk_category, prediction_confidence, model_version, screened_at, observations: { colour_analysis, texture_analysis, clarity_analysis, crystallization_observations, bubble_observations } | null, disclaimer }`
  - **404 Response:** `{"detail": "Digital Honey Passport for sample '{sample_id}' was not found."}`
  - **UI Rules:**
    - Show `"Screening Pending"` when `screening.screening_state === "pending"`.
    - Clearly badge as preliminary/unavailable when `screening.is_placeholder === true`.
    - Always display `screening.disclaimer` / `disclaimer` (never claim chemical purity from image screening).
- **QR Scanner / Scan-to-Open Workflow:**
  - Any QR scan returning a URL ending in `/passport/HL-YYYYMMDD-XXXXXX` can either navigate directly to that URL or parse the trailing `sample_id` segment and route to `/passport/${sampleId}`.

### Member 2 (AI / ML & OpenCV Module)
- Open `app/services/ai_integration.py`.
- Implement a function matching `MLPredictorFn`:
  ```python
  def predict_honey_quality(image_bgr: np.ndarray, sample_context: dict | None) -> AIScreeningPayload:
      ...
  ```
- Set `ACTIVE_ML_PREDICTOR = predict_honey_quality` in `app/services/ai_integration.py`.
- Return `AIScreeningPayload` with `risk_category` (`"Low" | "Medium" | "High"`), `prediction_confidence` (`0.0` to `1.0`), the 5 analysis strings, `is_placeholder=False`, and your `model_version`.
