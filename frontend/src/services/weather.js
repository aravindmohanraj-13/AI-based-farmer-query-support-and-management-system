// Weather Service Mock Data per District
const WEATHER_FORECASTS = {
  Kottayam: [
    { day: 'Today', temp: 27, humidity: 88, rainfall: 45, condition: 'Heavy Rain / Monsoon' },
    { day: 'Tomorrow', temp: 28, humidity: 85, rainfall: 30, condition: 'Moderate Showers' },
    { day: 'Day 3', temp: 29, humidity: 82, rainfall: 15, condition: 'Cloudy / Humid' },
    { day: 'Day 4', temp: 30, humidity: 80, rainfall: 10, condition: 'Scattered Showers' },
    { day: 'Day 5', temp: 31, humidity: 78, rainfall: 5, condition: 'Cloudy' }
  ],
  Palakkad: [
    { day: 'Today', temp: 33, humidity: 62, rainfall: 5, condition: 'Warm & Dry' },
    { day: 'Tomorrow', temp: 34, humidity: 60, rainfall: 0, condition: 'Sunny' },
    { day: 'Day 3', temp: 33, humidity: 65, rainfall: 10, condition: 'Passing Clouds' },
    { day: 'Day 4', temp: 32, humidity: 70, rainfall: 25, condition: 'Light Rain' },
    { day: 'Day 5', temp: 31, humidity: 75, rainfall: 20, condition: 'Scattered Showers' }
  ],
  Wayanad: [
    { day: 'Today', temp: 23, humidity: 92, rainfall: 60, condition: 'Monsoon Mist' },
    { day: 'Tomorrow', temp: 22, humidity: 95, rainfall: 80, condition: 'Heavy Downpour' },
    { day: 'Day 3', temp: 24, humidity: 90, rainfall: 40, condition: 'Cool & Rainy' },
    { day: 'Day 4', temp: 25, humidity: 85, rainfall: 20, condition: 'Cloudy Mist' },
    { day: 'Day 5', temp: 25, humidity: 82, rainfall: 15, condition: 'Light Showers' }
  ],
  Idukki: [
    { day: 'Today', temp: 21, humidity: 94, rainfall: 70, condition: 'Heavy Rainfall' },
    { day: 'Tomorrow', temp: 20, humidity: 96, rainfall: 90, condition: 'Torrential Rain' },
    { day: 'Day 3', temp: 22, humidity: 90, rainfall: 50, condition: 'Overcast Rain' },
    { day: 'Day 4', temp: 23, humidity: 88, rainfall: 30, condition: 'Cool & Drizzly' },
    { day: 'Day 5', temp: 24, humidity: 85, rainfall: 10, condition: 'Mist / Fog' }
  ],
  Ernakulam: [
    { day: 'Today', temp: 29, humidity: 80, rainfall: 20, condition: 'Light Showers' },
    { day: 'Tomorrow', temp: 30, humidity: 78, rainfall: 12, condition: 'Partly Cloudy' },
    { day: 'Day 3', temp: 31, humidity: 75, rainfall: 5, condition: 'Sunny Spells' },
    { day: 'Day 4', temp: 31, humidity: 75, rainfall: 2, condition: 'Warm / Clear' },
    { day: 'Day 5', temp: 32, humidity: 72, rainfall: 0, condition: 'Sunny' }
  ],
  Thrissur: [
    { day: 'Today', temp: 30, humidity: 82, rainfall: 35, condition: 'Heavy Showers' },
    { day: 'Tomorrow', temp: 29, humidity: 84, rainfall: 25, condition: 'Rainy' },
    { day: 'Day 3', temp: 31, humidity: 78, rainfall: 15, condition: 'Cloudy' },
    { day: 'Day 4', temp: 32, humidity: 74, rainfall: 8, condition: 'Passing Showers' },
    { day: 'Day 5', temp: 32, humidity: 72, rainfall: 0, condition: 'Sunny' }
  ]
};

export const weatherService = {
  getForecast: (district) => {
    // Default fallback to Kottayam
    return WEATHER_FORECASTS[district] || WEATHER_FORECASTS['Kottayam'];
  },

  evaluateRiskMultiplier: (district, queryText) => {
    const forecast = WEATHER_FORECASTS[district] || WEATHER_FORECASTS['Kottayam'];
    const today = forecast[0];
    const txtLower = queryText.toLowerCase();

    // Check if humidity is high (>80%) and search query contains fungal/rot keywords
    const isHighHumidity = today.humidity > 80;
    const isFungalDisease = txtLower.includes('rot') || txtLower.includes('spot') || 
                            txtLower.includes('blast') || txtLower.includes('wilt') ||
                            txtLower.includes('ചീയൽ') || txtLower.includes('രോഗം') ||
                            txtLower.includes('அழுகல்') || txtLower.includes('కుళ్లు');

    if (isHighHumidity && isFungalDisease) {
      return {
        warning: true,
        riskLevel: 'Elevated Risk (Weather Multiplier: High Humidity)',
        alertMessage: {
          en: `⚠️ High humidity (${today.humidity}%) and rainfall (${today.rainfall}mm) forecasted in ${district} matches fungal keywords. Pathogen risk has been bumped to High. Ensure proper drainage in basins!`,
          ml: `⚠️ ${district}-ൽ ഉയർന്ന ഈർപ്പവും (${today.humidity}%) മഴയും (${today.rainfall}mm) പ്രവചിച്ചിരിക്കുന്നു. ഇത് ഫംഗസ് രോഗസാധ്യത വർദ്ധിപ്പിക്കുന്നു. കൃഷിയിടത്തിൽ നീർവാർച്ച ഉറപ്പാക്കുക!`
        }
      };
    }

    return { warning: false, riskLevel: 'Normal' };
  }
};
