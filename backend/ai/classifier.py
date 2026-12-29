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

class NLPClassifier:
  def classify(self, query_text):
    if OPENAI_API_KEY and openai_client:
      try:
        prompt = f"""
        Analyze the following agricultural query: "{query_text}"
        Classify it into:
        1. Domain: Choose from [Crop Disease, Pest Control, Weather, Market Price, Soil, Irrigation, Fertilizer, Harvesting, Livestock, Organic Farming, Equipment]
        2. Intent: A short label describing what the user wants (e.g., Disease Diagnosis, Fertilizer Recommendation, Price Inquiry)
        3. Complexity: Choose from [Simple, Medium, Complex] based on:
           - Simple: Standard definition/fact requests (e.g., "What is nitrogen?")
           - Medium: Conditional/symptomatic issues (e.g., "Coconut leaf turning yellow, what fertilizer?")
           - Complex: Widespread, severe, or unknown disease outbreaks (e.g., "Leaf rot spreading across 3 acres rapidly")

        Return ONLY a JSON object with this structure:
        {{
          "domain": "domain_name",
          "intent": "intent_label",
          "complexity": "complexity_level",
          "confidence": integer_score_0_to_100
        }}
        """
        response = openai_client.chat.completions.create(
          model=OPENAI_MODEL,
          messages=[{"role": "user", "content": prompt}],
          response_format={"type": "json_object"}
        )
        ans = response.choices[0].message.content
        if ans:
          return json.loads(ans.strip())
      except Exception as e:
        print(f"⚠️ OpenAI classification failed: {e}. Trying Gemini next.")

    if GEMINI_API_KEY:
      try:
        model = genai.GenerativeModel(GEMINI_MODEL)
        prompt = f"""
        Analyze the following agricultural query: "{query_text}"
        Classify it into:
        1. Domain: Choose from [Crop Disease, Pest Control, Weather, Market Price, Soil, Irrigation, Fertilizer, Harvesting, Livestock, Organic Farming, Equipment]
        2. Intent: A short label describing what the user wants (e.g., Disease Diagnosis, Fertilizer Recommendation, Price Inquiry)
        3. Complexity: Choose from [Simple, Medium, Complex] based on:
           - Simple: Standard definition/fact requests (e.g., "What is nitrogen?")
           - Medium: Conditional/symptomatic issues (e.g., "Coconut leaf turning yellow, what fertilizer?")
           - Complex: Widespread, severe, or unknown disease outbreaks (e.g., "Leaf rot spreading across 3 acres rapidly")

        Return ONLY a JSON object with this structure:
        {{
          "domain": "domain_name",
          "intent": "intent_label",
          "complexity": "complexity_level",
          "confidence": integer_score_0_to_100
        }}
        """
        response = model.generate_content(prompt)
        text = response.text.strip()
        # Clean potential markdown wrappers
        if text.startswith("```json"):
          text = text[7:]
        if text.endswith("```"):
          text = text[:-3]
        return json.loads(text.strip())
      except Exception as e:
        print(f"⚠️ Gemini classification failed: {e}. Falling back to rule-based NLP.")

    # Rule-based NLP classifier fallback
    text_lower = query_text.lower()
    
    # Domain & Intent Matching
    domain = "Soil"
    intent = "General Inquiry"
    
    if any(k in text_lower for k in ["yellow", "disease", "rot", "spot", "wilt", "മഞ്ഞ", "ചീയൽ", "രോഗം"]):
      domain = "Crop Disease"
      intent = "Disease Diagnosis"
    elif any(k in text_lower for k in ["pest", "insect", "bug", "worm", "caterpillar", "കീടം", "പുഴു"]):
      domain = "Pest Control"
      intent = "Pest Infestation"
    elif any(k in text_lower for k in ["fertilizer", "manure", "npk", "urea", "വളം", "യൂറിയ"]):
      domain = "Fertilizer"
      intent = "Nutrient Management"
    elif any(k in text_lower for k in ["price", "market", "cost", "rupees", "വില", "വിപണി"]):
      domain = "Market Price"
      intent = "Price Inquiry"
    elif any(k in text_lower for k in ["water", "irrigation", "pump", "rain", "മഴ", "വെള്ളം", "നന"]):
      domain = "Irrigation"
      intent = "Water Management"

    # Complexity Matching
    complexity = "Simple"
    if any(k in text_lower for k in ["spread", "acres", "severe", "widespread", "unknown", "ഹെക്ടർ", "പടരുന്നു", "ഭീകരം"]):
      complexity = "Complex"
    elif any(k in text_lower for k in ["why", "how", "what is the best", "despite", "എങ്ങനെ", "എന്തുകൊണ്ട്"]):
      complexity = "Medium"

    # Confidence rating
    confidence = 85
    if complexity == "Complex":
      confidence = 60 # Forces expert assignment (threshold < 75)
    elif complexity == "Medium":
      confidence = 78

    return {
      "domain": domain,
      "intent": intent,
      "complexity": complexity,
      "confidence": confidence
    }

nlp_classifier = NLPClassifier()
