
const API_KEY = 'fd85df546d6a4a4f37b7035ffa798c9c';
let unit = 'metric';
let lastCity = '';
let lastData = null;
let suggestTimer = null;

const cityInput    = document.getElementById('cityInput');
const searchBtn    = document.getElementById('searchBtn');
const geoBtn       = document.getElementById('geoBtn');
const mainOutput   = document.getElementById('mainOutput');
const forecastOut  = document.getElementById('forecastOutput');
const hourlyOut    = document.getElementById('hourlyOutput');
const bgLayer      = document.getElementById('bgLayer');
const bgOverlay    = document.getElementById('bgOverlay');
const particlesCt  = document.getElementById('particles');
const suggestBox   = document.getElementById('suggestions');

document.querySelectorAll('.unit-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.unit-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    unit = btn.dataset.unit;
    if (lastCity) fetchWeather(lastCity);
  });
});

searchBtn.addEventListener('click', () => doSearch());
cityInput.addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(); });
cityInput.addEventListener('input', () => {
  clearTimeout(suggestTimer);
  const val = cityInput.value.trim();
  if (val.length < 2) { hideSuggestions(); return; }
  suggestTimer = setTimeout(() => fetchSuggestions(val), 350);
});
document.addEventListener('click', e => {
  if (!e.target.closest('.search-wrap')) hideSuggestions();
});

function doSearch() {
  const city = cityInput.value.trim();
  if (!city) return;
  hideSuggestions();
  fetchWeather(city);
}

geoBtn.addEventListener('click', () => {
  if (!navigator.geolocation) return alert('Geolocation not supported.');
  showLoading();
  navigator.geolocation.getCurrentPosition(
    pos => fetchByCoords(pos.coords.latitude, pos.coords.longitude),
    ()  => showError('Location access denied.')
  );
});

async function fetchSuggestions(q) {
  try {
    const res = await fetch(
      `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(q)}&limit=5&appid=${API_KEY}`
    );
    const data = await res.json();
    if (!data.length) { hideSuggestions(); return; }
    renderSuggestions(data);
  } catch { hideSuggestions(); }
}

function renderSuggestions(cities) {
  suggestBox.innerHTML = '';
  cities.forEach(c => {
    const el = document.createElement('div');
    el.className = 'suggestion-item';
    el.innerHTML = `<div>${c.name}${c.state ? ', ' + c.state : ''}</div><div class="sub">${c.country}</div>`;
    el.addEventListener('click', () => {
      cityInput.value = c.name;
      hideSuggestions();
      fetchByCoords(c.lat, c.lon);
    });
    suggestBox.appendChild(el);
  });
  suggestBox.classList.add('show');
}

function hideSuggestions() {
  suggestBox.classList.remove('show');
  suggestBox.innerHTML = '';
}

async function fetchWeather(city) {
  lastCity = city;
  showLoading();
  try {
    const [current, forecast] = await Promise.all([
      apiFetch(`https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=${unit}`),
      apiFetch(`https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=${unit}&cnt=40`)
    ]);
    lastData = { current, forecast };
    render(current, forecast);
  } catch (e) {
    showError(e.message);
  }
}

async function fetchByCoords(lat, lon) {
  showLoading();
  try {
    const [current, forecast] = await Promise.all([
      apiFetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${unit}`),
      apiFetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${unit}&cnt=40`)
    ]);
    cityInput.value = current.name;
    lastCity = current.name;
    lastData = { current, forecast };
    render(current, forecast);
  } catch (e) {
    showError(e.message);
  }
}

async function apiFetch(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(res.status === 404 ? 'City not found.' : `API error ${res.status}.`);
  return res.json();
}

function render(current, forecast) {
  updateTheme(current);
  renderMain(current);
  renderForecast(forecast);
  renderHourly(forecast);
}

