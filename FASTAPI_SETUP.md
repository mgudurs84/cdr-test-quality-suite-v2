# FastAPI Service Setup Guide

## Overview

The CDR Test Quality Suite uses a **two-tier architecture** for Vertex AI integration:

1. **Node.js/Express Server** (Port 5000) - Handles frontend requests
2. **Python FastAPI Service** (Port 8000) - Connects to Vertex AI Reasoning Engine

Both services must be running for full functionality.

---

## Prerequisites

### Required Software

- **Python 3.9+** installed
- **Node.js 18+** installed (already working)
- **Google Cloud Authentication** configured

### Required Python Packages

Install these packages in your Python environment:

```bash
pip install fastapi uvicorn pydantic google-cloud-aiplatform vertexai
```

---

## Running the FastAPI Service

### Step 1: Choose the FastAPI File

Use the **super_simple_main_sdk.py** file (recommended):

```bash
cd /path/to/your/project
python -m uvicorn super_simple_main_sdk:app --host 0.0.0.0 --port 8000 --reload
```

### Step 2: Verify It's Running

Open a browser and visit:
- http://localhost:8000 - Should show: `{"message": "Super Simple FastAPI Test Case Generator with FHIR Expert Chat"}`
- http://localhost:8000/health - Should show: `{"status": "healthy"}`

### Step 3: Start the Node.js App

In a **separate terminal**, run your Node.js app:

```bash
npm run dev
```

---

## Architecture Flow

### Test Case Generation
```
User → Node.js (Port 5000) → FastAPI (Port 8000) → Vertex AI → Response
```

### Chat Functionality
```
User → ChatBot UI → /api/chat → FastAPI /chat → Vertex AI Agent Session → Response
```

---

## Authentication Setup

### Google Cloud Credentials

The FastAPI service uses **Application Default Credentials** (ADC).

**Option 1: Service Account Key (Recommended for Local)**

1. Download your service account key JSON file
2. Set environment variable:
   ```bash
   # Windows
   set GOOGLE_APPLICATION_CREDENTIALS=C:\path\to\service-account-key.json
   
   # Mac/Linux
   export GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account-key.json
   ```

**Option 2: gcloud CLI**

```bash
gcloud auth application-default login
```

---

## Available Endpoints

### FastAPI Service (Port 8000)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | Service info |
| `/health` | GET | Health check |
| `/generate_test_cases` | POST | Generate FHIR test cases |
| `/chat` | POST | FHIR Expert Assistant chat |

### Example Chat Request

```json
POST http://localhost:8000/chat

{
  "message": "What is FHIR?",
  "context": {
    "testCases": [...],
    "csvContent": "...",
    "selectedIds": [...]
  },
  "user_id": "chat_user"
}
```

---

## Troubleshooting

### Issue: "ECONNREFUSED" Error

**Problem:** Node.js can't reach FastAPI service

**Solutions:**
1. Ensure FastAPI is running on port 8000
2. Check no firewall blocking localhost:8000
3. Verify both services are on localhost (not different IPs)

### Issue: "403 PERMISSION_DENIED"

**Problem:** Google Cloud authentication not configured

**Solutions:**
1. Set `GOOGLE_APPLICATION_CREDENTIALS` environment variable
2. Run `gcloud auth application-default login`
3. Verify service account has Vertex AI permissions

### Issue: Chat Returns "No Response"

**Problem:** Vertex AI agent not accessible

**Solutions:**
1. Verify project ID: `vertex-ai-demo-468112`
2. Check reasoning engine resource name in invoke_sdk.py
3. Ensure service account has `aiplatform.reasoningEngines.query` permission

### Issue: Python Packages Not Found

**Problem:** Missing dependencies

**Solution:**
```bash
pip install fastapi uvicorn pydantic google-cloud-aiplatform
pip install google-cloud-aiplatform[reasoning_engine]
```

---

## Development Workflow

### Terminal 1: FastAPI Service
```bash
python -m uvicorn super_simple_main_sdk:app --host 0.0.0.0 --port 8000 --reload
```

### Terminal 2: Node.js App
```bash
npm run dev
```

### Terminal 3: Testing (Optional)
```bash
# Test FastAPI directly
curl http://localhost:8000/health

# Test chat endpoint
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "What is FHIR?", "user_id": "test"}'
```

---

## File Structure

```
project/
├── super_simple_main_sdk.py   # FastAPI service (USE THIS)
├── invoke_sdk.py              # Vertex AI client SDK
├── server/
│   ├── vertexai-service.ts    # Calls FastAPI endpoints
│   └── routes.ts              # Express API routes
└── client/
    └── src/
        └── components/
            └── ChatBot.tsx    # Chat UI component
```

---

## Environment Variables Summary

### For FastAPI (Python)
- `GOOGLE_APPLICATION_CREDENTIALS` - Path to service account JSON
- `GOOGLE_CLOUD_PROJECT_ID` - (Optional) Project ID override
- `GOOGLE_CLOUD_LOCATION` - (Optional) Location override

### For Node.js
- No additional variables needed (calls FastAPI as a service)

---

## Quick Start Checklist

- [ ] Python 3.9+ installed
- [ ] Install Python packages: `pip install fastapi uvicorn google-cloud-aiplatform`
- [ ] Set `GOOGLE_APPLICATION_CREDENTIALS` environment variable
- [ ] Start FastAPI: `python -m uvicorn super_simple_main_sdk:app --port 8000 --reload`
- [ ] Verify: Visit http://localhost:8000/health
- [ ] Start Node.js: `npm run dev`
- [ ] Test: Generate test cases, then try the chat feature

---

## Notes

- **No API Key Needed**: Uses Google Cloud authentication instead
- **Same Auth for Both**: Test generation and chat use the same Vertex AI setup
- **Consistent Architecture**: Both features go through FastAPI → Vertex AI
- **Session-Based Chat**: Each chat creates a new Vertex AI agent session
