class RecommendationEngine:
  def get_recommendation(self, crop, soil_ph):
    crop_name = crop.lower()
    ph = float(soil_ph)

    soil_status = "Neutral"
    soil_action = "Soil pH is in the optimal range. Continue regular composting."

    if ph < 5.5:
      soil_status = "Highly Acidic"
      soil_action = "Apply Lime or Dolomite (approx. 100 - 150 kg per acre) to neutralize acidity. Incorporate organic matter to buffer the pH."
    elif ph < 6.5:
      soil_status = "Slightly Acidic"
      soil_action = "Apply wood ash or small amounts of dolomite to raise pH. Soil health is generally suitable for acid-tolerant crops like Pineapple."
    elif ph > 7.8:
      soil_status = "Alkaline"
      soil_action = "Apply Gypsum (approx. 200 kg per acre) or elemental sulfur. Use ammonium-based fertilizers to help lower pH over time."

    fertilizer_schedule = "General NPK (15:15:15) application."
    
    if "coconut" in crop_name:
      fertilizer_schedule = "Apply 500g Nitrogen, 320g Phosphorus, and 1200g Potash per tree annually. Distribute in split doses (pre-monsoon and post-monsoon). Add 50kg organic manure per tree."
    elif "banana" in crop_name:
      fertilizer_schedule = "Apply 200g Nitrogen, 200g Phosphorus, and 400g Potash per plant in 4 split applications starting from 30 days after planting. Add neem cake at 250g per pit."
    elif "paddy" in crop_name or "rice" in crop_name:
      fertilizer_schedule = "Apply N:P:K at 36:18:18 kg/acre. Apply 50% Nitrogen and full Phosphorus at sowing/transplanting, and top-dress remaining Nitrogen in two equal splits at tillering and panicle initiation."
    elif "rubber" in crop_name:
      fertilizer_schedule = "Apply NPK 10:10:15 mixture @ 450g per plant per year. Apply in two splits when soil moisture is available."

    return {
      "crop": crop,
      "soilPH": ph,
      "soilStatus": soil_status,
      "soilAction": soil_action,
      "fertilizerSchedule": fertilizer_schedule
    }

recommendation_engine = RecommendationEngine()