// ── Dynamic background + theme ────────────────────────────────
const TEMP_THEMES = [
  { max: 0,   cls: 'theme-freezing',  img: 'https://images.unsplash.com/photo-1516912481808-3406841bd33c?w=1600&q=80', overlay: 'rgba(5,10,30,0.55)' },
  { max: 5,   cls: 'theme-cold',      img: 'https://images.unsplash.com/photo-1491002052546-bf38f186af56?w=1600&q=80', overlay: 'rgba(5,15,35,0.5)' },
  { max: 13,  cls: 'theme-cool',      img: 'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=1600&q=80', overlay: 'rgba(8,20,40,0.5)' },
  { max: 20,  cls: 'theme-mild',      img: 'https://images.unsplash.com/photo-1504701954957-2010ec3bcec1?w=1600&q=80', overlay: 'rgba(5,20,10,0.45)' },
  { max: 28,  cls: 'theme-warm',      img: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1600&q=80', overlay: 'rgba(20,15,0,0.4)' },
  { max: 35,  cls: 'theme-hot',       img: 'https://images.unsplash.com/photo-1504701954957-2010ec3bcec1?w=1600&q=80', overlay: 'rgba(40,10,0,0.45)' },
  { max: 99,  cls: 'theme-scorching', img: 'https://images.unsplash.com/photo-1473186505569-9c61870c11f9?w=1600&q=80', overlay: 'rgba(60,5,0,0.5)' },
];

const WEATHER_BG = {
  Thunderstorm: { img: 'https://images.unsplash.com/photo-1605727216801-e27ce1d0cc28?w=1600&q=80', overlay: 'rgba(5,5,20,0.65)' },
  Drizzle:      { img: 'https://images.unsplash.com/photo-1519692933481-e162a57d6721?w=1600&q=80', overlay: 'rgba(10,15,30,0.6)' },
  Rain:         { img: 'https://images.unsplash.com/photo-1428592953211-077101b2021b?w=1600&q=80', overlay: 'rgba(5,10,25,0.6)' },
  Snow:         { img: 'https://images.unsplash.com/photo-1516912481808-3406841bd33c?w=1600&q=80', overlay: 'rgba(10,20,40,0.5)' },
  Mist:         { img: 'https://images.unsplash.com/photo-1502481851512-e9e2529bfbf9?w=1600&q=80', overlay: 'rgba(15,20,30,0.55)' },
  Fog:          { img: 'https://images.unsplash.com/photo-1502481851512-e9e2529bfbf9?w=1600&q=80', overlay: 'rgba(15,20,30,0.55)' },
  Clear:        null,
  Clouds:       { img: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1600&q=80', overlay: 'rgba(10,15,30,0.5)' },
};

function updateTheme(d) {
  const temp    = d.main.temp;
  const condMain = d.weather[0].main;

  // Remove old theme classes
  document.body.className = '';

  // Temperature-based theme class
  const tTheme = TEMP_THEMES.find(t => temp < t.max) || TEMP_THEMES[TEMP_THEMES.length - 1];
  document.body.classList.add(tTheme.cls);

  // Background: prefer weather condition, fallback to temp
  let bg = WEATHER_BG[condMain] || null;
  if (!bg || condMain === 'Clear') bg = tTheme;

  bgLayer.style.backgroundImage = `url('${bg.img}')`;
  bgOverlay.style.background    = `linear-gradient(135deg, ${bg.overlay}, rgba(0,0,0,0.3))`;

  // Particles based on condition
  spawnParticles(condMain, d.weather[0].id);
}

// ── Particle Effects ─────────────────────────────────────────
function spawnParticles(condition, id) {
  particlesCt.innerHTML = '';
  if (id >= 200 && id < 300) spawnRain(50, true);   // Thunderstorm
  else if (id >= 300 && id < 600) spawnRain(60);    // Drizzle/Rain
  else if (id >= 600 && id < 700) spawnSnow(40);    // Snow
  else if (id === 800) spawnSunBubbles();            // Clear
  // Clouds/mist: no particles
}

function spawnRain(count, heavy = false) {
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.className = 'raindrop';
    el.style.cssText = `
      left: ${Math.random() * 100}%;
      height: ${heavy ? 18 + Math.random() * 20 : 12 + Math.random() * 14}px;
      animation-duration: ${0.5 + Math.random() * 0.6}s;
      animation-delay: ${Math.random() * 2}s;
      opacity: ${0.4 + Math.random() * 0.4};
    `;
    particlesCt.appendChild(el);
  }
}

function spawnSnow(count) {
  const flakes = ['❄', '❅', '❆', '·', '•'];
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.className = 'snowflake';
    el.textContent = flakes[Math.floor(Math.random() * flakes.length)];
    el.style.cssText = `
      left: ${Math.random() * 100}%;
      font-size: ${8 + Math.random() * 16}px;
      --drift: ${(Math.random() - 0.5) * 120}px;
      animation-duration: ${4 + Math.random() * 6}s;
      animation-delay: ${Math.random() * 5}s;
    `;
    particlesCt.appendChild(el);
  }
}

