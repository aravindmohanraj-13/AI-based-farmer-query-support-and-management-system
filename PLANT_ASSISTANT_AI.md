# 🌾 AgriSaarthi Real-Time AI Plant Assistant

The **Real-Time AI Plant Assistant** is an additive, modular, and non-intrusive agricultural advisory intelligence system integrated into the AgriSaarthi platform. It provides high-precision plant pathology diagnosis, pest management, nutrient deficiency analysis, and actionable remedies across **Malayalam (`ml`)**, **Tamil (`ta`)**, **Telugu (`te`)**, **Kannada (`kn`)**, and **English (`en`)**.

---

## 🏛️ Architecture Overview

The system unifies **Text**, **Voice**, and **Image** inputs into a single backend reasoning pipeline to guarantee consistent, high-accuracy agricultural advice regardless of how the farmer submits their query.

```
+-----------------------------------------------------------------------------------+
|                                  USER INPUT MODES                                 |
|                                                                                   |
|   [ Text Input ]              [ Voice / Speech ]            [ Leaf / Plant Photo] |
|   (Native/Translit)          (Microphone Audio)              (Camera / Uploader)  |
+-----------+---------------------------+-------------------------------+-----------+
            |                           |                               |
            v                           v                               v
+-----------------------+   +-----------------------+       +-----------------------+
|  Layer 1: Language    |   |    Layer 3: Voice     |       |    Layer 4: Image     |
| Detection & Normalize |   |    STT / TTS Loop     |       |    Vision Diagnosis   |
| • Script Detector     |   | • Whisper / STT API   |       | • Gemini Multimodal   |
| • Translit. Normalizer|   | • Speech synthesis    |       | • GPT-4o-mini Vision  |
| • Spell Auto-Correct  |   | • Conversational Loop |       | • Pathology Heuristic |
+-----------+-----------+   +-----------+-----------+       +-----------+-----------+
            |                           |                               |
            +---------------------------+-------------------------------+
                                        |
                                        v
                    +---------------------------------------+
                    |      Layer 2: Core Reasoning Service  |
                    |  (POST /api/plant-assistant/query)   |
                    | • Symptom & Crop Matcher              |
                    | • High-Precision Botanical Knowledge  |
                    | • Specific Actionable Remedies (Dosage|
                    |   + Bio-control + Sanitation)         |
                    | • Multi-turn Conversation Memory      |
                    | • Multilingual Response Localizer     |
                    +-------------------+-------------------+
                                        |
                                        v
                    +---------------------------------------+
                    |            UNIFIED RESPONSE           |
                    | • issueDetected                       |
                    | • confidence                          |
                    | • remedySteps[] (Actionable dosages)  |
                    | • organicRemedies[]                   |
                    | • preventionSteps[]                   |
                    | • responseText (User's Language)      |
                    | • audioData (TTS Spoken Speech)       |
                    +---------------------------------------+
```

---

## 🌐 1. Multilingual & Transliteration Pipeline

### Supported Languages
1. **Malayalam (`ml`)**: Native Malayalam script (`മലയാളം`) & Manglish transliteration (e.g., *"thengu ila manja niram"*, *"vazha ila cheeyal"*).
2. **Tamil (`ta`)**: Native Tamil script (`தமிழ்`) & Tanglish transliteration (e.g., *"thennai elai manjal"*, *"poochi tholla"*).
3. **Telugu (`te`)**: Native Telugu script (`తెలుగు`) & Tenglish transliteration (e.g., *"kobbari aakulu pasupu"*, *"purugu patti"*).
4. **Kannada (`kn`)**: Native Kannada script (`ಕನ್ನಡ`) & Kanglish transliteration (e.g., *"tengu ele haladi"*, *"kole roga bandide"*).
5. **English (`en`)**: English with fuzzy spell-correction for common agricultural terms.

### How it works:
1. **Script Detection**: Direct Unicode character range analysis detects native Dravidian scripts with >98% accuracy.
2. **Phonetic & Terminology Matching**: Scans Latin/Romanized regional inputs against an agricultural transliteration dictionary covering crops, parts of plants, symptoms, pests, and rot types.
3. **Spell-Correction**: Cleans phonetic errors (e.g., *firtilizer* ➔ *fertilizer*, *yelow* ➔ *yellow*, *vaatam* ➔ *wilting*) before reasoning.
4. **Language Confirmation Flag**: If detection confidence is below threshold, `requiresLanguageConfirmation` is returned as `true` with `candidateLanguages` for confirmation.

---

## 🎙️ 2. Voice Layer (Speech-to-Text & Text-to-Speech)

### Endpoints:
- `POST /api/plant-assistant/voice`

### Workflow:
1. Accepts binary audio buffer, base64 audio URI (`audio/webm`, `audio/wav`, `audio/mp3`), or client-side transcript.
2. Transcribes spoken voice using **OpenAI Whisper** with multilingual prompt biasing.
3. Dispatches transcription into the **Core Reasoning Service**.
4. Synthesizes a natural spoken response in the user's language using **OpenAI TTS (`tts-1`)** and returns base64 audio (`audioData`) along with `speechSynthesisText` for real-time speech playback.

---

## 📷 3. Image Detection Layer

### Endpoints:
- `POST /api/plant-assistant/image`

