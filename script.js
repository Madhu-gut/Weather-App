// Open-Meteo API - Free, no API key required!
// Demo mode data for fallback
const demoData = {
    current: {
        name: "New York",
        sys: { country: "US" },
        weather: [{ description: "clear sky", icon: "01d" }],
        main: { temp: 22, humidity: 65, feels_like: 20, temp_min: 18, temp_max: 25 },
        wind: { speed: 3.5 },
        visibility: 10000,
        clouds: { all: 0 }
    },
    forecast: {
        list: [
            { dt: 1705320000, dt_txt: "2024-01-15 12:00:00", weather: [{ description: "few clouds", icon: "02d" }], main: { temp: 20, humidity: 60 } },
            { dt: 1705406400, dt_txt: "2024-01-16 12:00:00", weather: [{ description: "scattered clouds", icon: "03d" }], main: { temp: 18, humidity: 65 } },
            { dt: 1705492800, dt_txt: "2024-01-17 12:00:00", weather: [{ description: "light rain", icon: "10d" }], main: { temp: 15, humidity: 80 } },
            { dt: 1705579200, dt_txt: "2024-01-18 12:00:00", weather: [{ description: "clear sky", icon: "01d" }], main: { temp: 21, humidity: 55 } },
            { dt: 1705665600, dt_txt: "2024-01-19 12:00:00", weather: [{ description: "partly cloudy", icon: "04d" }], main: { temp: 19, humidity: 70 } }
        ]
    }
};

// Open-Meteo uses WMO codes for weather conditions
const weatherCodes = {
    0: { description: "clear sky", icon: "01d" },
    1: { description: "mainly clear", icon: "01d" },
    2: { description: "partly cloudy", icon: "02d" },
    3: { description: "overcast", icon: "04d" },
    45: { description: "fog", icon: "50d" },
    48: { description: "depositing rime fog", icon: "50d" },
    51: { description: "light drizzle", icon: "09d" },
    53: { description: "moderate drizzle", icon: "09d" },
    55: { description: "dense drizzle", icon: "09d" },
    61: { description: "slight rain", icon: "10d" },
    63: { description: "moderate rain", icon: "10d" },
    65: { description: "heavy rain", icon: "10d" },
    71: { description: "slight snow", icon: "13d" },
    73: { description: "moderate snow", icon: "13d" },
    75: { description: "heavy snow", icon: "13d" },
    77: { description: "snow grains", icon: "13d" },
    80: { description: "slight rain showers", icon: "09d" },
    81: { description: "moderate rain showers", icon: "09d" },
    82: { description: "violent rain showers", icon: "09d" },
    85: { description: "slight snow showers", icon: "13d" },
    86: { description: "heavy snow showers", icon: "13d" },
    95: { description: "thunderstorm", icon: "11d" },
    96: { description: "thunderstorm with hail", icon: "11d" },
    99: { description: "thunderstorm with heavy hail", icon: "11d" }
};

// Show loading state with animation
function showLoading() {
    const loadingHTML = `
        <div class="loading">
            <div class="loading-spinner"></div>
            <p>Loading weather data...</p>
        </div>
    `;
    document.getElementById("currentWeather").innerHTML = loadingHTML;
    document.getElementById("forecast").innerHTML = loadingHTML;
}

// Show error message
function showError(message) {
    const errorHTML = `<div class="error-message">${message}</div>`;
    document.getElementById("currentWeather").innerHTML = errorHTML;
    document.getElementById("forecast").innerHTML = "";
}

// Fetch weather by city name using Open-Meteo Geocoding API
async function getWeatherByCity() {
    const city = document.getElementById("cityInput").value.trim();
    if (!city) {
        showError("Please enter a city name");
        return;
    }
    fetchWeatherByCity(city);
}

