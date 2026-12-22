# Rural Highway Risk Engine — Backend

FastAPI + Pydantic + SQLite + Shapely/PyProj backend for context-aware rural road risk advisories.

> **Safety notice:** This is an experimental decision-support prototype, not a certified ADAS. It does not detect physical vehicle blind spots; blind-curve and no-overtaking advisories are inferred from mapped road geometry and metadata.

## Prerequisites

- Python 3.11+ (tested on Python 3.15.3)

## Setup & Run (Windows PowerShell)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 0.0.0.0 --port 8000
```

## Run Tests

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

## Endpoints

- `GET /health`
- `POST /api/v1/risk/nearby`
- `GET /api/v1/segments/{segment_id}`
- `GET /api/v1/packages/demo-route`
