# 🌾 AgriSaarthi — Production-Grade Multimodal AI & Expert Agricultural Platform

AgriSaarthi is an intelligent agricultural advisory and field-based expert routing platform designed for farmers, agronomists, and agricultural specialists. It combines **Computer Vision**, **Deep-Learning Speech-to-Text (STT)**, **Multilingual Natural Language Understanding**, **Retrieval-Augmented Generation (RAG)**, and an **Intelligent Multi-Factor Expert Routing Engine**.

---

## 1. System Architecture

```text
                               +-----------------------------------------------------+
                               |                   FARMER / USER                     |
                               +-----------------------------------------------------+
                                       |                 |                  |
                                     TEXT              VOICE              IMAGE
                                       |                 |                  |
                                       |           Deep STT (Whisper)  Vision Quality & Preprocessing
                                       |                 |                  |
                                       +--------+--------+------------------+
                                                |
                                                v
                               +-----------------------------------------------------+
                               |            REACT FRONTEND (Vite / Tailwind)         |
                               +-----------------------------------------------------+
                                                |
                                                v
                               +-----------------------------------------------------+
                               |          NODE.JS / EXPRESS BACKEND SERVER           |
                               |  - JWT Authentication & RBAC (Farmer, Expert, Admin)|
                               |  - Farmer Personalization Context Injection         |
                               |  - RAG Grounding Engine (Knowledge Base DB)         |
                               |  - Safety Guardrails & Confidence Thresholding      |
                               +-----------------------------------------------------+
                                                |
                                                v
                               +-----------------------------------------------------+
                               |             CENTRAL AI SERVICE (AIService)          |
                               |                                                     |
                               |   +-------------------+    +--------------------+   |
                               |   |  OpenAIProvider   |    |   GeminiProvider   |   |
                               |   |  (GPT-4o-mini)    |    | (Gemini-1.5-Flash) |   |
                               |   +-------------------+    +--------------------+   |
                               |                         |                           |
                               |              +----------------------+               |
                               |              |  LocalModelProvider  |               |
                               |              | (Resilient Fallback) |               |
                               |              +----------------------+               |
                               +-----------------------------------------------------+
                                                |
                               +----------------+----------------+
                               |                                 |
              [Confidence >= 75% & Safe]             [Confidence < 75% / High Risk / Ambiguous]
                               |                                 |
                               v                                 v
                +------------------------------+  +---------------------------------------------+
                |     DIRECT AI ADVISORY       |  |     MULTI-FACTOR EXPERT ROUTING ENGINE      |
                | - Actionable IPM Guidance    |  | - Domain Match (40%)                        |
                | - Trusted RAG Sources        |  | - Specialization Match (25%)                |
                | - Localized TTS Audio Play   |  | - Language Match (15%)                      |
                +------------------------------+  | - Availability & Status (10%)               |
                                                  | - Experience (5%)                           |
                                                  | - Active Workload (5%)                      |
                                                  +---------------------------------------------+
                                                                 |
                                                                 v
                                                  +---------------------------------------------+
                                                  |           HUMAN EXPERT DASHBOARD            |
                                                  | - Multimodal Triage Brief                   |
                                                  | - High-Resolution Image Inspection          |
                                                  | - Real-Time Resolution & Farmer Push        |
                                                  +---------------------------------------------+
```

---

## 2. Required Software & Prerequisites

- **Node.js**: `v18.x` or `v20.x` LTS
- **Java JDK**: JDK 21 (for Spring Boot OTP Service in `backend/auth-service`)
- **Python**: `3.10+` (optional, for standalone Python ML microservices in `backend/ai/`)
- **MySQL Server**: `v8.0+` (running on `localhost:3306`)

---

## 3. Environment Variables Configuration

Copy `.env.example` to `.env` in the respective directories:

### Root & Backend (`backend/server/.env`)
```env
PORT=5001
NODE_ENV=development
JWT_SECRET=agrisaarthi-super-secret-key

# AI Provider Selection: 'openai' or 'gemini'
AI_PROVIDER=openai
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4o-mini
AI_CONFIDENCE_THRESHOLD=0.75

# Optional Gemini Provider
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-1.5-flash

# MySQL Database
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=your_mysql_password
MYSQL_DATABASE=agrisaarthi
```