function spawnSunBubbles() {
  for (let i = 0; i < 15; i++) {
    const el = document.createElement('div');
    el.className = 'particle';
    const size = 4 + Math.random() * 8;
    el.style.cssText = `
      left: ${Math.random() * 100}%;
      width: ${size}px;
      height: ${size}px;
      background: rgba(251,191,36,0.4);
      --drift: ${(Math.random() - 0.5) * 60}px;
      animation-duration: ${8 + Math.random() * 10}s;
      animation-delay: ${Math.random() * 8}s;
      box-shadow: 0 0 ${size * 2}px rgba(251,191,36,0.3);
    `;
    particlesCt.appendChild(el);
  }
}

// ── Main Card ─────────────────────────────────────────────────
function renderMain(d) {
  const temp     = Math.round(d.main.temp);
  const feels    = Math.round(d.main.feels_like);
  const high     = Math.round(d.main.temp_max);
  const low      = Math.round(d.main.temp_min);
  const unitSym  = unit === 'metric' ? 'C' : 'F';
  const windUnit = unit === 'metric' ? 'm/s' : 'mph';
  const emoji    = weatherEmoji(d.weather[0].id);
  const sunrise  = fmtTime(d.sys.sunrise, d.timezone);
  const sunset   = fmtTime(d.sys.sunset,  d.timezone);
  const uvEst    = uvEstimate(d.clouds.all, d.weather[0].id);
  const windDir  = degToDir(d.wind.deg);
  const visKm    = (d.visibility / 1000).toFixed(1);
  const now      = localTime(d.timezone);

  mainOutput.innerHTML = `
    <div class="weather-card">
      <div class="card-top">
        <div class="city-info">
          <div class="city-name">${d.name}</div>
          <div class="location-detail">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
            ${d.sys.country} · ${d.coord.lat.toFixed(2)}°, ${d.coord.lon.toFixed(2)}°
          </div>
        </div>
        <div class="local-time">
          <div class="time">${now.time}</div>
          <div>${now.date}</div>
        </div>
      </div>

      <div class="temp-section">
        <div class="temp-main">
          <span class="temp-value">${temp}</span>
          <span class="temp-unit">°${unitSym}</span>
        </div>
        <div class="temp-details">
          <div class="weather-desc">${d.weather[0].description}</div>
          <div class="feels-like">Feels like ${feels}°${unitSym}</div>
          <div class="temp-range">
            <span class="temp-high">↑ ${high}°</span>
            <span class="temp-low">↓ ${low}°</span>
          </div>
        </div>
        <div style="flex:1"></div>
        <div class="weather-emoji">${emoji}</div>
      </div>

      <hr class="divider"/>

      <div class="stats-grid">
        ${statItem('💧', 'Humidity', `${d.main.humidity}%`, humidityLabel(d.main.humidity))}
        ${statItem('🌬️', 'Wind', `${d.wind.speed} ${windUnit}`, windDir)}
        ${statItem('👁️', 'Visibility', `${visKm} km`, visLabel(visKm))}
        ${statItem('🔽', 'Pressure', `${d.main.pressure}`, 'hPa')}
        ${statItem('☁️', 'Cloud Cover', `${d.clouds.all}%`, cloudLabel(d.clouds.all))}
        ${statItem('🌡️', 'Dew Point', `${dewPoint(d.main.temp, d.main.humidity)}°${unitSym}`, 'dew point')}
        ${uvStatItem(uvEst)}
        ${statItem('👁️‍🗨️', 'Condition', d.weather[0].main, `ID ${d.weather[0].id}`)}
      </div>

      <div class="sun-section">
        <div class="sun-item">
          <span class="sun-emoji">🌅</span>
          <div>
            <div class="sun-label">Sunrise</div>
            <div class="sun-time">${sunrise}</div>
          </div>
        </div>
        <div class="sun-item">
          <span class="sun-emoji">🌇</span>
          <div>
            <div class="sun-label">Sunset</div>
            <div class="sun-time">${sunset}</div>
          </div>
        </div>
        <div class="sun-item">
          <span class="sun-emoji">⏱️</span>
          <div>
            <div class="sun-label">Day Length</div>
            <div class="sun-time">${dayLength(d.sys.sunrise, d.sys.sunset)}</div>
          </div>
        </div>
      </div>
    </div>`;
}

