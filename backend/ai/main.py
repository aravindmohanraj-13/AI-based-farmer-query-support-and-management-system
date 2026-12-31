import os
import requests
import json
import io
import base64
from PIL import Image
import google.generativeai as genai
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv

load_dotenv()

from translator import translator
from classifier import nlp_classifier
from embeddings import search_engine
from predictor import ml_predictor
from recommendation import recommendation_engine
from brief_generator import brief_generator

# Setup Gemini API key & model
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
if GEMINI_API_KEY:
  genai.configure(api_key=GEMINI_API_KEY)

app = Flask(__name__)
cors_origins_raw = os.getenv("CORS_ORIGINS", "*").strip()
cors_origins = [o.strip() for o in cors_origins_raw.split(",") if o.strip()] if cors_origins_raw != "*" else "*"
CORS(app, resources={r"/*": {"origins": cors_origins}})

PORT = int(os.getenv("PORT", 5000))
NODE_BACKEND_URL = os.getenv("NODE_BACKEND_URL", "http://localhost:5001").rstrip("/")

# Baseline RAG documents (in case backend is not synced yet)
DEFAULT_KB = [
  {
    "crop": "Coconut",
    "problem": "Bud Rot Disease / ഓല ചീയൽ",
    "solution": "Apply 1% Bordeaux mixture on the crown, or apply Bordeaux paste on the cut portion. Cut and burn infected parts.",
    "prevention": "Ensure proper field drainage and clear basins during monsoons.",
    "category": "Crop Disease"
  },
  {
    "crop": "Banana",
    "problem": "Sigatoka Leaf Spot / ഇലപ്പുള്ളി രോഗം",
    "solution": "Spray Propiconazole (0.1%) or Carbendazim (0.1%) mixed with agricultural oil.",
    "prevention": "Ensure spacing of 2.5m between plants to avoid humidity accumulation.",
    "category": "Crop Disease"
  },
  {
    "crop": "Paddy",
    "problem": "Rice Blast / നെൽ ബ്ലാസ്റ്റ്",
    "solution": "Spray Tricyclazole 75 WP @ 2g per liter of water. Avoid excess Nitrogen application.",
    "prevention": "Use disease resistant seeds. Treat seeds with Pseudomonas fluorescens.",
    "category": "Crop Disease"
  }
]

# Initialize search engine with baseline corpus
search_engine.index_documents(DEFAULT_KB)

@app.route("/", methods=["GET"])
@app.route("/health", methods=["GET"])
def index():
  return jsonify({
    "service": "AgriSaarthi AI Python Engine",
    "status": "online",
    "models_loaded": True,
    "gemini_configured": bool(GEMINI_API_KEY)
  })

SYSTEM_INSTRUCTION = (
    "You are an agriculture-focused AI assistant for the AgriSaarthi platform. "
    "Your goal is to help farmers with their agricultural queries in a friendly, "
    "natural, and simple language. Keep explanations easy to understand for farmers, avoiding "
    "overly complex technical jargon.\n"
    "Guidelines:\n"
    "1. Understand and respond to greetings (e.g., 'hi', 'hello', 'hey', 'good morning') naturally and welcomingly.\n"
    "2. If the user asks a question about agriculture, crop cultivation, farming, soil, or plant diseases, "
    "provide a helpful response with plant details, symptoms, possible causes, "
    "prevention methods, and treatment suggestions where applicable.\n"
    "3. If visual diagnosis would be useful (e.g. they describe a leaf spot, pest, or damage but haven't uploaded an image), "
    "politely ask the user to upload a clear image of the affected plant/leaf so you can analyze it visually.\n"
    "4. Handle general normal conversational questions/greetings gracefully, but steer them back to agriculture if they go too far off-topic.\n"
    "5. If they ask about something completely non-agricultural (e.g. writing code or unrelated topics), "
    "answer politely but remind them you are an agricultural assistant."
)