// Fetch weather by city name
async function fetchWeatherByCity(cityName) {
    showLoading();
    
    try {
        // First, get coordinates from city name using Open-Meteo Geocoding API
        const geoURL = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`;
        const geoResponse = await fetch(geoURL);
        
        if (!geoResponse.ok) {
            throw new Error("Failed to find city");
        }
        
        const geoData = await geoResponse.json();
        
        if (!geoData.results || geoData.results.length === 0) {
            showError("City not found. Please try another city.");
            return;
        }
        
        const location = geoData.results[0];
        const { latitude, longitude } = location;
        
        // Now fetch weather using Open-Meteo API
        await fetchWeatherByCoordinates(latitude, longitude, location.name, location.country_code);
        
    } catch (error) {
        console.error("Error fetching weather:", error);
        showError("Error: " + error.message + ". Using demo data.");
        await new Promise(resolve => setTimeout(resolve, 500));
        displayCurrent(demoData.current);
        displayForecast(demoData.forecast);
    }
}

// Fetch weather by coordinates
async function fetchWeatherByCoordinates(latitude, longitude, cityName, countryCode) {
    try {
        const weatherURL = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,visibility,cloud_cover&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;
        
        const response = await fetch(weatherURL);
        
        if (!response.ok) {
            throw new Error("Failed to fetch weather data");
        }
        
        const data = await response.json();
        
        // Convert Open-Meteo format to our display format
        const currentWeather = {
            name: cityName,
            sys: { country: countryCode },
            weather: [weatherCodes[data.current.weather_code] || { description: "unknown", icon: "01d" }],
            main: { 
                temp: Math.round(data.current.temperature_2m), 
                humidity: data.current.relative_humidity_2m,
                feels_like: Math.round(data.current.apparent_temperature),
                temp_min: Math.round(data.daily.temperature_2m_min[0]),
                temp_max: Math.round(data.daily.temperature_2m_max[0])
            },
            wind: { speed: data.current.wind_speed_10m },
            visibility: data.current.visibility || 10000,
            clouds: { all: data.current.cloud_cover || 0 }
        };
        
        // Convert forecast data
        const forecastData = {
            list: []
        };
        
        for (let i = 0; i < 5; i++) {
            forecastData.list.push({
                dt: Math.floor(new Date(data.daily.time[i]).getTime() / 1000),
                dt_txt: data.daily.time[i] + " 12:00:00",
                weather: [weatherCodes[data.daily.weather_code[i]] || { description: "unknown", icon: "01d" }],
                main: { 
                    temp: Math.round(data.daily.temperature_2m_max[i]),
                    humidity: 50
                }
            });
        }
        
        displayCurrent(currentWeather);
        displayForecast(forecastData);
        
    } catch (error) {
        console.error("Error fetching weather:", error);
        showError("Error: " + error.message);
        displayCurrent(demoData.current);
        displayForecast(demoData.forecast);
    }
}

// Fetch weather by current location
function getLocationWeather() {
    if (!navigator.geolocation) {
        showError("Geolocation is not supported by your browser");
        return;
    }
    
    showLoading();
    navigator.geolocation.getCurrentPosition(
        position => {
            const { latitude, longitude } = position.coords;
            fetchCityName(latitude, longitude);
        },
        error => {
            let errorMessage = "Unable to get location. ";
            switch(error.code) {
                case error.PERMISSION_DENIED:
                    errorMessage += "Please enable location access.";
                    break;
                case error.POSITION_UNAVAILABLE:
                    errorMessage += "Location information is unavailable.";
                    break;
                case error.TIMEOUT:
                    errorMessage += "Location request timed out.";
                    break;
                default:
                    errorMessage += "Please enable location access.";
            }
            showError(errorMessage);
        }
    );
}

// Reverse geocoding to get city name from coordinates
async function fetchCityName(latitude, longitude) {
    try {
        const geoURL = `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`;
        const response = await fetch(geoURL);
        const data = await response.json();
        
        const cityName = data.address.city || data.address.town || data.address.village || data.address.county || "Unknown";
        const countryCode = data.address.country_code ? data.address.country_code.toUpperCase() : "XX";
        
        await fetchWeatherByCoordinates(latitude, longitude, cityName, countryCode);
    } catch (error) {
        console.error("Error getting city name:", error);
        await fetchWeatherByCoordinates(latitude, longitude, "Current Location", "XX");
    }
}

// Display Current Weather with enhanced UI
function displayCurrent(data) {
    const weatherIcon = data.weather[0].icon;
    const iconUrl = `https://openweathermap.org/img/wn/${weatherIcon}@2x.png`;
    const description = data.weather[0].description;
    const temp = Math.round(data.main.temp);
    const feelsLike = Math.round(data.main.feels_like);
    const humidity = data.main.humidity;
    const windSpeed = data.wind.speed;
    const visibility = data.visibility ? (data.visibility / 1000).toFixed(1) : "N/A";
    const cloudiness = data.clouds ? data.clouds.all : 0;

    const html = `
        <h2>📍 ${data.name}, ${data.sys.country}</h2>
        <img src="${iconUrl}" alt="${description}" class="weather-icon">
        <h3>${temp}°C</h3>
        <p class="description">${capitalizeFirst(description)}</p>
        <div class="weather-details">
            <p>🌡️ Feels like: ${feelsLike}°C</p>
            <p>💧 Humidity: ${humidity}%</p>
            <p>💨 Wind: ${windSpeed} m/s</p>
            <p>👁️ Visibility: ${visibility} km</p>
            <p>☁️ Clouds: ${cloudiness}%</p>
        </div>
    `;
    document.getElementById("currentWeather").innerHTML = html;
}

// Display 5 Day Forecast
function displayForecast(data) {
    const forecastDiv = document.getElementById("forecast");
    forecastDiv.innerHTML = "";

    const daily = data.list.filter(item => item.dt_txt.includes("12:00:00"));

    if (daily.length === 0) {
        const seenDates = new Set();
        for (const item of data.list) {
            const date = item.dt_txt.split(" ")[0];
            if (!seenDates.has(date)) {
                seenDates.add(date);
                daily.push(item);
            }
            if (daily.length >= 5) break;
        }
    }

    daily.forEach((day) => {
        const date = new Date(day.dt * 1000);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const weatherIcon = day.weather[0].icon;
        const iconUrl = `https://openweathermap.org/img/wn/${weatherIcon}.png`;
        const temp = Math.round(day.main.temp);
        const description = day.weather[0].description;
        const humidity = day.main.humidity;

        const card = `
            <div class="forecast-card">
                <h4>${dayName}</h4>
                <p class="date">${dateStr}</p>
                <img src="${iconUrl}" alt="${description}">
                <p class="temp">${temp}°C</p>
                <p class="desc">${capitalizeFirst(description)}</p>
                <p class="humidity">💧 ${humidity}%</p>
            </div>
        `;
        forecastDiv.innerHTML += card;
    });
}

// Helper function to capitalize first letter
function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

// Dark Mode Toggle with persistence
document.getElementById("themeToggle").addEventListener("click", () => {
    document.body.classList.toggle("dark");
    const isDark = document.body.classList.contains("dark");
    localStorage.setItem("weatherAppDarkMode", isDark);
    const btn = document.getElementById("themeToggle");
    btn.textContent = isDark ? "☀️" : "🌙";
});

// Enter key support for search
document.getElementById("cityInput").addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
        getWeatherByCity();
    }
});

