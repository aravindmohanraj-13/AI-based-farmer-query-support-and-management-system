import numpy as np
from sklearn.tree import DecisionTreeClassifier, DecisionTreeRegressor

class MLPredictor:
  def __init__(self):
    self._train_models()

  def _train_models(self):
    """
    Synthesizes agricultural parameters training data and fits scikit-learn models:
    Features: [Temperature (C), Humidity (%), Rainfall (mm), Soil pH]
    """
    print("[INFO] Training Scikit-Learn models for AgriSaarthi ML module...")

    
    # 1. Synthetic training features (200 records)
    # Temp range: 15-40, Humidity: 50-100, Rainfall: 50-350, pH: 4.5-8.5
    np.random.seed(42)
    X = np.random.rand(200, 4)
    X[:, 0] = X[:, 0] * 25 + 15  # Temp: 15 to 40
    X[:, 1] = X[:, 1] * 50 + 50  # Humidity: 50 to 100
    X[:, 2] = X[:, 2] * 300 + 50 # Rainfall: 50 to 350
    X[:, 3] = X[:, 3] * 4 + 4.5  # pH: 4.5 to 8.5

    # 2. Target 1: Disease Risk Class (0=Low, 1=Medium, 2=High)
    # Risk increases with high humidity (>80%), high rain, and acidic soil
    y_disease = []
    for row in X:
      temp, hum, rain, ph = row
      score = 0
      if hum > 80: score += 2
      if rain > 200: score += 2
      if ph < 5.5 or ph > 7.5: score += 1
      if temp > 30: score += 1
      
      if score >= 4:
        y_disease.append(2) # High
      elif score >= 2:
        y_disease.append(1) # Medium
      else:
        y_disease.append(0) # Low
    y_disease = np.array(y_disease)

    # 3. Target 2: Yield tons/hectare (Regressor)
    # Ideal conditions: Temp 22-28, Hum 60-80, Rain 120-200, pH 6.0-7.0
    y_yield = []
    for row in X:
      temp, hum, rain, ph = row
      base_yield = 12.0
      # Penalize deviations
      base_yield -= abs(temp - 25) * 0.2
      base_yield -= abs(hum - 70) * 0.1
      base_yield -= abs(rain - 160) * 0.02
      base_yield -= abs(ph - 6.5) * 1.5
      y_yield.append(max(2.0, base_yield))
    y_yield = np.array(y_yield)

    # 4. Target 3: Pest outbreak risk class (0=No, 1=Yes)
    # Warm, humid conditions trigger pest swarms
    y_pest = []
    for row in X:
      temp, hum, rain, ph = row
      if temp > 28 and hum > 75:
        y_pest.append(1)
      else:
        y_pest.append(0)
    y_pest = np.array(y_pest)

    # Fit estimators
    self.disease_model = DecisionTreeClassifier(max_depth=4, random_state=42)
    self.disease_model.fit(X, y_disease)

    self.yield_model = DecisionTreeRegressor(max_depth=4, random_state=42)
    self.yield_model.fit(X, y_yield)

    self.pest_model = DecisionTreeClassifier(max_depth=4, random_state=42)
    self.pest_model.fit(X, y_pest)

    print("[SUCCESS] Model training complete.")


  def predict(self, crop, district, temp, humidity, rain, soil_ph):
    features = np.array([[float(temp), float(humidity), float(rain), float(soil_ph)]])
    
    # Run predictions
    disease_class = int(self.disease_model.predict(features)[0])
    predicted_yield = float(self.yield_model.predict(features)[0])
    pest_class = int(self.pest_model.predict(features)[0])

    # Map outputs
    risk_labels = ["Low Risk (15-30%)", "Medium Risk (45-60%)", "High Risk (80-95%)"]
    disease_risk = risk_labels[disease_class]
    
    pest_labels = ["Low Outbreak Chance (<10%)", "High Outbreak Warning (75%+)"]
    pest_risk = pest_labels[pest_class]

    # Crop specific recommendations
    sprays = {
      "banana": "Pseudomonas fluorescens (organic) or Copper Oxychloride for Leaf Spot",
      "coconut": "Bordeaux Mixture (1%) for Bud Rot or Neem cake mix for Rhinoceros beetle",
      "paddy": "Tricyclazole (75 WP) @ 2g/L for Rice Blast",
      "rubber": "Boardeaux mixture (1%) for leaf fall disease"
    }
    
    crop_lower = crop.lower()
    suggested_spray = sprays.get(crop_lower, "Apply neem oil emulsion (2%) as a general preventive measure.")

    # Price estimation based on crop
    prices = {
      "coconut": "₹38 - 42 / kg",
      "banana": "₹45 - 50 / kg",
      "paddy": "₹26 - 28 / kg",
      "rubber": "₹160 - 180 / kg"
    }
    market_price = prices.get(crop_lower, "₹40 - 60 / kg")

    return {
      "crop": crop,
      "district": district,
      "diseaseRisk": disease_risk,
      "pestRisk": pest_risk,
      "yieldPrediction": f"{predicted_yield:.2f} tons/hectare",
      "marketPrice": market_price,
      "suggestedSpray": suggested_spray
    }

ml_predictor = MLPredictor()