---

## 4. Setting Up AI API Keys

### 4.1 OpenAI API Setup (Primary Provider)
1. Navigate to [OpenAI API Keys](https://platform.openai.com/api-keys).
2. Generate a new secret key.
3. Paste the key into `OPENAI_API_KEY` in `backend/server/.env`.
4. Ensure billing and quota are active for multimodal vision and GPT-4o-mini access.

### 4.2 Google Gemini Setup (Optional Secondary Provider)
1. Navigate to [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Generate an API key.
3. Paste the key into `GEMINI_API_KEY` in `backend/server/.env`.
4. Set `AI_PROVIDER=gemini` to switch providers dynamically.

---

## 5. How to Start the Services

### Step 1: Start MySQL Database
Ensure MySQL Server is active on port 3306 with the `agrisaarthi` database.

### Step 2: Start Node.js Backend Server
```powershell
cd "backend/server"
npm install
npm run dev
# Server starts at http://localhost:5001
```

### Step 3: Start Spring Boot Auth & OTP Service (Optional)
```powershell
cd "backend/auth-service"
$env:JAVA_HOME = "C:\Users\ADMIN\.vscode\extensions\redhat.java-1.55.0-win32-x64\jre\21.0.11-win32-x86_64"
..\..\maven\apache-maven-3.9.6\bin\mvn.cmd spring-boot:run
# Auth service runs at http://localhost:8080
```

### Step 4: Start React Frontend
```powershell
cd "frontend"
npm install
npm run dev
# Application starts at http://localhost:5173
```

---

## 6. How to Test the AI Pipeline

You can run the end-to-end automated test suites directly:

```powershell
cd "backend/server"

# 1. Real AI Pipeline Verification (Advice, Vision, RAG, Personalization, Multilingual)
node scratch/test_real_ai_pipeline.js

# 2. Multimodal AI & Multi-Domain Dynamic Expert Routing Test Suite
node scratch/test_multimodal_multi_expert.js

# 3. Deep Learning Speech Recognition (STT & TTS) Test Suite
node scratch/test_deep_learning_voice.js

# 4. Password Recovery & Secure OTP Delivery Verification
node scratch/test_password_recovery_flow.js
```

---

## 7. AI REST API Reference

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/ai/chat` | `POST` | Universal Multimodal Chat (Text, Voice, Image, History, Context). |
| `/api/ai/advice` | `POST` | Personalized agricultural advice with farmer profile context. |
| `/api/ai/analyze-image` | `POST` | Computer vision pathology diagnosis with probabilistic confidence. |
| `/api/ai/translate` | `POST` | Multilingual translation across en, ta, hi, te, ml, kn. |
| `/api/ai/classify` | `POST` | Structured query classification into 12+ categories. |
| `/api/ai/expert-brief` | `POST` | Generates concise triage brief for specialist review. |
| `/api/ai/rag` | `POST` | Grounded RAG query answering using verified knowledge base. |
| `/api/expert/request` | `POST` | Explicit escalation to human expert. |
| `/api/expert/requests` | `GET` | List assigned requests with filtering by domain/status/user. |
| `/api/expert/requests/:id/accept` | `POST` | Expert accepts assigned ticket. |
| `/api/expert/requests/:id/message` | `POST` | Expert resolves ticket and sends response to farmer. |
| `/api/admin/routing-stats` | `GET` | Multi-domain query routing metrics and analytics. |

---

## 8. Security & Safety Guidelines

1. **No Client-Side Keys**: API keys are strictly loaded by the backend from environment variables.
2. **Deterministic Live Data**: Live weather, market prices, and official government schemes are never fabricated by the AI; verified databases and live APIs supply the facts.
3. **Probabilistic Pathology**: Image diagnoses use calibrated confidence scores and honest terminology ("Possible condition", "Symptoms may indicate") rather than false 100% certainty claims.
4. **Dangerous Chemical Guardrails**: High-risk chemical questions or sudden epidemic outbreaks automatically route to qualified human specialists.
