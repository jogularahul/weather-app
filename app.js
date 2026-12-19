const form = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const searchResults = document.getElementById("status");

const weatherSection = document.getElementById("weather");
const cityName = document.getElementById("city-name");
const temp = document.getElementById("temp");
const condition = document.getElementById("condition");
const humidity = document.getElementById("humidity");
const wind = document.getElementById("wind");
const weatherIcon = document.getElementById("weather-icon");
const forecast = document.getElementById("forecast");
const unitToggle = document.getElementById("unit-toggle");

let unit = "C";
let lastData = null;

function getCondition(code) {
  if (code === 0) return "Clear sky";
  if (code <= 3) return "Partly cloudy";
  if (code <= 48) return "Foggy";
  if (code <= 67) return "Rainy";
  if (code <= 77) return "Snowy";
  if (code <= 82) return "Rain showers";
  if (code <= 86) return "Snow showers";
  return "Thunderstorm";
}

function getWeatherIcon(code) {
  if (code === 0) return "☀";
  if (code <= 3) return "⛅";
  if (code <= 48) return "🌫";
  if (code <= 67) return "🌧";
  if (code <= 77) return "❄";
  if (code <= 82) return "🌦";
  if (code <= 86) return "🌨";
  return "⛈";
}

function formatTemp(celsius) {
  if (unit === "F") {
    return `${Math.round((celsius * 9) / 5 + 32)}°F`;
  }
  return `${celsius}°C`;
}

function formatDay(dateString, index) {
  if (index === 0) return "Today";
  const date = new Date(`${dateString}T12:00:00`);
  return new Intl.DateTimeFormat("en", { weekday: "short" }).format(date);
}

async function getWeather(city) {
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`;
  const geoResponse = await fetch(geoUrl);
  const geoData = await geoResponse.json();

  if (!geoData.results?.length) {
    throw new Error("City not found");
  }

  const { latitude, longitude, name, country } = geoData.results[0];

  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
    `&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;
  const weatherResponse = await fetch(weatherUrl);
  const weatherData = await weatherResponse.json();

  if (!weatherResponse.ok || !weatherData.current || !weatherData.daily) {
    throw new Error("Weather data is unavailable");
  }

  return { name, country, current: weatherData.current, daily: weatherData.daily };
}

function setBackground(temperature, code) {
  let bgClass = "bg-mild";

  if (code >= 95) {
    bgClass = "bg-storm";
  } else if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    bgClass = "bg-snow";
  } else if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    bgClass = "bg-rainy";
  } else if (temperature >= 35) {
    bgClass = "bg-hot";
  } else if (temperature >= 25) {
    bgClass = "bg-warm";
  } else if (temperature >= 15) {
    bgClass = "bg-mild";
  } else {
    bgClass = "bg-cold";
  }

  document.body.className = bgClass;
}

function showWeather(data) {
  cityName.textContent = `${data.name}, ${data.country}`;
  temp.textContent = formatTemp(data.current.temperature_2m);
  condition.textContent = getCondition(data.current.weather_code);
  humidity.textContent = `${data.current.relative_humidity_2m}%`;
  wind.textContent = `${data.current.wind_speed_10m} km/h`;
  weatherIcon.textContent = getWeatherIcon(data.current.weather_code);

  forecast.innerHTML = "";
  for (let i = 0; i < data.daily.time.length; i++) {
    const day = document.createElement("article");
    day.className = "forecast-day";
    day.innerHTML = `
      <span class="forecast-day-name">${formatDay(data.daily.time[i], i)}</span>
      <span class="forecast-icon" aria-hidden="true">${getWeatherIcon(data.daily.weather_code[i])}</span>
      <span class="forecast-condition">${getCondition(data.daily.weather_code[i])}</span>
      <span class="forecast-temp">
        <strong>${formatTemp(data.daily.temperature_2m_max[i])}</strong>
        <span>${formatTemp(data.daily.temperature_2m_min[i])}</span>
      </span>
    `;
    forecast.appendChild(day);
  }
  setBackground(data.current.temperature_2m, data.current.weather_code);
}

form.addEventListener("submit", async function (event) {
  event.preventDefault();
  const city = cityInput.value.trim();

  searchResults.textContent = "Finding your forecast...";
  searchResults.className = "loading";
  weatherSection.hidden = true;

  try {
    const data = await getWeather(city);

    lastData = data;
    showWeather(data);
    localStorage.setItem("lastCity", city);

    searchResults.textContent = "";
    searchResults.className = "";
    weatherSection.hidden = false;
  } catch (error) {
    searchResults.textContent = error.message;
    searchResults.className = "error";
  }
});

unitToggle.addEventListener("click", function () {
  unit = unit === "C" ? "F" : "C";
  unitToggle.textContent = unit === "C" ? "°F" : "°C";
  unitToggle.setAttribute("aria-label", `Switch to degrees ${unit === "C" ? "Fahrenheit" : "Celsius"}`);
  if (lastData) {
    showWeather(lastData);
  }
});
const savedCity = localStorage.getItem("lastCity");
if (savedCity) {
  cityInput.value = savedCity;
  form.requestSubmit();
}