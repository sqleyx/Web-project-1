const $ = id => document.getElementById(id);

// Коды погоды WMO
function describe(code) {
  if (code === 0) return "☀️ Ясно";
  if (code <= 2) return "🌤️ Переменная облачность";
  if (code === 3) return "☁️ Пасмурно";
  if (code <= 48) return "🌫️ Туман";
  if (code <= 57) return "🌦️ Морось";
  if (code <= 67) return "🌧️ Дождь";
  if (code <= 77) return "🌨️ Снег";
  if (code <= 82) return "🌧️ Ливень";
  if (code <= 86) return "🌨️ Снегопад";
  return "⛈️ Гроза";
}

async function getJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Ошибка сервера: " + res.status);
  return res.json();
}

const deg = t => (Math.round(t) > 0 ? "+" : "") + Math.round(t) + "°";

let lastRequest = 0;

async function showWeather(city) {
  const id = ++lastRequest;
  $("status").textContent = "Загрузка…";
  $("result").hidden = true;
  try {
    // 1. Название города -> координаты
    const geo = await getJSON("https://geocoding-api.open-meteo.com/v1/search?count=1&language=ru&name=" + encodeURIComponent(city));
    if (id !== lastRequest) return;
    if (!geo.results) { $("status").textContent = "Город не найден"; return; }
    const place = geo.results[0];

    // 2. Координаты -> погода
    const w = await getJSON("https://api.open-meteo.com/v1/forecast" +
      `?latitude=${place.latitude}&longitude=${place.longitude}` +
      "&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code" +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min" +
      "&wind_speed_unit=ms&timezone=auto&forecast_days=5");
    if (id !== lastRequest) return;
    const c = w.current;

    $("name").textContent = [place.name, place.country].filter(Boolean).join(", ");
    $("temp").textContent = deg(c.temperature_2m);
    $("desc").textContent = describe(c.weather_code);
    $("details").textContent = `Ощущается как ${deg(c.apparent_temperature)} · влажность ${c.relative_humidity_2m}% · ветер ${c.wind_speed_10m} м/с`;
    $("days").replaceChildren(...w.daily.time.map((date, i) => {
      const li = document.createElement("li");
      const day = new Date(date + "T00:00").toLocaleDateString("ru-RU", { weekday: "short", day: "numeric", month: "short" });
      for (const text of [day, describe(w.daily.weather_code[i]),
           `${deg(w.daily.temperature_2m_min[i])} … ${deg(w.daily.temperature_2m_max[i])}`]) {
        const span = document.createElement("span");
        span.textContent = text;
        li.append(span);
      }
      return li;
    }));
    $("status").textContent = "";
    $("result").hidden = false;
  } catch (err) {
    if (id !== lastRequest) return;
    $("status").textContent = "Не удалось загрузить погоду. Проверьте интернет и попробуйте ещё раз.";
    console.error(err);
  }
}

$("form").addEventListener("submit", e => {
  e.preventDefault();
  const city = $("city").value.trim();
  if (city) showWeather(city);
});

showWeather($("city").value);