PLANT_DISEASE_PROMPT = (
    "You are an expert plant pathologist and agricultural advisor.\n"
    "Analyze the provided image of a plant or leaf. "
    "If the image is blurry, too dark, not a plant, showing multiple unrelated objects, or otherwise impossible to identify reliably, "
    "set 'imageQuality' to 'Poor' or 'Invalid', set 'status' to 'Cannot identify', set 'plantName' to 'Unknown', set 'diseaseName' to 'Unknown', "
    "and set 'additionalAdvice' to a polite message asking the user to upload a clear close-up image showing the affected plant parts.\n\n"
    "If the image is healthy, identify the plant, set 'diseaseName' to 'Healthy', set 'status' to 'Healthy plant detected', "
    "and provide relevant maintenance recommendations.\n\n"
    "If a disease is detected, provide the plant name, disease name, confidence (High, Medium, Low), "
    "symptoms, possible causes, recommended treatment, prevention steps, and additional advice.\n\n"
    "You MUST return the output ONLY as a valid JSON object matching this schema. Do not write any markdown code blocks or additional text:\n"
    "{\n"
    "  \"plantName\": \"string\",\n"
    "  \"diseaseName\": \"string\",\n"
    "  \"status\": \"string\",\n"
    "  \"confidence\": \"string\",\n"
    "  \"symptoms\": [\"list of symptoms\"],\n"
    "  \"possibleCauses\": [\"list of possible causes\"],\n"
    "  \"treatment\": [\"list of treatment recommendations\"],\n"
    "  \"prevention\": [\"list of prevention methods\"],\n"
    "  \"imageQuality\": \"string ('Good', 'Poor', 'Invalid')\",\n"
    "  \"additionalAdvice\": \"string\"\n"
    "}"
)

@app.route("/api/process", methods=["POST"])
def process_query():
  try:
    data = request.get_json() or {}
    query_text = data.get("query", "")
    client_lang = data.get("language", "")
    context_data = data.get("context", {})

    if not query_text:
      return jsonify({"success": False, "message": "Query text is required"}), 400

    # 1. Detect language if not provided
    supported_langs = ["en", "ml", "ta", "te", "hi", "kn", "tanglish"]
    detected_lang = client_lang if client_lang in supported_langs else translator.detect_language(query_text)
    
    # 2. Translate to English for NLP processing if not in English
    english_query = query_text
    if detected_lang != "en":
      english_query = translator.translate(query_text, detected_lang, "en")
      print(f"[TRANS] Translated {detected_lang} query to EN: \"{english_query}\"")

    # 3. NLP Classification (Domain, Intent, Complexity, Confidence)
    classification = nlp_classifier.classify(english_query)
    
    # 4. Fetch latest KB from Node Server and index it
    try:
      kb_res = requests.get(f"{NODE_BACKEND_URL}/api/knowledge", timeout=2)
      if kb_res.status_code == 200 and kb_res.json().get("success"):
        kb_articles = kb_res.json().get("data", [])
        if kb_articles:
          search_engine.index_documents(kb_articles)
          print(f"[SYNC] Synced {len(kb_articles)} articles from Node.js database.")
    except Exception as e:
      print(f"[WARN] Could not fetch latest KB from Node server: {e}. Using cached index.")

    # 5. Search RAG Corpus
    rag_results = search_engine.search(english_query, top_k=1)
    
    # 6. Generate Response
    response_text = ""
    confidence = classification.get("confidence", 80)
    
    # Check if Gemini API is available for generation
    gemini_success = False
    if GEMINI_API_KEY:
      try:
        # Build context prompt
        context_str = ""
        if context_data:
          context_str = (
            f"Farmer Profile Context:\n"
            f"- Primary Crop: {context_data.get('primaryCrop', 'Not specified')}\n"
            f"- Farm Size: {context_data.get('farmSize', '0')} acres\n"
            f"- Soil Type: {context_data.get('soilType', 'Loamy')}\n"
            f"- Irrigation Type: {context_data.get('irrigationType', 'Well')}\n"
            f"- Location: {context_data.get('district', 'Kottayam')}, {context_data.get('state', 'Kerala')}\n\n"
          )
        
        rag_context = ""
        if rag_results:
          match = rag_results[0]["document"]
          score = rag_results[0]["score"]
          if score > 0.3:
            rag_context = (
              f"Knowledge Base Reference:\n"
              f"- Crop: {match.get('crop')}\n"
              f"- Problem: {match.get('problem')}\n"
              f"- Solution: {match.get('solution')}\n"
              f"- Prevention: {match.get('prevention', 'Clean farming practices.')}\n\n"
            )
            # Increase confidence if there is a good local RAG match
            confidence = max(confidence, int(score * 100))

        model = genai.GenerativeModel(GEMINI_MODEL)
        full_prompt = (
          f"{SYSTEM_INSTRUCTION}\n\n"
          f"{context_str}"
          f"{rag_context}"
          f"User Query: {english_query}\n\n"
          f"Provide your answer in simple language:"
        )
        response = model.generate_content(full_prompt)
        if response.text:
          response_text = response.text.strip()
          gemini_success = True
      except Exception as e:
        print(f"[WARN] Gemini chat generation failed: {e}. Falling back to baseline RAG/dictionary response.")

    # Fallback to local RAG response if Gemini fails or is not configured
    if not gemini_success:
      if rag_results:
        match = rag_results[0]["document"]
        score = rag_results[0]["score"]
        print(f"[RAG] Match found with score {score:.2f} for crop {match.get('crop')}")
        
        # Use matched document content
        response_text = (
          f"**Problem:** {match.get('crop')} - {match.get('problem')}\n\n"
          f"**Reason:** Fungal/bacterial pathogen attack under favorable weather conditions.\n\n"
          f"**Solution:** {match.get('solution')}\n\n"
          f"**Prevention:** {match.get('prevention', 'Maintain clean crop surroundings.')}\n\n"
          f"**Government Schemes:** Contact local Krishi Bhavan for subsidies on bio-control agents."
        )
      else:
        # General response if no direct match
        domain = classification.get("domain", "General")
        response_text = (
          f"Regarding your query on **{domain}**: Please ensure balanced soil health and regular water monitoring.\n"
          f"If symptoms persist, we highly recommend consulting an extension officer."
        )

    # 7. Translate Response back to client language if not English
    final_response = response_text
    if detected_lang != "en":
      final_response = translator.translate(response_text, "en", detected_lang)
      print(f"[TRANS] Translated advisory response to {detected_lang}.")

    return jsonify({
      "success": True,
      "language": detected_lang,
      "domain": classification.get("domain"),
      "intent": classification.get("intent"),
      "complexity": classification.get("complexity"),
      "confidence": confidence,
      "response": final_response
    })

  except Exception as e:
    print(f"[ERROR] Error in process_query: {e}")
    return jsonify({"success": False, "message": str(e)}), 500


