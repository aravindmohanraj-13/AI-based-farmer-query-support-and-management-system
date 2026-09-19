import React, { useState } from 'react';
import { useI18n } from '../contexts/I18nContext';
import { 
  HelpCircle, Phone, MessageSquare, Mail, MapPin, Clock, ArrowRight, 
  AlertOctagon, CheckCircle2, AlertCircle, RefreshCw, Search, ArrowLeft 
} from 'lucide-react';

const LOCAL_GUIDES_DATA = {
  en: {
    advisory: {
      title: "AI Advisory Help",
      overview: "The AI Advisory feature allows farmers to ask complex questions about soil health, plant care, disease prevention, and organic sprays. It leverages specialized agricultural knowledge bases.",
      features: [
        "Personalized crop recommendations based on soil parameters",
        "Real-time symptom-based disease diagnosis",
        "Scientific fertilizer application rate recommendations",
        "Integrated pest management (IPM) guidelines",
        "Dynamic irrigation scheduling advice",
        "Weather-integrated crop threat suggestions"
      ],
      howToUse: [
        "Select your primary crop from the dropdown selection.",
        "Enter your specific farming issue in the text area query box.",
        "Upload a crop or leaf photo if you need visual analysis.",
        "Click Submit Query to send telemetry details to the advisor.",
        "Review the agronomist response card and preventative tips."
      ],
      tips: [
        "Ask clear questions mentioning specific symptoms.",
        "Mention crop age and planting dates if relevant.",
        "Describe leaves/stems coloration and textures.",
        "Upload high-resolution daylight photographs."
      ],
      faqs: [
        { q: "How long does the AI take to respond?", a: "Advisory queries are processed immediately, usually returning advisories under 2 seconds." },
        { q: "Is the query saved to history?", a: "Yes, all queries and answers are stored under the Advisory History tab for future reference." }
      ],
      related: ["disease", "weather", "reminders"]
    },
    prices: {
      title: "Crop Market Price Tracker",
      overview: "The Market Tracker aggregates daily pricing data for various crops across the 14 Kerala districts. It compiles maximum rates and trends.",
      features: [
        "Daily crop market prices from regional agricultural feeds",
        "District-wise pricing index comparisons",
        "Historical pricing fluctuations visual charts",
        "Dynamic SVG graph tools with interactive coordinates",
        "Crop name and regional district search filters"
      ],
      howToUse: [
        "Select a crop from the filter drop menu.",
        "Choose a district to analyze localized pricing.",
        "Hover over chart nodes to read exact price/kg details.",
        "Review the recent prices list to calculate changes."
      ],
      benefits: [
        "Helps farmers make informed selling decisions",
        "Provides market trend projections over 5 months",
        "Supports regional price discrepancy comparison"
      ],
      faqs: [
        { q: "How often are prices updated?", a: "Prices are updated daily from available regional market data feeds." },
        { q: "Can I search by specific dates?", a: "Yes, advanced filters allow selecting custom Start and End date bounds." }
      ],
      related: ["advisory", "weather"]
    },
    disease: {
      title: "Disease Detection Guide",
      overview: "Identify leaf rots, blasts, or nutrient deficits through automated canvas-based pixel heuristic scanning.",
      steps: [
        "Browse and upload a clear crop leaf photo.",
        "Wait 1.5 seconds for the canvas pixel analyzer to run.",
        "Review the green, yellow, and brown spectrum ratio chart.",
        "Read the preventative spray recommendations."
      ],
      bestPractices: [
        "Capture leaves in clear, natural daylight.",
        "Avoid blurry images or camera shakes.",
        "Focus on infected leaves and stem lesions directly.",
        "Upload images representing one plant type at a time."
      ],
      commonDiseases: [
        "Bud Rot / Leaf Rot (brown necrosis spots)",
        "Chlorosis (yellowing margins due to mineral deficit)",
        "Blast / Rice Blast (lesions on leaves)",
        "Root Rot / Wilt (fronds yellowing)"
      ],
      faqs: [
        { q: "Which image format should I upload?", a: "The scanner accepts standard JPG, JPEG, PNG, or WebP images." },
        { q: "Does the scanner diagnose human viruses?", a: "No, this scanner is trained exclusively on plant chlorophyll anomalies." }
      ],
      related: ["advisory", "reminders"]
    },
    weather: {
      title: "Weather Updates",
      overview: "Monitors humidity, temperature, and rainfall indices to notify you of moisture-related fungal risks.",
      infoAvailable: [
        "Daily and 5-day temperature forecasts",
        "Rainfall density calculations (mm)",
        "Humidity percentages (%)",
        "Wind speeds and coordinates",
        "UV index and sunrise/sunset alerts"
      ],
      benefits: [
        "Enables irrigation cycle scheduling adjustment",
        "Informs optimal harvesting dates",
        "Improves spray timing efficacy to avoid rain washes"
      ],
      faqs: [
        { q: "How accurate are the forecasts?", a: "Forecasts are dynamically generated based on regional weather feeds.",
          q: "What is a Weather risk multiplier?", a: "If humidity is >80% and query keywords match fungal threats, risk is elevated." }
      ],
      related: ["advisory", "prices"]
    },
    reminders: {
      title: "Crop Reminder Assistance",
      overview: "Keep track of critical farm maintenance tasks like sowing, fertilizing, and pruning.",
      features: [
        "Watering and irrigation alarms",
        "NPK/Organic fertilizer application timing notifications",
        "Pesticide spray cycles tracking",
        "Optimal harvest window schedules"
      ],
      howToCreate: [
        "Go to the Crop Management Reminders tab.",
        "Select the crop and enter the task details.",
        "Specify the target date on the calendar.",
        "Click Add Reminder to save to local memory."
      ],
      faqs: [
        { q: "Do reminders send browser notifications?", a: "Yes, if browser notification permission is allowed, alarms trigger when tasks are due." }
      ],
      related: ["advisory", "disease"]
    },
    account: {
      title: "Account & Profile Help",
      overview: "Manage your farmer credentials, edit addresses, change themes, or update base64 profile pictures.",
      topics: [
        "Editing name, phone, or village specifications",
        "Uploading, changing, or removing profile avatars",
        "Switching application-wide translations instantly",
        "Toggling between Light, Dark, or System Default themes",
        "Updating district selections to load pricing sets"
      ],
      troubleshooting: [
        "Cannot upload photo: Ensure the image size is under 5 MB and format is .jpg/.png.",
        "Forgot password: Ask your admin or clear local storage to re-register.",
        "Theme not updating: Ensure cookies/localStorage permissions are enabled in your browser."
      ],
      faqs: [
        { q: "Can I change my registered email?", a: "No, registered emails remain read-only for security audits." }
      ],
      related: ["advisory"]
    }
  },
  ml: {
    advisory: {
      title: "എഐ ഉപദേശ സഹായം",
      overview: "മണ്ണിന്റെ ആരോഗ്യം, ചെടികളുടെ പരിചരണം, രോഗ പ്രതിരോധം, ജൈവ കീടനാശിനികൾ എന്നിവയെക്കുറിച്ചുള്ള സങ്കീർണ്ണമായ ചോദ്യങ്ങൾ ചോദിക്കാൻ എഐ ഉപദേശം സഹായിക്കുന്നു.",
      features: [
        "മണ്ണിന്റെ തരം അനുസരിച്ചുള്ള ശുപാർശകൾ",
        "ലക്ഷണങ്ങൾ അടിസ്ഥാനമാക്കിയുള്ള രോഗനിർണ്ണയം",
        "വളപ്രയോഗ വിവരങ്ങൾ",
        "കീട നിയന്ത്രണ മാർഗ്ഗങ്ങൾ",
        "ജലസേചന നിർദ്ദേശങ്ങൾ",
        "കാലാവസ്ഥ അടിസ്ഥാനമാക്കിയുള്ള ഉപദേശങ്ങൾ"
      ],
      howToUse: [
        "dropdown ലിസ്റ്റിൽ നിന്ന് നിങ്ങളുടെ വിള തിരഞ്ഞെടുക്കുക.",
        "നിങ്ങളുടെ ചോദ്യം കൃത്യമായി ടൈപ്പ് ചെയ്യുക.",
        "ആവശ്യമെങ്കിൽ രോഗം ബാധിച്ച ഭാഗത്തിന്റെ ഫോട്ടോ അപ്‌ലോഡ് ചെയ്യുക.",
        "Submit ബട്ടൺ അമർത്തുക.",
        "എഐ നിർദ്ദേശങ്ങളും കൃഷി ടിപ്പുകളും പരിശോധിക്കുക."
      ],
      tips: [
        "വ്യക്തമായ ചോദ്യങ്ങൾ ചോദിക്കുക.",
        "വിളയുടെ പ്രായം വ്യക്തമാക്കുക.",
        "ലക്ഷണങ്ങൾ വിശദമായി വിവരിക്കുക.",
        "വ്യക്തതയുള്ള ചിത്രങ്ങൾ അപ്‌ലോഡ് ചെയ്യുക."
      ],
      faqs: [
        { q: "എഐ മറുപടി നൽകാൻ എത്ര സമയമെടുക്കും?", a: "നിങ്ങളുടെ ചോദ്യങ്ങൾ തൽസമയം വിശകലനം ചെയ്ത് സാധാരണയായി 2 സെക്കൻഡിനുള്ളിൽ മറുപടി നൽകും." }
      ],
      related: ["disease", "weather", "reminders"]
    },
    prices: {
      title: "വിള വിപണി വില ട്രാക്കർ",
      overview: "കേരളത്തിലെ 14 ജില്ലകളിലെയും വിവിധ വിളകളുടെ വിപണി വില വിവരങ്ങൾ ലഭ്യമാക്കാൻ വില ട്രാക്കർ സഹായിക്കുന്നു.",
      features: [
        "ദൈനംദിന വിപണി വിലകൾ",
        "ജില്ലകൾ തമ്മിലുള്ള വില താരതമ്യം",
        "വില വ്യതിയാനങ്ങളുടെ ചരിത്ര ഗ്രാഫ്",
        "വിളകളും ജില്ലകളും അനുസരിച്ചുള്ള ഫിൽട്ടറുകൾ"
      ],
      howToUse: [
        "വിള തിരഞ്ഞെടുക്കുക.",
        "ജില്ല തിരഞ്ഞെടുക്കുക.",
        "വില ചരിത്ര ഗ്രാഫ് പരിശോധിക്കുക."
      ],
      benefits: [
        "മികച്ച വിലയ്ക്ക് വിളകൾ വിൽക്കാൻ സഹായിക്കുന്നു",
        "വിലയിലെ വ്യതിയാനങ്ങൾ തിരിച്ചറിയാം"
      ],
      faqs: [
        { q: "വില വിവരങ്ങൾ എപ്പോഴാണ് അപ്ഡേറ്റ് ചെയ്യുന്നത്?", a: "എല്ലാ ദിവസവും വിപണി വിവരങ്ങൾ അനുസരിച്ച് വില അപ്ഡേറ്റ് ചെയ്യുന്നു." }
      ],
      related: ["advisory", "weather"]
    },
    disease: {
      title: "രോഗനിർണ്ണയ ഗൈഡ്",
      overview: "ചിത്രങ്ങൾ വിശകലനം ചെയ്ത് വിളകളിലെ രോഗസാധ്യതയും പ്രതിരോധ മാർഗ്ഗങ്ങളും കണ്ടെത്തുക.",
      steps: [
        "രോഗബാധിതമായ ഇലയുടെ ചിത്രം അപ്‌ലോഡ് ചെയ്യുക.",
        "എഐ സ്കാനിങ് പൂർത്തിയാകുന്നതുവരെ കാത്തിരിക്കുക.",
        "നിർദ്ദേശിക്കപ്പെട്ട കീടനാശിനികൾ പരിശോധിക്കുക."
      ],
      bestPractices: [
        "നല്ല വെളിച്ചമുള്ളപ്പോൾ ഫോട്ടോകൾ എടുക്കുക.",
        "അവ്യക്തമായ ഫോട്ടോകൾ ഒഴിവാക്കുക.",
        "രോഗബാധിതമായ ഭാഗം വ്യക്തമായി കാണിക്കുക."
      ],
      commonDiseases: [
        "കുരുത്തോല ചീയൽ രോഗം (Bud Rot)",
        "ഇലപ്പുള്ളി രോഗം (Chlorosis / Leaf Spot)",
        "ബ്ലാസ്റ്റ് രോഗം (Rice Blast)"
      ],
      faqs: [
        { q: "ഏത് തരം ഇമേജുകളാണ് അപ്‌ലോഡ് ചെയ്യേണ്ടത്?", a: "JPG, JPEG, PNG അല്ലെങ്കിൽ WebP ഫയലുകൾ ഉപയോഗിക്കാം." }
      ],
      related: ["advisory", "reminders"]
    },
    weather: {
      title: "കാലാവസ്ഥാ വിവരങ്ങൾ",
      overview: "കാലാവസ്ഥാ വ്യതിയാനങ്ങളും മഴ സാധ്യതയും കർഷകർക്ക് മുൻകൂട്ടി നൽകുന്നു.",
      infoAvailable: [
        "താപനിലയും ഈർപ്പവും",
        "മഴ ലഭ്യത അളവ്",
        "മഴ സാധ്യതകൾ"
      ],
      benefits: [
        "ജലസേചനം കൃത്യമായി പ്ലാൻ ചെയ്യാം",
        "കീടനാശിനി തളിക്കാൻ അനുയോജ്യമായ സമയം കണ്ടെത്താം"
      ],
      faqs: [
        { q: "കാലാവസ്ഥാ വിവരങ്ങൾ എത്രത്തോളം കൃത്യമാണ്?", a: "പ്രാദേശിക കാർഷിക കേന്ദ്രങ്ങളുടെ വിവരങ്ങൾ അനുസരിച്ചാണ് ഇവ തയ്യാറാക്കുന്നത്." }
      ],
      related: ["advisory", "prices"]
    },
    reminders: {
      title: "വിള ഓർമ്മപ്പെടുത്തൽ സഹായം",
      overview: "വിള പരിപാലനത്തിനായുള്ള പ്രധാന ജോലികൾ സമയബന്ധിതമായി ഓർമ്മിപ്പിക്കുന്നു.",
      features: [
        "ജലസേചന അലാറങ്ങൾ",
        "വളപ്രയോഗ സമയക്രമം",
        "കീടനാശിനി പ്രയോഗ ഓർമ്മപ്പെടുത്തലുകൾ"
      ],
      howToCreate: [
        "Management Reminders ടാബ് തുറക്കുക.",
        "വിളയും ചെയ്യേണ്ട ജോലിയും നൽകുക.",
        "തീയതി തിരഞ്ഞെടുത്ത് സേവ് ചെയ്യുക."
      ],
      faqs: [
        { q: "നോട്ടിഫിക്കേഷൻ ഫോണിൽ ലഭിക്കുമോ?", a: "അതെ, ബ്രൗസർ നോട്ടിഫിക്കേഷൻ അനുവദിച്ചാൽ സമയം തികയുമ്പോൾ അറിയിപ്പ് ലഭിക്കും." }
      ],
      related: ["advisory", "disease"]
    },
    account: {
      title: "അക്കൗണ്ടും പ്രൊഫൈലും സഹായം",
      overview: "നിങ്ങളുടെ കർഷക വിവരങ്ങൾ, വിലാസം, ഭാഷ, തീം എന്നിവ ക്രമീകരിക്കുക.",
      topics: [
        "പേര്, ഫോൺ നമ്പർ എന്നിവ തിരുത്തൽ",
        "പ്രൊഫൈൽ ചിത്രം മാറ്റൽ",
        "ഭാഷയും തീമും മാറ്റൽ"
      ],
      troubleshooting: [
        "ചിത്രം അപ്‌ലോഡ് ചെയ്യാൻ കഴിയുന്നില്ല: ഫയൽ സൈസ് 5 എംബിയിൽ കുറവാണെന്ന് ഉറപ്പാക്കുക.",
        "ഭാഷ മാറുന്നില്ല: ബ്രൗസർ കുക്കികൾ പരിശോധിക്കുക."
      ],
      faqs: [
        { q: "രജിസ്റ്റർ ചെയ്ത ഇമെയിൽ മാറ്റാമോ?", a: "സുരക്ഷ മുൻനിർത്തി ഇമെയിൽ വിലാസം മാറ്റാൻ കഴിയില്ല." }
      ],
      related: ["advisory"]
    }
  },
  ta: {
    advisory: {
      title: "ஏஐ ஆலோசனை உதவி",
      overview: "மண் வளம், பயிர் பாதுகாப்பு மற்றும் பூச்சி மேலாண்மை குறித்த கேள்விகளுக்கு ஏஐ மூலம் உடனடி ஆலோசனைகளைப் பெறலாம்.",
      features: [
        "மண் சார்ந்த தனிப்பயனாக்கப்பட்ட பயிர் பரிந்துரைகள்",
        "அறிகுறிகள் அடிப்படையிலான நோய் கண்டறிதல்",
        "உரப் பயன்பாட்டு கால அட்டவணைகள்",
        "பூச்சி மேலாண்மை வழிகாட்டுதல்கள்"
      ],
      howToUse: [
        "பயிரைத் தேர்ந்தெடுக்கவும்.",
        "கேள்வியை உள்ளிடவும்.",
        "புகைப்படத்தை பதிவேற்றவும்.",
        "சமர்ப்பிக்கவும்."
      ],
      tips: [
        "கேள்விகளை தெளிவாகக் கேட்கவும்.",
        "பயிரின் வயதைக் குறிப்பிடவும்.",
        "தெளிவான புகைப்படங்களைப் பயன்படுத்தவும்."
      ],
      faqs: [
        { q: "ஏஐ பதிலளிக்க எவ்வளவு நேரம் ஆகும்?", a: "சாதாரணமாக 2 விநாடிகளுக்குள் பதில் கிடைக்கும்." }
      ],
      related: ["disease", "weather", "reminders"]
    },
    prices: {
      title: "பயிர் சந்தை விலை டிராக்கர்",
      overview: "கேரளாவின் 14 மாவட்டங்களின் தினசரி சந்தை விலைகளை அறிய உதவுகிறது.",
      features: [
        "தினசரி சந்தை விலைகள்",
        "மாவட்டங்களுக்கு இடையேயான ஒப்பீடு",
        "விலை வரைபடங்கள்"
      ],
      howToUse: [
        "பயிர் மற்றும் மாவட்டத்தைத் தேர்ந்தெடுக்கவும்.",
        "விலை வரைபடத்தை ஆராயவும்."
      ],
      benefits: [
        "பயிர்களை விற்க சிறந்த நேரத்தைத் தீர்மானிக்கலாம்.",
        "விலை வேறுபாடுகளை ஒப்பிடலாம்."
      ],
      faqs: [
        { q: "விலைகள் எப்பொழுது புதுப்பிக்கப்படும்?", a: "தினசரி விலை நிலவரங்களின் அடிப்படையில் புதுப்பிக்கப்படும்." }
      ],
      related: ["advisory", "weather"]
    },
    disease: {
      title: "நோய் கண்டறிதல் வழிகாட்டி",
      overview: "பயிர்களின் புகைப்படங்கள் மூலம் நோய்களைக் கண்டறிந்து தற்காப்பு வழிகளைப் பெறலாம்.",
      steps: [
        "பாதிக்கப்பட்ட இலை அல்லது தண்டின் படத்தை பதிவேற்றவும்.",
        "ஏஐ பகுப்பாய்வு முடியும் வரை காத்திருக்கவும்.",
        "பரிந்துரைக்கப்பட்ட சிகிச்சைகளைப் பின்பற்றவும்."
      ],
      bestPractices: [
        "பகலில் தெளிவான புகைப்படங்களை எடுக்கவும்.",
        "மங்கலான படங்களைத் தவிர்க்கவும்."
      ],
      commonDiseases: [
        "குருத்தழுகல் நோய் (Bud Rot)",
        "இலைப்புள்ளி நோய் (Chlorosis)",
        "நெல் குலை நோய் (Rice Blast)"
      ],
      faqs: [
        { q: "எந்த வடிவப் படங்களை பதிவேற்றலாம்?", a: "JPG, JPEG, PNG அல்லது WebP வடிவங்கள்." }
      ],
      related: ["advisory", "reminders"]
    },
    weather: {
      title: "வானிலை அறிவிப்புகள்",
      overview: "வானிலை மாற்றங்களையும் மழை பொழிவு அளவையும் விவசாயிகளுக்குத் தெரிவிக்கிறது.",
      infoAvailable: [
        "வெப்பநிலை மற்றும் ஈரப்பதம்",
        "மழைப்பொழிவு முன்னறிவிப்பு"
      ],
      benefits: [
        "நீர் பாசனத்தைத் திட்டமிடலாம்.",
        "மருந்து தெளிக்க சரியான நேரத்தை முடிவு செய்யலாம்."
      ],
      faqs: [
        { q: "வானிலை தகவல்கள் எவ்வளவு துல்லியமானது?", a: "வட்டார வேளாண் ஆராய்ச்சி நிலையங்களின் தரவுகளின்படி வழங்கப்படுகிறது." }
      ],
      related: ["advisory", "prices"]
    },
    reminders: {
      title: "பயிர் நினைவூட்டல் உதவி",
      overview: "பயிர் பராமரிப்பு பணிகளை சரியான நேரத்தில் செய்ய நினைவூட்டுகிறது.",
      features: [
        "நீர் பாசன நினைவூட்டல்",
        "உரமிடும் கால அளவு",
        "மருந்து தெளிக்கும் அட்டவணை"
      ],
      howToCreate: [
        "Reminders பக்கத்திற்குச் செல்லவும்.",
        "பணி விவரம் மற்றும் தேதியை உள்ளிட்டு சேமிக்கவும்."
      ],
      faqs: [
        { q: "எனக்கு அறிவிப்பு வருமா?", a: "ஆம், உலாவி அறிவிப்பு அனுமதிக்கப்பட்டால் நினைவூட்டல் மணி ஒலிக்கும்." }
      ],
      related: ["advisory", "disease"]
    },
    account: {
      title: "கணக்கு & சுயவிவர உதவி",
      overview: "பெயர், தொலைபேசி எண், மொழி மற்றும் சுயவிவரப் படங்களை நிர்வகிக்க உதவுகிறது.",
      topics: [
        "சுயவிவர விவரங்களைத் திருத்துதல்",
        "சுயவிவரப் படத்தை மாற்றுதல்/நீக்குதல்",
        "ஆப் மொழியை மாற்றுதல்"
      ],
      troubleshooting: [
        "படம் பதிவேற்ற முடியவில்லை: படத்தின் அளவு 5 எம்பிக்கு குறைவாக இருக்க வேண்டும்.",
        "மொழி மாறவில்லை: உலாவியின் குக்கீகளை சரிபார்க்கவும்."
      ],
      faqs: [
        { q: "மின்னஞ்சலை மாற்ற முடியுமா?", a: "பாதுகாப்பு காரணங்களுக்காக மின்னஞ்சலை மாற்ற முடியாது." }
      ],
      related: ["advisory"]
    }
  },
  hi: {
    advisory: {
      title: "एआई सलाहकार सहायता",
      overview: "एआई सलाहकार की मदद से किसान मिट्टी के स्वास्थ्य, पौधों की देखभाल, रोग की रोकथाम और जैविक छिड़काव के बारे में प्रश्न पूछ सकते हैं।",
      features: [
        "मिट्टी के मापदंडों के आधार पर व्यक्तिगत फसल सिफारिशें",
        "लक्षण-आधारित वास्तविक समय रोग निदान",
        "वैज्ञानिक उर्वरक अनुप्रयोग दर सिफारिशें",
        "एकीकृत कीट प्रबंधन (आईपीएम) दिशानिर्देश"
      ],
      howToUse: [
        "ड्रॉपडाउन सूची से अपनी फसल चुनें।",
        "अपनी समस्या दर्ज करें।",
        "रोगग्रस्त भाग की तस्वीर अपलोड करें।",
        "सबमिट करें और एआई की सलाह पढ़ें।"
      ],
      tips: [
        "लक्षणों का स्पष्ट उल्लेख करें।",
        "फसल की आयु या बुवाई की तारीख बताएं।",
        "स्पष्ट और अच्छी रोशनी वाली तस्वीरें अपलोड करें।"
      ],
      faqs: [
        { q: "एआई प्रतिक्रिया में कितना समय लेता है?", a: "सामान्यतः 2 सेकंड के भीतर परिणाम मिल जाते हैं।" }
      ],
      related: ["disease", "weather", "reminders"]
    },
    prices: {
      title: "फसल बाजार मूल्य ट्रैकर",
      overview: "यह ट्रैकर केरल के 14 जिलों में विभिन्न फसलों के दैनिक बाजार भावों की जानकारी प्रदान करता है।",
      features: [
        "दैनिक फसल बाजार भाव",
        "जिलों के बीच भावों की तुलना",
        "विगत 5 महीनों के ऐतिहासिक रुझान"
      ],
      howToUse: [
        "फसल और जिला चुनें।",
        "ग्राफ में तारीखवार कीमतों का विश्लेषण करें।"
      ],
      benefits: [
        "किसानों को फसल बेचने का सही समय तय करने में मदद मिलती है।",
        "विभिन्न क्षेत्रों की कीमतों की तुलना संभव होती है।"
      ],
      faqs: [
        { q: "कीमतें कब अपडेट होती हैं?", a: "दैनिक बाजार बंद होने के बाद कीमतें अपडेट की जाती हैं।" }
      ],
      related: ["advisory", "weather"]
    },
    disease: {
      title: "रोग पहचान गाइड",
      overview: "पौधों की तस्वीरों का विश्लेषण करके पत्तियों के रोगों की पहचान और उपचार के सुझाव प्राप्त करें।",
      steps: [
        "संक्रमित पत्ती की तस्वीर अपलोड करें।",
        "एआई विश्लेषण पूरा होने की प्रतीक्षा करें।",
        "सुझाए गए उपचार और दवाओं का पालन करें।"
      ],
      bestPractices: [
        "फोटोग्राफ दिन की स्पष्ट रोशनी में लें।",
        "धुंधली तस्वीरों से बचें।",
        "केवल संक्रमित हिस्से पर फोकस करें।"
      ],
      commonDiseases: [
        "पत्ती सड़न रोग (Bud Rot / Leaf Rot)",
        "पीलापन रोग (Chlorosis)",
        "धान ब्लास्ट रोग (Rice Blast)"
      ],
      faqs: [
        { q: "कौन से इमेज फॉर्मेट स्वीकार्य हैं?", a: "केवल JPG, JPEG, PNG या WebP प्रारूप।" }
      ],
      related: ["advisory", "reminders"]
    },
    weather: {
      title: "मौसम अपडेट",
      overview: "किसानों को बुवाई, छिड़काव और कटाई की योजना बनाने के लिए सटीक मौसम पूर्वानुमान प्रदान करता है।",
      infoAvailable: [
        "दैनिक तापमान और आर्द्रता",
        "संभावित वर्षा की मात्रा (mm)",
        "फंगल संक्रमण के लिए मौसम जोखिम गुणांक"
      ],
      benefits: [
        "सिंचाई चक्र का बेहतर नियोजन संभव होता है।",
        "कीटनाशक छिड़काव की योजना बारिश को ध्यान में रखकर बनाई जा सकती है।"
      ],
      faqs: [
        { q: "पूर्वानुमान कितना सटीक है?", a: "क्षेत्रीय कृषि-जलवायु केंद्रों की जानकारियों पर आधारित।" }
      ],
      related: ["advisory", "prices"]
    },
    reminders: {
      title: "फसल अनुस्मारक सहायता",
      overview: "यह सुविधा महत्वपूर्ण कृषि कार्यों जैसे बुवाई, खाद डालना और कटाई की समय सीमा याद दिलाती है।",
      features: [
        "सिंचाई अलार्म",
        "खाद और कीटनाशक छिड़काव चक्र",
        "कटाई अनुस्मारक"
      ],
      howToCreate: [
        "Management Reminders टैब खोलें।",
        "फसल, काम और तारीख चुनकर सुरक्षित करें।"
      ],
      faqs: [
        { q: "क्या ऑफलाइन में भी अनुस्मारक सूचना मिलेगी?", a: "हाँ, यदि ब्राउज़र में अनुमतियाँ चालू हैं तो समय होने पर सूचना मिलेगी।" }
      ],
      related: ["advisory", "disease"]
    },
    account: {
      title: "खाता और प्रोफ़ाइल सहायता",
      overview: "अपनी व्यक्तिगत जानकारी, स्थान विवरण, पसंदीदा भाषा और प्रोफ़ाइल चित्र प्रबंधित करें।",
      topics: [
        "नाम और मोबाइल नंबर संपादित करना",
        "प्रोफ़ाइल फोटो जोड़ना/हटाना",
        "भाषा या डार्क/लाइट थीम बदलना"
      ],
      troubleshooting: [
        "तस्वीर अपलोड नहीं हो रही: जांचें कि फाइल 5 एमबी से कम और सही फॉर्मेट में है।",
        "भाषा नहीं बदल रही: ब्राउज़र की कुकीज़ सेटिंग्स जांचें।"
      ],
      faqs: [
        { q: "क्या मैं अपना ईमेल बदल सकता हूँ?", a: "सुरक्षा कारणों से ईमेल संपादन की अनुमति नहीं है।" }
      ],
      related: ["advisory"]
    }
  }
};