// Load demo data on page load
window.addEventListener("load", () => {
    const savedDarkMode = localStorage.getItem("weatherAppDarkMode");
    if (savedDarkMode === "true") {
        document.body.classList.add("dark");
        document.getElementById("themeToggle").textContent = "☀️";
    }
    
    // Show demo data on load
    displayCurrent(demoData.current);
    displayForecast(demoData.forecast);
});

// Add CSS for weather details and loading spinner
const style = document.createElement('style');
style.textContent = `
    .weather-details {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
        gap: 10px;
        margin-top: 15px;
        padding-top: 15px;
        border-top: 1px solid #eee;
    }
    
    body.dark .weather-details {
        border-top-color: #333;
    }
    
    .weather-details p {
        margin: 5px 0;
        font-size: 0.95rem;
    }
    
    .description {
        font-size: 1.2rem !important;
        text-transform: capitalize;
        color: #4facfe !important;
        font-weight: 600;
    }
    
    .weather-icon {
        width: 100px !important;
        height: 100px !important;
    }
    
    .forecast-card .date {
        font-size: 0.8rem;
        color: #888;
    }
    
    .forecast-card .temp {
        font-size: 1.4rem;
        font-weight: 700;
        color: #333;
    }
    
    body.dark .forecast-card .temp {
        color: #fff;
    }
    
    .forecast-card .desc {
        font-size: 0.75rem;
        text-transform: capitalize;
    }
    
    .forecast-card .humidity {
        font-size: 0.8rem;
    }
    
    .loading-spinner {
        width: 50px;
        height: 50px;
        margin: 0 auto 20px;
        border: 4px solid #f3f3f3;
        border-top: 4px solid #4facfe;
        border-radius: 50%;
        animation: spin 1s linear infinite;
    }
    
    @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
    }
    
    .loading p {
        margin: 0;
        font-size: 1rem;
        color: #666;
    }
    
    body.dark .loading p {
        color: #aaa;
    }
`;
document.head.appendChild(style);