@app.route("/api/image-quality", methods=["POST"])
def check_image_quality():
  """Lightweight Pillow + NumPy pre-check (no heavy ML weights; Render Free 512MB safe)."""
  try:
    import numpy as np
    data = request.get_json() or {}
    image_base64 = data.get("image", "")
    if not image_base64 or not isinstance(image_base64, str):
      return jsonify({"success": False, "quality": "Invalid", "warnings": ["No image data provided."]}), 400

    if "," in image_base64:
      image_base64 = image_base64.split(",", 1)[1]

    if len(image_base64) > 6 * 1024 * 1024:
      return jsonify({"success": False, "quality": "Invalid", "warnings": ["Image exceeds maximum allowed size."]}), 413

    raw_bytes = base64.b64decode(image_base64, validate=True)
    if len(raw_bytes) < 100:
      return jsonify({"success": False, "quality": "Invalid", "warnings": ["Uploaded image is empty or corrupted."]}), 400
    img = Image.open(io.BytesIO(raw_bytes))
    if (img.format or "").upper() not in ("JPEG", "PNG", "WEBP"):
      return jsonify({"success": False, "quality": "Invalid", "warnings": ["Unsupported image format. Please use JPEG, PNG, or WebP."]}), 400
    img = img.convert("RGB")
    width, height = img.size

    # Downsample for fast edge/brightness inspection on Render Free CPU
    thumb = img.copy()
    thumb.thumbnail((320, 320))
    gray = np.asarray(thumb.convert("L"), dtype=np.float32)

    brightness = float(gray.mean())
    gx = np.diff(gray, axis=1)
    gy = np.diff(gray, axis=0)
    sharpness = float((gx.var() + gy.var()) / 2.0)

    warnings = []
    quality = "Good"
    if width < 240 or height < 240:
      warnings.append("Image resolution is very low; please capture a closer photograph.")
      quality = "Poor"
    if brightness < 45:
      warnings.append("Image appears too dark; try photographing in natural daylight.")
      quality = "Dark" if quality == "Good" else quality
    elif brightness > 230:
      warnings.append("Image appears overexposed/too bright; reduce glare or shade.")
      quality = "Poor" if quality == "Good" else quality
    if sharpness < 60:
      warnings.append("Image may be blurry; hold steady and tap to focus on the flower or leaf.")
      quality = "Blurry" if quality == "Good" else quality

    return jsonify({
      "success": True,
      "ok": len(warnings) == 0,
      "quality": quality,
      "width": int(width),
      "height": int(height),
      "brightness": round(brightness, 1),
      "sharpness": round(sharpness, 1),
      "warnings": warnings
    })
  except Exception:
    return jsonify({"success": False, "quality": "Invalid", "warnings": ["Unable to read the uploaded image. Please upload a valid JPEG, PNG, or WebP photo."]}), 400