function statItem(icon, label, value, sub = '') {
  return `
    <div class="stat-item">
      <div class="stat-icon">${icon}</div>
      <div class="stat-label">${label}</div>
      <div class="stat-value">${value}</div>
      ${sub ? `<div class="stat-sub">${sub}</div>` : ''}
    </div>`;
}

function uvStatItem(uv) {
  const color  = uv <= 2 ? '#34d399' : uv <= 5 ? '#fbbf24' : uv <= 7 ? '#f97316' : '#ef4444';
  const label  = uv <= 2 ? 'Low' : uv <= 5 ? 'Moderate' : uv <= 7 ? 'High' : 'Very High';
  const pct    = Math.min((uv / 11) * 100, 100);
  return `
    <div class="stat-item">
      <div class="stat-icon">☀️</div>
      <div class="stat-label">UV Index (est.)</div>
      <div class="stat-value">${uv} <small style="font-size:0.7rem;color:${color}">${label}</small></div>
      <div class="progress-bar-wrap">
        <div class="progress-bar-bg">
          <div class="progress-bar-fill" style="width:${pct}%;background:${color}"></div>
        </div>
      </div>
    </div>`;
}

// ── 5-day Forecast ────────────────────────────────────────────
function renderForecast(data) {
  const daily = groupByDay(data.list);
  const days  = Object.keys(daily).slice(0, 5);

  let html = `<div class="section-title">5-Day Forecast</div><div class="forecast-grid">`;
  days.forEach((day, i) => {
    const items = daily[day];
    const temps = items.map(x => x.main.temp);
    const high  = Math.round(Math.max(...temps));
    const low   = Math.round(Math.min(...temps));
    const mid   = items[Math.floor(items.length / 2)];
    const emoji = weatherEmoji(mid.weather[0].id);
    const pop   = Math.round(Math.max(...items.map(x => x.pop || 0)) * 100);
    const label = i === 0 ? 'Today' : new Date(day).toLocaleDateString('en', { weekday: 'short' });
    const unitSym = unit === 'metric' ? 'C' : 'F';

    html += `
      <div class="forecast-card" style="animation-delay:${i * 0.07}s">
        <div class="forecast-day">${label}</div>
        <div class="forecast-emoji">${emoji}</div>
        <div class="forecast-desc">${mid.weather[0].description}</div>
        <div class="forecast-temps">
          <span class="forecast-high">${high}°</span>
          <span class="forecast-low">${low}°</span>
        </div>
        ${pop > 10 ? `<div class="forecast-pop">💧 ${pop}%</div>` : ''}
      </div>`;
  });

  html += `</div>`;
  forecastOut.innerHTML = html;
}

