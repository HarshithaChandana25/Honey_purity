# HoneyLens – Backend & Database Module (Member 3)

Backend REST API and PostgreSQL database layer for **HoneyLens: AI-Based Honey Quality Screening and Digital Traceability System**.

## Tech Stack
- **Python 3** + **FastAPI** + **Uvicorn**
- **PostgreSQL** + **SQLAlchemy 2.x** (`psycopg` v3 driver)
- **Pydantic v2** + **pydantic-settings**
- **JWT Authentication** (`PyJWT`) + **Argon2id** password hashing (`argon2-cffi`)
- **Python Multipart** + **Pillow** + **OpenCV** (`opencv-python-headless`)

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
    routers/                # REST API route handlers (auth, samples, images, screening, dashboard)
    services/               # Business logic + Member 2 AI/ML integration interface
    utils/                  # Security (JWT/Argon2), unique sample ID generator, image validation
  uploads/                  # Local storage for uploaded honey sample images
  tests/                    # End-to-end API & integration tests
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
JWT_SECRET_KEY=replace-with-a-strong-random-secret
```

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
| DELETE | `/api/samples/{sample_id}` | Bearer | Delete sample, DB children, and uploaded image files |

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

---

## Integration Notes for Team Members

### Member 1 (React Frontend)
- Base API URL: `http://127.0.0.1:8000`
- CORS is pre-configured for `http://localhost:3000` and `http://localhost:5173`.
- Send `Authorization: Bearer <access_token>` on all protected endpoints.
- Upload images using `FormData` with field name `file` to `POST /api/samples/{sample_id}/upload`.
- Display uploaded images using `<img src={`http://127.0.0.1:8000${image.image_url}`} />`.
- Check `is_placeholder` in screening responses: while Member 2's ML model is not connected yet, `is_placeholder` is `true`, `risk_category` is `null`, and `prediction_confidence` is `null`.

### Member 2 (AI / ML & OpenCV Module)
- Open `app/services/ai_integration.py`.
- Implement a function matching `MLPredictorFn`:
  ```python
  def predict_honey_quality(image_bgr: np.ndarray, sample_context: dict | None) -> AIScreeningPayload:
      ...
  ```
- Set `ACTIVE_ML_PREDICTOR = predict_honey_quality` in `app/services/ai_integration.py`.
- Return `AIScreeningPayload` with `risk_category` (`"Low" | "Medium" | "High"`), `prediction_confidence` (`0.0` to `1.0`), the 5 analysis strings, `is_placeholder=False`, and your `model_version`.