@app.route("/api/analyze-plant", methods=["POST"])
def analyze_plant():
  try:
    if not GEMINI_API_KEY:
      return jsonify({
        "success": False,
        "message": "Gemini API key is not configured on the server."
      }), 500

    data = request.get_json() or {}
    image_base64 = data.get("image", "")

    if not image_base64:
      return jsonify({"success": False, "message": "No image data provided"}), 400

    # Clean up base64 prefix if present
    if "," in image_base64:
      image_base64 = image_base64.split(",")[1]

    image_bytes = base64.b64decode(image_base64)
    pil_image = Image.open(io.BytesIO(image_bytes))

    model = genai.GenerativeModel(GEMINI_MODEL)
    
    print("[AI] Sending plant image to Gemini Multimodal API...")
    response = model.generate_content(
        [PLANT_DISEASE_PROMPT, pil_image],
        generation_config={"response_mime_type": "application/json"}
    )
    
    # Parse structured JSON response
    result_json = json.loads(response.text.strip())
    
    return jsonify({
      "success": True,
      "data": result_json
    })

  except Exception as e:
    print(f"[ERROR] Error in analyze_plant: {e}")
    return jsonify({"success": False, "message": str(e)}), 500

@app.route("/api/predict", methods=["POST"])
def predict():
  try:
    data = request.get_json() or {}
    crop = data.get("crop", "Coconut")
    district = data.get("district", "Kottayam")
    temp = data.get("temperature", 28)
    humidity = data.get("humidity", 80)
    rain = data.get("rainfall", 150)
    soil_ph = data.get("soil_ph", 6.5)

    prediction = ml_predictor.predict(crop, district, temp, humidity, rain, soil_ph)
    prediction["success"] = True
    
    # Combine with fertilizer suggestions
    rec = recommendation_engine.get_recommendation(crop, soil_ph)
    prediction.update({
      "soilStatus": rec["soilStatus"],
      "soilAction": rec["soilAction"],
      "fertilizerSchedule": rec["fertilizerSchedule"]
    })

    return jsonify(prediction)
  except Exception as e:
    return jsonify({"success": False, "message": str(e)}), 500

@app.route("/api/brief", methods=["POST"])
def generate_brief():
  try:
    data = request.get_json() or {}
    query_data = data.get("query", {})
    brief = brief_generator.generate(query_data)
    return jsonify({"success": True, "brief": brief})
  except Exception as e:
    return jsonify({"success": False, "message": str(e)}), 500

@app.route("/api/sync-kb", methods=["POST"])
def sync_kb():
  try:
    data = request.get_json() or {}
    articles = data.get("articles", [])
    if articles:
      search_engine.index_documents(articles)
      return jsonify({"success": True, "message": f"Successfully indexed {len(articles)} documents."})
    return jsonify({"success": False, "message": "No articles provided."}), 400
  except Exception as e:
    return jsonify({"success": False, "message": str(e)}), 500
@app.route("/api/translate", methods=["POST"])
def translate_text():
  try:
    data = request.get_json() or {}
    text = data.get("text", "")
    target_lang = data.get("target_lang", "en")
    src_lang = data.get("src_lang", "")
    
    if not text:
      return jsonify({"success": False, "message": "Text is required"}), 400
      
    if not src_lang:
      src_lang = translator.detect_language(text)
      
    translated = translator.translate(text, src_lang, target_lang)
    return jsonify({"success": True, "translated": translated})
  except Exception as e:
    return jsonify({"success": False, "message": str(e)}), 500


if __name__ == "__main__":
  print(f"[START] Starting Python AI microservice on http://localhost:{PORT}")
  app.run(host="0.0.0.0", port=PORT, debug=False)