// ── Hourly (next 24h) ─────────────────────────────────────────
function renderHourly(data) {
  const hours   = data.list.slice(0, 8);
  const unitSym = unit === 'metric' ? 'C' : 'F';

  let html = `<div class="section-title">Next 24 Hours</div><div class="hourly-scroll">`;
  hours.forEach((h, i) => {
    const time  = new Date(h.dt * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const emoji = weatherEmoji(h.weather[0].id);
    const pop   = Math.round((h.pop || 0) * 100);
    html += `
      <div class="hourly-item" style="animation-delay:${i * 0.05}s">
        <div class="hourly-time">${time}</div>
        <div class="hourly-emoji">${emoji}</div>
        <div class="hourly-temp">${Math.round(h.main.temp)}°${unitSym}</div>
        ${pop > 10 ? `<div class="hourly-pop">💧${pop}%</div>` : ''}
      </div>`;
  });

  html += `</div>`;
  hourlyOut.innerHTML = html;
}

// ── Helpers ───────────────────────────────────────────────────
function weatherEmoji(id) {
  if (id >= 200 && id < 300) return '⛈️';
  if (id >= 300 && id < 400) return '🌦️';
  if (id >= 500 && id < 510) return '🌧️';
  if (id === 511)            return '🌨️';
  if (id >= 511 && id < 600) return '🌧️';
  if (id >= 600 && id < 700) return '❄️';
  if (id >= 700 && id < 800) return '🌫️';
  if (id === 800)            return '☀️';
  if (id === 801)            return '🌤️';
  if (id === 802)            return '⛅';
  if (id <= 804)             return '☁️';
  return '🌡️';
}

function groupByDay(list) {
  return list.reduce((acc, item) => {
    const day = new Date(item.dt * 1000).toISOString().split('T')[0];
    if (!acc[day]) acc[day] = [];
    acc[day].push(item);
    return acc;
  }, {});
}

function fmtTime(unix, tzOffset) {
  const d = new Date((unix + tzOffset) * 1000);
  return d.toUTCString().slice(17, 22);
}

function localTime(tzOffset) {
  const utc  = Date.now() / 1000;
  const d    = new Date((utc + tzOffset) * 1000);
  const time = d.toUTCString().slice(17, 22);
  const date = d.toUTCString().slice(0, 16);
  return { time, date };
}

function dayLength(sunrise, sunset) {
  const mins = Math.round((sunset - sunrise) / 60);
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

function dewPoint(temp, humidity) {
  // Magnus formula approximation
  const a = 17.27, b = 237.7;
  const alpha = ((a * temp) / (b + temp)) + Math.log(humidity / 100);
  return Math.round((b * alpha) / (a - alpha));
}

function degToDir(deg) {
  const dirs = ['N','NE','E','SE','S','SW','W','NW'];
  return dirs[Math.round(deg / 45) % 8];
}

function uvEstimate(clouds, id) {
  let base = 6;
  if (id >= 500 && id < 700) base = 1;
  else if (id >= 300 && id < 500) base = 2;
  else if (id >= 700 && id < 800) base = 1;
  else if (id === 800) base = 8;
  else if (id <= 804) base = Math.max(1, 6 - Math.floor(clouds / 20));
  return Math.max(0, Math.min(11, Math.round(base - (clouds / 100) * 3)));
}

function humidityLabel(h) {
  if (h < 30) return 'Dry';
  if (h < 60) return 'Comfortable';
  if (h < 80) return 'Humid';
  return 'Very Humid';
}

function visLabel(km) {
  if (km < 1)  return 'Very Poor';
  if (km < 4)  return 'Poor';
  if (km < 10) return 'Moderate';
  return 'Good';
}

function cloudLabel(pct) {
  if (pct < 10) return 'Clear';
  if (pct < 30) return 'Few Clouds';
  if (pct < 70) return 'Partly Cloudy';
  return 'Overcast';
}

// ── UI states ─────────────────────────────────────────────────
function showLoading() {
  mainOutput.innerHTML  = `<div class="loading-wrap"><div class="spinner"></div><span>Fetching weather…</span></div>`;
  forecastOut.innerHTML = '';
  hourlyOut.innerHTML   = '';
}

function showError(msg) {
  mainOutput.innerHTML  = `<div class="error-card">⚠ ${msg}</div>`;
  forecastOut.innerHTML = '';
  hourlyOut.innerHTML   = '';
}

// ── Init — load Delhi by default ─────────────────────────────
fetchWeather('Delhi');
