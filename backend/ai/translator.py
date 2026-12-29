import os
import google.generativeai as genai
from openai import OpenAI

# Setup Gemini API key if available
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
if GEMINI_API_KEY:
  genai.configure(api_key=GEMINI_API_KEY)

# Setup OpenAI API key if available
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
openai_client = None
if OPENAI_API_KEY:
  openai_client = OpenAI(api_key=OPENAI_API_KEY)

# Multilingual agricultural dictionary for fallback (ml, ta, te, kn)
AGRI_DICTIONARY = {
  "ml": {
    "മഞ്ഞ": "yellow", "മഞ്ഞപ്പ്": "yellowing", "ഇല": "leaf", "ഇലകൾ": "leaves",
    "തേങ്ങ": "coconut", "തെങ്ങ്": "coconut tree", "വാഴ": "banana", "വളം": "fertilizer",
    "രോഗം": "disease", "കീടം": "pest", "പുഴു": "caterpillar", "നെല്ല്": "paddy",
    "വെള്ളം": "water", "നന": "irrigation", "ചീയൽ": "rot", "വില": "price"
  },
  "ta": {
    "மஞ்சள்": "yellow", "இலை": "leaf", "இலைகள்": "leaves",
    "தேங்காய்": "coconut", "தென்னை": "coconut tree", "வாழை": "banana", "உரம்": "fertilizer",
    "நோய்": "disease", "பூச்சி": "pest", "புழு": "caterpillar", "நெல்": "paddy",
    "தண்ணீர்": "water", "பாசனம்": "irrigation", "அழுகல்": "rot", "விலை": "price"
  },
  "te": {
    "పసుపు": "yellow", "ఆకు": "leaf", "ఆకులు": "leaves",
    "కొబ్బరి": "coconut", "అరటి": "banana", "ఎరువులు": "fertilizer",
    "తెగులు": "disease", "రోగము": "disease", "పురుగు": "pest", "వరి": "paddy",
    "నీళ్ళు": "water", "కుళ్ళు": "rot", "ధర": "price"
  },
  "kn": {
    "ಹಳದಿ": "yellow", "ಎಲೆ": "leaf", "ಎಲೆಗಳು": "leaves",
    "ತೆಂಗು": "coconut", "ತೆಂಗಿನಕಾಯಿ": "coconut", "ಬಾಳೆ": "banana", "ಗೊಬ್ಬರ": "fertilizer",
    "ರೋಗ": "disease", "ಕೀಟ": "pest", "ಹುಳು": "caterpillar", "ಭತ್ತ": "paddy",
    "ನೀರು": "water", "ಕೊಳೆ": "rot", "ಬೆಲೆ": "price"
  }
}

class Translator:
  def detect_language(self, text):
    for char in text:
      code = ord(char)
      if 0x0D00 <= code <= 0x0D7F:
        return "ml"
      elif 0x0B80 <= code <= 0x0BFF:
        return "ta"
      elif 0x0C00 <= code <= 0x0C7F:
        return "te"
      elif 0x0C80 <= code <= 0x0CFF:
        return "kn"
      elif 0x0900 <= code <= 0x097F:
        return "hi"
    return "en"

  def translate(self, text, src_lang, target_lang):
    if src_lang == target_lang:
      return text

    # Try OpenAI API if key exists
    if OPENAI_API_KEY and openai_client:
      try:
        lang_names = {"en": "English", "ml": "Malayalam", "ta": "Tamil", "te": "Telugu", "kn": "Kannada", "hi": "Hindi"}
        prompt = f"Translate this agricultural query from {lang_names.get(src_lang, src_lang)} to {lang_names.get(target_lang, target_lang)}. Keep it simple, natural, and farmer-friendly: \"{text}\""
        response = openai_client.chat.completions.create(
          model=OPENAI_MODEL,
          messages=[{"role": "user", "content": prompt}],
          temperature=0.1
        )
        ans = response.choices[0].message.content
        if ans:
          return ans.strip()
      except Exception as e:
        print(f"[WARN] OpenAI translation failed: {e}. Trying Gemini next.")

    # Try Gemini API if key exists
    if GEMINI_API_KEY:
      try:
        model = genai.GenerativeModel(GEMINI_MODEL)
        lang_names = {"en": "English", "ml": "Malayalam", "ta": "Tamil", "te": "Telugu", "kn": "Kannada", "hi": "Hindi"}
        prompt = f"Translate this agricultural text from {lang_names.get(src_lang, src_lang)} to {lang_names.get(target_lang, target_lang)}. No explanation: \"{text}\""
        response = model.generate_content(prompt)
        if response.text:
          return response.text.strip()
      except Exception as e:
        print(f"[WARN] Gemini translation failed: {e}. Falling back to dictionary.")

    # Dictionary fallback
    if target_lang == "en" and src_lang in AGRI_DICTIONARY:
      words = text.split()
      translated = []
      for w in words:
        found = False
        for k, v in AGRI_DICTIONARY[src_lang].items():
          if k in w:
            translated.append(v)
            found = True
            break
        if not found:
          translated.append(w)
      return " ".join(translated)

    return text

translator = Translator()
