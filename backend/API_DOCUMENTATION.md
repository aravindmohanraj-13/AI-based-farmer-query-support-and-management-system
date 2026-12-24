# 🌾 AgriSaarthi AI — Backend REST API Documentation
> **Interactive Swagger UI**: [http://localhost:5001/api-docs](http://localhost:5001/api-docs)  
> **OpenAPI 3.0 JSON Spec**: [http://localhost:5001/api-docs.json](http://localhost:5001/api-docs.json)  
> **Support Email**: [agrisaarthi2@gmail.com](mailto:agrisaarthi2@gmail.com)  
> **Version**: 1.0.0 (OpenAPI 3.0.0)

---

## 📋 Table of Contents
1. [Overview & Architecture](#1-overview--architecture)
2. [Interactive Swagger UI Access](#2-interactive-swagger-ui-access)
3. [Authentication & Authorization](#3-authentication--authorization)
4. [API Endpoints Reference](#4-api-endpoints-reference)
   - [Authentication & OTP](#authentication--otp)
   - [Feedbacks & Suggestions](#feedbacks--suggestions)
   - [AI Advisory & Multimodal](#ai-advisory--multimodal)
   - [Plant Assistant AI](#plant-assistant-ai)
   - [Farmer Queries & Escalation](#farmer-queries--escalation)
   - [Expert & Live Chat](#expert--live-chat)
   - [Admin Management](#admin-management)
   - [Marketplace & Crops](#marketplace--crops)
   - [Government Welfare Schemes](#government-welfare-schemes)
   - [Farmer Reminders](#farmer-reminders)
   - [Community Forum](#community-forum)
   - [Farm Records](#farm-records)
   - [User Profiles](#user-profiles)
   - [Analytics & Knowledge Base](#analytics--knowledge-base)
5. [Standard Error Responses](#5-standard-error-responses)
6. [Testing APIs with Swagger UI](#6-testing-apis-with-swagger-ui)

---

## 1. Overview & Architecture

AgriSaarthi AI provides an end-to-end agricultural intelligence ecosystem for **Farmers**, **Agronomist Experts**, and **Platform Administrators**:
- **Backend Runtime**: Node.js (ES Modules) + Express.js
- **Database**: MySQL / MariaDB via `mysql2` connection pooling
- **AI Integrations**: Gemini Vision, LLM Advisory, Speech-to-Text (STT), Text-to-Speech (TTS), Multilingual Translation
- **Documentation Engine**: Swagger UI (`swagger-ui-express`) + OpenAPI 3.0 specification

---

## 2. Interactive Swagger UI Access

The backend serves a fully interactive Swagger web UI directly from the running server:

| Resource | URL | Description |
| :--- | :--- | :--- |
| **Interactive Web UI** | `http://localhost:5001/api-docs` | Full interactive Swagger UI to explore and execute requests |
| **Alternative Redirect** | `http://localhost:5001/swagger` | Shortcut URL that redirects immediately to `/api-docs` |
| **OpenAPI 3.0 JSON** | `http://localhost:5001/api-docs.json` | Raw OpenAPI JSON specification for Postman/Insomnia import |

---

## 3. Authentication & Authorization

Protected endpoints require a JSON Web Token (JWT) sent in the HTTP `Authorization` header:

```http
Authorization: Bearer <your_jwt_token_here>
```

### Role-Based Access Control (RBAC):
- **Farmer**: Submit queries, chat with experts, submit feedback, manage crops, apply for schemes, create reminders.
- **Expert**: View assigned queries, diagnose crop issues, chat with farmers, submit feedback.
- **Admin**: View all user feedbacks & resolve them, manage expert profiles, view routing analytics, manage platform data.

---

## 4. API Endpoints Reference

### Authentication & OTP
Prefix: `/api/auth`

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new user account (`Farmer`, `Expert`, or `Admin`). |
| `POST` | `/api/auth/login` | Public | Authenticate with credentials and receive a JWT session token. |
| `GET` | `/api/auth/me` | Authenticated | Retrieve active authenticated user profile details. |
| `PUT` | `/api/auth/update-password` | Authenticated | Change user account password securely. |
| `POST` | `/api/auth/send-otp` | Public | Generate and send a 6-digit verification OTP via SMS or Email. |
| `POST` | `/api/auth/verify-otp` | Public | Verify an OTP code during signup or password reset. |

#### Example: Register User (`POST /api/auth/register`)
```json
{
  "name": "Ramesh Kumar",
  "email": "ramesh.farmer@example.com",
  "phone": "9876543210",
  "password": "StrongPassword123!",
  "role": "Farmer",
  "state": "Maharashtra",
  "district": "Pune",
  "preferredLanguage": "en"
}
```

---

### Feedbacks & Suggestions
Prefix: `/api/feedbacks`

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/feedbacks` | Farmer, Expert | Submit a feedback or suggestion with satisfaction rating. |
| `GET` | `/api/feedbacks` | Admin Only | Retrieve all user feedbacks sorted by submission date. |
| `PUT` | `/api/feedbacks/:id/resolve` | Admin Only | Mark feedback as resolved, reviewed, or rejected. |

#### Example: Submit Feedback (`POST /api/feedbacks`)
```json
{
  "category": "Expert Consultation",
  "subject": "Quick response from agronomist",
  "rating": 5,
  "message": "The advice provided by the expert helped cure early blight on my tomato crop in 3 days."
}
```

#### Example: Resolve Feedback (`PUT /api/feedbacks/12/resolve`)
```json
{
  "status": "Resolved",
  "adminNotes": "Followed up with the user and addressed suggestions."
}
```

---

### AI Advisory & Multimodal
Prefix: `/api/ai`

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/ai/advisory` | Authenticated | Multimodal AI crop advisory (Text, Voice STT, Leaf image analysis, Multi-language translation). |
| `GET` | `/api/ai/health` | Public | Check health and connectivity of underlying LLM services. |

#### Example: Multimodal Advisory (`POST /api/ai/advisory`)
```json
{
  "query": "My wheat leaves are turning yellow with brown spots.",
  "crop": "Wheat",
  "language": "hi",
  "imageBase64": "data:image/jpeg;base64,..."
}
```

---

### Plant Assistant AI
Prefix: `/api/plant-assistant`

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/plant-assistant/query` | Authenticated | Specialized real-time plant pathology diagnosis and treatment recommendations. |
| `GET` | `/api/plant-assistant/health` | Public | Verify plant pathology assistant model readiness. |

---

### Farmer Queries & Escalation
Prefix: `/api/queries`

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/queries/my` | Farmer | Retrieve all queries created by the logged-in farmer. |
| `GET` | `/api/queries/expert` | Expert, Admin | Retrieve queries assigned to the logged-in expert. |
| `PUT` | `/api/queries/resolve/:id` | Expert | Submit agronomist resolution, diagnostic report, and advice. |

---

### Expert & Live Chat
Prefix: `/api/expert`

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/expert/chat/send` | Authenticated | Send a real-time message between a farmer and an assigned expert. |
| `GET` | `/api/expert/chat/history/:farmerId` | Authenticated | Fetch full chat conversation history for a query. |

---

### Admin Management
Prefix: `/api/admin`

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/experts` | Admin Only | List all registered agricultural experts with status. |
| `POST` | `/api/admin/experts` | Admin Only | Provision and onboard a new agricultural expert. |
| `GET` | `/api/admin/farmers` | Admin Only | List all registered farmers across districts. |
| `GET` | `/api/admin/routing-stats` | Admin Only | Metrics on automated query routing and expert workloads. |

---

### Marketplace & Crops
Prefix: `/api/crops`

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/crops` | Public / Auth | Browse listed crops for sale with prices and locations. |
| `POST` | `/api/crops` | Farmer | List harvested produce for sale in the farmer marketplace. |

---

### Government Welfare Schemes
Prefix: `/api/schemes`

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/schemes` | Public / Auth | List available central and state government agricultural subsidies. |
| `POST` | `/api/schemes/apply` | Farmer | Submit a scheme application with land and crop details. |
| `GET` | `/api/schemes/applications/my` | Farmer | Check status of submitted government scheme applications. |

---

### Farmer Reminders
Prefix: `/api/reminders`

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/reminders` | Farmer | Fetch scheduled reminders (fertilizer application, irrigation, harvesting). |
| `POST` | `/api/reminders` | Farmer | Create a new calendar task or reminder notification. |

---

### Community Forum
Prefix: `/api/forum`

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/forum` | Public / Auth | List peer discussion threads and farmer queries. |
| `POST` | `/api/forum` | Authenticated | Start a new discussion topic or ask a community question. |

---

### Farm Records
Prefix: `/api/farm-records`

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/farm-records` | Farmer | Retrieve log of sowing dates, expenses, fertilizers, and yields. |
| `POST` | `/api/farm-records` | Farmer | Record a new crop cycle, expense, or yield entry. |

---

### User Profiles
Prefix: `/api/profile`

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/profile` | Authenticated | Retrieve profile details of currently logged-in user. |
| `PUT` | `/api/profile` | Authenticated | Update user information, language preference, and farm metadata. |

---

### Analytics & Knowledge Base
Prefix: `/api/analytics` & `/api/knowledge`

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/analytics` | Admin Only | Platform usage metrics, active users, and system performance. |
| `GET` | `/api/knowledge` | Authenticated | Search agronomy knowledge articles used by RAG retrieval engine. |

---

## 5. Standard Error Responses

The API uses standard HTTP response status codes:

| HTTP Code | Meaning | Example Response |
| :--- | :--- | :--- |
| `200 OK` | Request succeeded | `{ "success": true, "data": ... }` |
| `201 Created` | Resource created | `{ "success": true, "message": "Resource created" }` |
| `400 Bad Request` | Invalid payload or missing fields | `{ "success": false, "message": "Email is required" }` |
| `401 Unauthorized` | Missing or invalid JWT token | `{ "success": false, "message": "Authentication required" }` |
| `403 Forbidden` | Access denied for user role | `{ "success": false, "message": "Admin privileges required" }` |
| `404 Not Found` | Resource doesn't exist | `{ "success": false, "message": "Record not found" }` |
| `500 Server Error` | Unexpected backend exception | `{ "success": false, "message": "Internal server error" }` |

---

## 6. Testing APIs with Swagger UI

1. Open your browser and navigate to:
   ```
   http://localhost:5001/api-docs
   ```
2. **Authorize with JWT**:
   - Call `POST /api/auth/login` using the Swagger UI interactive runner.
   - Copy the `token` returned in the response body.
   - Click the green **Authorize 🔓** button at the top-right of the Swagger UI page.
   - Paste the token into the value box and click **Authorize**.
3. **Execute Requests**:
   - Expand any endpoint accordion (e.g., `POST /api/feedbacks`).
   - Click **Try it out**.
   - Fill in request parameters or body JSON.
   - Click **Execute** to see the live status code, response headers, and response payload.
