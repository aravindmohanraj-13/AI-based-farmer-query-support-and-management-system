import os
import json
import google.generativeai as genai
from openai import OpenAI

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
if GEMINI_API_KEY:
  genai.configure(api_key=GEMINI_API_KEY)

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
openai_client = None
if OPENAI_API_KEY:
  openai_client = OpenAI(api_key=OPENAI_API_KEY)

class BriefGenerator:
  def generate(self, query_data):
    farmer_name = query_data.get("farmer_name", "Hari Prasad")
    query_text = query_data.get("query", "")
    domain = query_data.get("domain", "Crop Disease")
    district = query_data.get("district", "Kottayam")
    
    # Identify crop
    crop = "Coconut"
    if any(k in query_text.lower() for k in ["banana", "வாഴ"]): crop = "Banana"
    elif any(k in query_text.lower() for k in ["paddy", "rice", "നെല്ല്"]): crop = "Paddy"
    elif any(k in query_text.lower() for k in ["rubber", "റബ്ബർ"]): crop = "Rubber"

    if OPENAI_API_KEY and openai_client:
      try:
        prompt = f"""
        Review the farmer's query and generate a rapid 20-second briefing card for a human agricultural expert.
        Farmer: {farmer_name}
        Crop: {crop}
        District: {district}
        Query: "{query_text}"
        Domain: {domain}

        Return ONLY a JSON object with this exact structure:
        {{
          "farmerName": "{farmer_name}",
          "crop": "{crop}",
          "district": "{district}",
          "problem": "One-line summary of the core problem (e.g. Yellowing Leaves / Bud Rot)",
          "symptoms": "Bullet list of symptoms described",
          "previousAdvice": "Mock previous actions taken or recommendations",
          "possibleDiseases": "List of 2-3 possible matches",
          "confidence": confidence_number_0_to_100,
          "suggestedQuestions": ["Question 1", "Question 2", "Question 3"],
          "priority": "High, Medium, or Low"
        }}
        """
        response = openai_client.chat.completions.create(
          model=OPENAI_MODEL,
          messages=[{"role": "user", "content": prompt}],
          response_format={"type": "json_object"}
        )
        text = response.choices[0].message.content.strip()
        return json.loads(text)
      except Exception as e:
        print(f"[WARN] OpenAI brief generation failed: {e}. Trying Gemini next.")

    if GEMINI_API_KEY:
      try:
        model = genai.GenerativeModel(GEMINI_MODEL)
        prompt = f"""
        Review the farmer's query and generate a rapid 20-second briefing card for a human agricultural expert.
        Farmer: {farmer_name}
        Crop: {crop}
        District: {district}
        Query: "{query_text}"
        Domain: {domain}

        Return ONLY a JSON object with this exact structure:
        {{
          "farmerName": "{farmer_name}",
          "crop": "{crop}",
          "district": "{district}",
          "problem": "One-line summary of the core problem (e.g. Yellowing Leaves / Bud Rot)",
          "symptoms": "Bullet list of symptoms described",
          "previousAdvice": "Mock previous actions taken or recommendations",
          "possibleDiseases": "List of 2-3 possible matches",
          "confidence": confidence_number_0_to_100,
          "suggestedQuestions": ["Question 1", "Question 2", "Question 3"],
          "priority": "High, Medium, or Low"
        }}
        """
        response = model.generate_content(prompt)
        text = response.text.strip()
        if text.startswith("```json"):
          text = text[7:]
        if text.endswith("```"):
          text = text[:-3]
        return json.loads(text.strip())
      except Exception as e:
        print(f"[WARN] Gemini brief generation failed: {e}. Falling back to template-based brief.")


    # Rules-based fallback brief
    symptoms = "Leaf color changes, possible pathogen infection."
    possible_diseases = "Bud Rot, Stem Bleeding, Leaf rot"
    if crop == "Banana":
      symptoms = "Yellow leaves, leaf dryout."
      possible_diseases = "Sigatoka Leaf Spot, Panama Wilt"
    elif crop == "Paddy":
      symptoms = "Brown spots on grain/leaf, blast symptoms."
      possible_diseases = "Rice Blast, Bacterial Leaf Blight"
    elif crop == "Rubber":
      symptoms = "Abnormal leaf fall, latex yield drop."
      possible_diseases = "Abnormal Leaf Fall, Pink Disease"

    suggested_qs = [
      "When did you first notice these symptoms?",
      "Are you applying chemical or bio-fertilizers?",
      "Is there stagnant water around the root zones?"
    ]

    priority = "High" if "spread" in query_text.lower() or "acre" in query_text.lower() else "Medium"

    return {
      "farmerName": farmer_name,
      "crop": crop,
      "district": district,
      "problem": f"{crop} health issue - {domain}",
      "symptoms": symptoms,
      "previousAdvice": "Apply basic NPK; ensure proper drainage.",
      "possibleDiseases": possible_diseases,
      "confidence": 65,
      "suggestedQuestions": suggested_qs,
      "priority": priority
    }

brief_generator = BriefGenerator()