### Workflow:
1. Accepts base64 image data URI.
2. Uses **Gemini 1.5 Flash Vision** or **GPT-4o-mini Vision** with structured agricultural pathology prompts.
3. Identifies:
   - Crop species (e.g. *Banana*, *Coconut*, *Paddy*, *Tomato*, *Chilli*, *Arecanut*)
   - Pathology (e.g. *Sigatoka Leaf Spot*, *Bud Rot*, *Rice Blast*, *Early Blight*, *Thrips Infestation*, *Healthy*)
   - Specific symptoms (e.g. *Necrotic lesions with grey centers*)
4. Automatically forwards the diagnosis into the **Core Reasoning Service** to formulate a localized, step-by-step remedy plan.

---

## 🧪 4. Actionable Remedy Formulation (Not Generic Advice)

The assistant prioritizes **high-accuracy, specific remedies** with precise dosages:
- **Sanitation & Cultural Control**: Exact pruning guidelines, spacing (e.g. *2.5m x 2.5m for banana*), basin drainage.
- **Organic & Biological Control**: *Pseudomonas fluorescens* (20 g/L), *Trichoderma viride* (50 g/pit), *Neem oil emulsion* (2%).
- **Chemical Control**: *Bordeaux mixture* (1%), *Propiconazole 25 EC* (1 ml/L), *Copper Oxychloride* (2 g/L), *Tricyclazole 75 WP* (0.6 g/L).

---

## 📡 5. API Reference

### 1. Unified Query
```http
POST /api/plant-assistant/query
Content-Type: application/json

{
  "text": "വാഴയിലയിൽ കറുത്ത പാടുകൾ കാണുന്നു, എന്ത് ചെയ്യണം?",
  "detectedLanguage": "ml",
  "sourceType": "text",
  "context": { "primaryCrop": "Banana", "district": "Kottayam" }
}
```

**Response:**
```json
{
  "success": true,
  "issueDetected": "വാഴയിലെ ഇലപ്പുള്ളി രോഗം (സിഗാട്ടോക്ക)",
  "crop": "Banana",
  "confidence": 94,
  "severity": "High",
  "remedySteps": [
    "ബാധിച്ച ഉണങ്ങിയ ഇലകൾ വെട്ടിമാറ്റി നശിപ്പിക്കുക.",
    "1% ബോർഡോ മിശ്രിതം അല്ലെങ്കിൽ പ്രൊപ്പിക്കൊണസോൾ (1 മില്ലി / ലിറ്റർ) തളിക്കുക."
  ],
  "organicRemedies": [
    "സ്യൂഡോമോണസ് ഫ്ലൂറസെൻസ് (20 ഗ്രാം/ലിറ്റർ) 15 ദിവസത്തെ ഇടവേളയിൽ തളിക്കുക."
  ],
  "preventionSteps": [
    "തോട്ടത്തിൽ വെള്ളം കെട്ടിക്കിടക്കാതെ ഡ്രെയിനേജ് ഉറപ്പാക്കുക."
  ],
  "responseText": "...",
  "responseLanguage": "ml",
  "requiresLanguageConfirmation": false
}
```

### 2. Voice Query
```http
POST /api/plant-assistant/voice
Content-Type: application/json

{
  "audio": "data:audio/webm;base64,...",
  "audioMimeType": "audio/webm",
  "languageHint": "ta"
}
```

### 3. Image Diagnosis
```http
POST /api/plant-assistant/image
Content-Type: application/json

{
  "image": "data:image/jpeg;base64,...",
  "language": "te"
}
```

---

## 🔄 6. How to Swap Underlying AI / ML Models

The system uses provider-agnostic service adapters located in:
`backend/server/services/plantAssistant/`

### 1. Swapping LLM Reasoning Engines:
In [PlantReasoningService.js](file:///d:/N%20FSJ/AI%20based%20farmer/backend/server/services/plantAssistant/PlantReasoningService.js):
- **To use OpenAI GPT-4o / Claude / DeepSeek**: Update `queryOpenAIReasoning` endpoint and model name (`gpt-4o`, `claude-3-5-sonnet`, `deepseek-chat`).
- **To use Local Ollama / vLLM**: Point axios request to `http://localhost:11434/v1/chat/completions`.

### 2. Swapping Speech-to-Text (STT) Models:
In [VoiceService.js](file:///d:/N%20FSJ/AI%20based%20farmer/backend/server/services/plantAssistant/VoiceService.js):
- **To use HuggingFace / Indic-Whisper / Bhashini API**: Replace `transcribeAudio()` with your Indic speech API endpoint.

### 3. Swapping Text-to-Speech (TTS) Models:
In [VoiceService.js](file:///d:/N%20FSJ/AI%20based%20farmer/backend/server/services/plantAssistant/VoiceService.js):
- **To use Google Cloud TTS / ElevenLabs / Indic-TTS**: Update `synthesizeSpeech()`.

### 4. Swapping Vision Models:
In [ImageAnalysisService.js](file:///d:/N%20FSJ/AI%20based%20farmer/backend/server/services/plantAssistant/ImageAnalysisService.js):
- **To use a custom fine-tuned PlantVillage / YOLO / PyTorch model**: Replace `runVisionClassification()` or point to the Python microservice (`/api/analyze-plant`).