export default function HelpSupport() {
  const { t, locale } = useI18n();

  // Selected guide for full-screen detail modal
  const [activeGuideKey, setActiveGuideKey] = useState(null);

  // Search filter query
  const [searchQuery, setSearchQuery] = useState('');

  // Main FAQs expanded state
  const [activeFaq, setActiveFaq] = useState(null);

  // Form states
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  
  const [successAlert, setSuccessAlert] = useState('');
  const [errorAlert, setErrorAlert] = useState('');

  const toggleFaq = (idx) => {
    setActiveFaq(activeFaq === idx ? null : idx);
  };

  const handleScrollToForm = () => {
    setActiveGuideKey(null);
    setTimeout(() => {
      const formEl = document.getElementById('support-ticket-form');
      if (formEl) {
        formEl.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSuccessAlert('');
    setErrorAlert('');

    if (!fullName.trim() || !email.trim() || !phone.trim() || !subject.trim() || !message.trim()) {
      setErrorAlert(t('help.validationErr') || 'Please fill in all required fields.');
      return;
    }

    const ticket = {
      id: 'ticket_' + Math.random().toString(36).substring(2, 9),
      name: fullName,
      email,
      phone,
      subject,
      message,
      date: new Date().toISOString()
    };

    const tickets = JSON.parse(localStorage.getItem('agri_help_tickets') || '[]');
    tickets.push(ticket);
    localStorage.setItem('agri_help_tickets', JSON.stringify(tickets));

    setSuccessAlert(t('help.successMsg') || 'Support request submitted successfully!');
    handleReset();
    setTimeout(() => setSuccessAlert(''), 4500);
  };

  const handleReset = () => {
    setFullName('');
    setEmail('');
    setPhone('');
    setSubject('');
    setMessage('');
    setErrorAlert('');
  };

  // Base text mappings for search filter
  const guidesList = [
    { key: 'advisory', titleKey: 'advisoryTitle', descKey: 'advisoryDesc' },
    { key: 'prices', titleKey: 'marketTitle', descKey: 'marketDesc' },
    { key: 'disease', titleKey: 'diseaseTitle', descKey: 'diseaseDesc' },
    { key: 'weather', titleKey: 'weatherTitle', descKey: 'weatherDesc' },
    { key: 'reminders', titleKey: 'remindersTitle', descKey: 'remindersDesc' },
    { key: 'account', titleKey: 'accountTitle', descKey: 'accountDesc' }
  ];

  const mainFaqsList = [
    { q: 'How do I change my profile information?', a: 'Click on your top-right profile avatar or choose the Profile sidebar link. Toggle the Edit button, modify details like name, district, or primary crops, and click Save Changes.' },
    { q: 'How do I change the application language?', a: 'Go to Settings from the bottom sidebar link. Under General Settings, choose your preferred dialect from the Language dropdown. The interface will update instantly.' },
    { q: 'How do I upload a profile picture?', a: 'Navigate to the Profile page, enter edit mode, and click the Upload Photo button under the avatar placeholder. Ensure the image is under 5 MB in size, then click Save Changes.' },
    { q: 'How do I view crop prices?', a: 'Select the Crop Market Price Tracker in the sidebar. Choose your crop and district filters to render dynamic analytics graphs, historical statistics, and recent price changes.' },
    { q: 'How do I contact customer support?', a: 'You can phone our toll-free customer care line (+91 1800-123-4567), message WhatsApp support (+91 98765-43210), or fill in the support ticket form on this page.' },
    { q: 'How do I reset my password?', a: 'Open the Settings page, navigate to the Privacy & Security tab, enter your current password along with the new selection details, and save your preferences.' }
  ];

  // Filters logic
  const query = searchQuery.toLowerCase().trim();
  const filteredGuides = guidesList.filter(g => {
    const title = (t(`help.${g.titleKey}`) || '').toLowerCase();
    const desc = (t(`help.${g.descKey}`) || '').toLowerCase();
    return title.includes(query) || desc.includes(query);
  });

  const filteredFaqs = mainFaqsList.filter(f => {
    return f.q.toLowerCase().includes(query) || f.a.toLowerCase().includes(query);
  });

  // Pull active localized guide details
  const activeLang = LOCAL_GUIDES_DATA[locale] || LOCAL_GUIDES_DATA['en'];
  const activeGuide = activeGuideKey ? activeLang[activeGuideKey] : null;

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto w-full relative animate-fade-in text-xs font-semibold">
      
      {/* Detail Full Screen Overlay Modal */}
      {activeGuide && (
        <div className="fixed inset-0 bg-slate-950/98 z-50 overflow-y-auto p-6 md:p-10 flex flex-col gap-6 animate-fade-in text-slate-300">
          
          {/* Top Sticky Breadcrumbs & Close bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-emerald-950/20 pb-4 gap-4">
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setActiveGuideKey(null)}
                className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-emerald-400 hover:border-emerald-500/25 transition cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="flex flex-col gap-0.5 font-mono text-[10px]">
                <span className="text-slate-500">Help Center &gt; Tutorials</span>
                <span className="text-emerald-400 font-extrabold text-sm uppercase tracking-wider">{activeGuide.title}</span>
              </div>
            </div>
            
            <button 
              onClick={() => setActiveGuideKey(null)}
              className="text-xs px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 transition cursor-pointer self-start"
            >
              {t('profile.cancelBtn') || 'Cancel'}
            </button>
          </div>

          {/* Guide layout grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mt-2">
            
            {/* Left Content Column (span 8) */}
            <div className="lg:col-span-8 flex flex-col gap-6">
              
              {/* Overview */}
              <div className="glass-panel p-6 flex flex-col gap-3">
                <span className="text-[10px] uppercase font-mono text-emerald-400 font-bold">Overview</span>
                <p className="text-slate-200 text-sm leading-relaxed font-normal">{activeGuide.overview}</p>
              </div>

              {/* Steps / Features lists */}
              <div className="glass-panel p-6 flex flex-col gap-4">
                <span className="text-[10px] uppercase font-mono text-emerald-400 font-bold">
                  {activeGuide.steps ? 'Step-by-Step Instructions' : 'System Key Features'}
                </span>

                <div className="flex flex-col gap-3.5 pl-2">
                  {(activeGuide.steps || activeGuide.features || activeGuide.infoAvailable || activeGuide.topics).map((step, sIdx) => (
                    <div key={sIdx} className="flex items-start gap-4">
                      <div className="w-6 h-6 rounded-full bg-emerald-950/40 border border-emerald-500/20 text-emerald-400 text-xs font-mono font-bold flex items-center justify-center shrink-0">
                        {sIdx + 1}
                      </div>
                      <span className="text-slate-300 font-normal leading-relaxed text-sm">{step}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Best Practices / Tips lists */}
              {(activeGuide.bestPractices || activeGuide.tips || activeGuide.howToUse || activeGuide.howToCreate || activeGuide.troubleshooting) && (
                <div className="glass-panel p-6 flex flex-col gap-3">
                  <span className="text-[10px] uppercase font-mono text-emerald-500 font-bold">
                    {activeGuide.bestPractices ? 'Best Practices' : activeGuide.howToCreate ? 'How to configure' : 'Tips & Troubleshooting'}
                  </span>
                  
                  <ul className="list-disc pl-5 flex flex-col gap-2 text-slate-300 text-sm font-normal leading-relaxed">
                    {(activeGuide.bestPractices || activeGuide.tips || activeGuide.howToUse || activeGuide.howToCreate || activeGuide.troubleshooting).map((tip, tIdx) => (
                      <li key={tIdx}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Common Diseases catalog */}
              {activeGuide.commonDiseases && (
                <div className="glass-panel p-6 flex flex-col gap-3">
                  <span className="text-[10px] uppercase font-mono text-emerald-400 font-bold">Common Plant Pathogens</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-300 mt-1.5 font-normal">
                    {activeGuide.commonDiseases.map((dis, dIdx) => (
                      <div key={dIdx} className="p-3.5 rounded-xl bg-slate-950 border border-slate-900 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>{dis}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>

            {/* Right details sidebar (span 4) */}
            <div className="lg:col-span-4 flex flex-col gap-6">
              
              {/* Topic-Specific FAQs */}
              <div className="glass-panel p-6 flex flex-col gap-4">
                <span className="text-[10px] uppercase font-mono text-emerald-400 font-bold border-b border-emerald-950/20 pb-2.5">
                  Frequently Asked Questions
                </span>
                
                <div className="flex flex-col gap-3.5">
                  {activeGuide.faqs.map((faq, fIdx) => (
                    <div key={fIdx} className="flex flex-col gap-1.5 text-xs">
                      <strong className="text-slate-100 block">Q: {faq.q}</strong>
                      <p className="text-slate-400 leading-normal font-normal">A: {faq.a}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Still need help customer care details card */}
              <div className="glass-panel p-6 border-2 border-emerald-500/25 flex flex-col gap-4">
                <div className="flex flex-col">
                  <h4 className="font-extrabold text-slate-100">{t('help.stillNeedHelp') || 'Still need help?'}</h4>
                  <span className="text-[10px] text-slate-400 leading-normal font-normal mt-0.5">Contact our 24/7 agricultural support staff.</span>
                </div>

                <div className="flex flex-col gap-2.5 font-mono text-[10px] text-slate-300">
                  <span className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-emerald-400" /> +91 1800-123-4567</span>
                  <span className="flex items-center gap-2"><MessageSquare className="w-3.5 h-3.5 text-emerald-400" /> +91 98765-43210</span>
                  <span className="flex items-center gap-2"><Mail className="w-3.5 h-3.5 text-emerald-400" /> support@agrisaarthi.ai</span>
                </div>

                <button
                  type="button"
                  onClick={handleScrollToForm}
                  className="w-full py-2.5 rounded-xl btn-primary text-slate-100 font-bold text-center cursor-pointer shadow-[0_0_15px_rgba(16,185,129,0.2)]"
                >
                  {t('help.contactBtn') || 'Contact Support'}
                </button>
              </div>

            </div>

          </div>

          {/* Related Articles Footer */}
          <div className="border-t border-emerald-950/20 pt-6 mt-4 flex flex-col gap-3">
            <span className="text-[10px] uppercase font-mono text-slate-500 font-bold">{t('help.related') || 'Related Help Articles'}</span>
            <div className="flex flex-wrap gap-3">
              {activeGuide.related.map(relKey => {
                const targetGuide = activeLang[relKey];
                if (!targetGuide) return null;
                return (
                  <button
                    key={relKey}
                    onClick={() => setActiveGuideKey(relKey)}
                    className="px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-emerald-300 hover:border-emerald-500/25 transition cursor-pointer text-xs font-semibold"
                  >
                    {targetGuide.title}
                  </button>
                );
              })}
            </div>
          </div>

        </div>
      )}

      {/* Main Page Header */}
      <div className="flex flex-col gap-1.5 border-b border-emerald-950/10 pb-4">
        <h1 className="text-3xl font-extrabold tracking-tight text-gradient-green flex items-center gap-3">
          <HelpCircle className="w-8 h-8 text-emerald-400" />
          <span>{t('help.title')}</span>
        </h1>
        <p className="text-slate-400 text-sm">{t('help.subtitle')}</p>
      </div>

      {/* Global Help Topics Search Bar */}
      <div className="glass-panel rounded-3xl p-5 flex items-center gap-3">
        <Search className="w-5 h-5 text-emerald-400 shrink-0" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search guides, FAQs, or troubleshooting keys..."
          className="flex-1 bg-transparent border-none outline-none text-sm text-slate-100 font-semibold"
        />
        {searchQuery && (
          <button 
            onClick={() => setSearchQuery('')}
            className="text-[10px] px-2.5 py-1 rounded bg-slate-900 text-slate-400 hover:text-slate-200"
          >
            Clear
          </button>
        )}
      </div>

      {successAlert && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-500/20 text-emerald-400">
          <CheckCircle2 className="w-4.5 h-4.5 text-emerald-400" />
          <span>{successAlert}</span>
        </div>
      )}
      {errorAlert && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-red-950/40 border border-red-500/20 text-red-400">
          <AlertCircle className="w-4.5 h-4.5 text-red-400" />
          <span>{errorAlert}</span>
        </div>
      )}

      {/* Contact & Helpline Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        
        {/* Contact Support desk card */}
        <div className="glass-panel rounded-3xl p-6 flex flex-col gap-4">
          <span className="text-xs uppercase font-mono tracking-widest text-emerald-400 font-bold border-b border-emerald-950/20 pb-2.5 flex items-center gap-1.5">
            <Phone className="w-4 h-4" /> {t('help.cardTitle')}
          </span>

          <div className="flex flex-col gap-3 font-normal text-slate-300">
            <div className="flex items-start gap-2.5">
              <Phone className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>Customer Care: +91 1800-123-4567</span>
            </div>
            <div className="flex items-start gap-2.5">
              <MessageSquare className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>WhatsApp Support: +91 98765-43210</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>Email: support@agrisaarthi.ai</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>Support Hours: Monday – Saturday, 9:00 AM – 6:00 PM</span>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>Address: AgriSaarthi AI Support Center, Kerala, India</span>
            </div>
          </div>
        </div>

        {/* Highlighted Emergency Helpline info card */}
        <div className="glass-panel rounded-3xl p-6 border-2 border-amber-500/25 flex flex-col gap-4">
          <span className="text-xs uppercase font-mono tracking-widest text-amber-400 font-bold border-b border-amber-500/10 pb-2.5 flex items-center gap-1.5">
            <AlertOctagon className="w-4 h-4 text-amber-400" /> {t('help.emergency')}
          </span>

          <div className="flex flex-col gap-3.5">
            <div className="flex flex-col">
              <span className="text-[10px] uppercase font-mono text-slate-500">Toll-Free Helpline</span>
              <span className="text-lg font-extrabold text-amber-400 font-mono mt-0.5">1800-180-1551</span>
            </div>

            <div className="border-t border-emerald-950/15 pt-3 flex flex-col gap-1">
              <strong className="text-slate-200">🌱 Kerala Agriculture Department</strong>
              <span className="text-[11px] font-medium text-slate-400 leading-normal">Emergency Farming & Crop Protection Assistance</span>
            </div>
          </div>
        </div>

      </div>

      {/* Guide Cards Grid */}
      <div className="flex flex-col gap-4">
        <span className="text-xs uppercase font-mono tracking-widest text-emerald-400 font-bold">
          {t('help.quickHelp')} ({filteredGuides.length})
        </span>
        
        {filteredGuides.length === 0 ? (
          <div className="text-center py-6 text-slate-500">No help guides match your query.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredGuides.map((g, idx) => (
              <div key={idx} className="glass-panel rounded-2xl p-5 flex flex-col gap-3 hover:border-emerald-500/20 transition group justify-between">
                <div className="flex flex-col gap-2">
                  <h4 className="text-slate-100 font-bold group-hover:text-emerald-400 transition">{t(`help.${g.titleKey}`)}</h4>
                  <p className="text-slate-400 text-[11px] leading-normal font-semibold font-normal">{t(`help.${g.descKey}`)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveGuideKey(g.key)}
                  className="text-[10px] font-mono font-bold tracking-wider text-emerald-400 hover:text-emerald-300 flex items-center gap-1.5 mt-2 cursor-pointer w-fit"
                >
                  <span>LEARN MORE</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FAQs (Left) and Contact Form (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* FAQs Accordion (span 7) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <span className="text-xs uppercase font-mono tracking-widest text-emerald-400 font-bold border-b border-emerald-950/20 pb-3">
            {t('help.faq')} ({filteredFaqs.length})
          </span>

          {filteredFaqs.length === 0 ? (
            <div className="text-center py-6 text-slate-500">No FAQs match your search query.</div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {filteredFaqs.map((faq, idx) => {
                const active = activeFaq === idx;
                return (
                  <div key={idx} className="rounded-2xl border border-slate-900 overflow-hidden bg-slate-950/50">
                    <button
                      type="button"
                      onClick={() => toggleFaq(idx)}
                      className="w-full text-left p-4 font-bold text-slate-100 flex items-center justify-between hover:bg-emerald-950/10 transition cursor-pointer select-none"
                    >
                      <span>{faq.q}</span>
                      <span className="text-emerald-400 text-lg font-mono leading-none">{active ? '−' : '+'}</span>
                    </button>
                    {active && (
                      <div className="p-4 border-t border-slate-900 bg-slate-950 text-slate-300 leading-relaxed font-normal animate-fade-in">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Contact Form (span 5) */}
        <div id="support-ticket-form" className="lg:col-span-5 glass-panel rounded-3xl p-6 flex flex-col gap-4">
          <span className="text-xs uppercase font-mono tracking-widest text-emerald-400 font-bold border-b border-emerald-950/20 pb-3">
            {t('help.formTitle')}
          </span>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4 font-semibold text-xs">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] uppercase font-mono text-slate-500 font-bold required-lbl">{t('help.nameLbl')}</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Hari Prasad"
                className="w-full p-2.5 rounded-xl input-field text-slate-200"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] uppercase font-mono text-slate-500 font-bold required-lbl">{t('help.emailLbl')}</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hari.prasad@example.com"
                className="w-full p-2.5 rounded-xl input-field text-slate-200"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] uppercase font-mono text-slate-500 font-bold required-lbl">{t('help.phoneLbl')}</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className="w-full p-2.5 rounded-xl input-field text-slate-200"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] uppercase font-mono text-slate-500 font-bold required-lbl">{t('help.subjectLbl')}</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject details"
                className="w-full p-2.5 rounded-xl input-field text-slate-200"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] uppercase font-mono text-slate-500 font-bold required-lbl">{t('help.msgLbl')}</label>
              <textarea
                required
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type your support request message here..."
                className="w-full p-2.5 rounded-xl input-field text-slate-200 resize-none"
              />
            </div>

            {/* Buttons */}
            <div className="flex gap-3 justify-end mt-2 pt-2 border-t border-emerald-950/20">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl btn-primary text-slate-100 font-semibold cursor-pointer shadow-[0_0_20px_rgba(16,185,129,0.25)]"
              >
                {t('help.submitBtn')}
              </button>
              
              <button
                type="button"
                onClick={handleReset}
                className="px-5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 transition cursor-pointer flex items-center gap-1"
              >
                <RefreshCw className="w-4 h-4" />
                <span>{t('help.resetBtn')}</span>
              </button>
            </div>

          </form>
        </div>

      </div>

    </div>
  );
}
