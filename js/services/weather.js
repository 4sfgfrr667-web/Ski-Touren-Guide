/**
 * weather.js – Wetter und Schnee für einen Gipfelpunkt
 * ------------------------------------------------------------
 * Zwei Quellen, jeweils mit klarer Aufgabe:
 *
 * 1. GeoSphere Austria (staatlicher Wetterdienst Österreichs)
 *    Datensatz "nwp-v2-1h-1km" = Wettermodell im 1-km-Raster, deckt den
 *    gesamten Alpenraum ab. Liefert: Temperatur, Wind (Stärke, Richtung,
 *    Böen), Bewölkung, Neuschnee-Prognose (als Wasserwert).
 *
 * 2. Open-Meteo (freier Wetterdienst, bündelt Modelle nationaler Dienste)
 *    Liefert, was GeoSphere nicht hat: Schneehöhe, Sichtweite,
 *    Neuschnee der letzten 24 h und eine 3-Tages-Vorschau.
 *
 * Alle Werte sind MODELLWERTE (berechnet, nicht gemessen) und werden in
 * der App so beschriftet. Fehlt ein Wert, bleibt er `null` und die App
 * zeigt "nicht verfügbar". Es wird nichts geschätzt oder ergänzt.
 */

const GEOSPHERE = 'https://dataset.api.hub.geosphere.at/v1/timeseries/forecast/nwp-v2-1h-1km';
const OPEN_METEO = 'https://api.open-meteo.com/v1/forecast';

/** Windgeschwindigkeit (km/h) und -richtung (Grad, woher) aus u- und v-Komponente. */
export function windFromComponents(u, v) {
  const speedMs = Math.sqrt(u * u + v * v);
  // meteorologische Richtung: aus welcher Richtung der Wind KOMMT
  const dir = (Math.atan2(-u, -v) * 180) / Math.PI;
  return { kmh: speedMs * 3.6, grad: (dir + 360) % 360 };
}

/** 0–360° → Himmelsrichtung (N, NO, …). */
export function degToCompass(deg) {
  if (deg == null) return null;
  const dirs = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

/** Bedeutung der WMO-Wettercodes (international genormt). */
export function weatherCodeText(code) {
  if (code == null) return null;
  if (code === 0) return 'klar';
  if (code <= 2) return 'leicht bewölkt';
  if (code === 3) return 'bedeckt';
  if (code <= 48) return 'Nebel';
  if (code <= 57) return 'Nieselregen';
  if (code <= 67) return 'Regen';
  if (code <= 77) return 'Schneefall';
  if (code <= 82) return 'Regenschauer';
  if (code <= 86) return 'Schneeschauer';
  return 'Gewitter';
}

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** Lädt JSON. Wirft eine verständliche Meldung bei Verbindungs- oder Formatfehlern. */
async function fetchJson(url) {
  let response;
  try {
    response = await fetch(url);
  } catch {
    throw new Error('keine Verbindung');
  }
  if (!response.ok) throw new Error(`Serverfehler ${response.status}`);
  try {
    return await response.json();
  } catch {
    throw new Error('Antwort nicht lesbar');
  }
}

/** GeoSphere: aktueller Stundenwert + Neuschnee-Summe der nächsten 24 h. */
export async function getGeoSphere(lat, lon) {
  const url = `${GEOSPHERE}?parameters=2t,10u,10v,10fg,tcc,sf&lat_lon=${lat},${lon}&output_format=geojson`;
  let data;
  try {
    data = await fetchJson(url);
  } catch (error) {
    return { verfuegbar: false, grund: `GeoSphere nicht erreichbar (${error.message}).`, url };
  }
  try {
    const p = data.features?.[0]?.properties?.parameters;
    const times = data.timestamps || [];
    if (!p || times.length === 0) {
      return { verfuegbar: false, grund: 'GeoSphere liefert für diesen Punkt aktuell keine Werte.', url };
    }
    // Index der aktuellen Stunde suchen (erster Zeitpunkt, der nicht in der Vergangenheit liegt)
    const now = Date.now();
    let i = times.findIndex((t) => new Date(t).getTime() >= now - 30 * 60 * 1000);
    if (i < 0) i = times.length - 1;

    const u = num(p['10u']?.data[i]);
    const v = num(p['10v']?.data[i]);
    const wind = u != null && v != null ? windFromComponents(u, v) : null;
    const sf24 = p.sf?.data.slice(i, i + 24).filter((x) => num(x) != null);

    return {
      verfuegbar: true,
      zeitpunkt: times[i],
      modelllauf: data.reference_time,
      temperatur: num(p['2t']?.data[i]),
      windKmh: wind ? wind.kmh : null,
      windRichtungGrad: wind ? wind.grad : null,
      boeenKmh: num(p['10fg']?.data[i]) != null ? p['10fg'].data[i] * 3.6 : null,
      bewoelkung: num(p.tcc?.data[i]),
      neuschneePrognose24hMm: sf24 && sf24.length ? sf24.reduce((a, b) => a + b, 0) : null,
      url,
    };
  } catch {
    return { verfuegbar: false, grund: 'GeoSphere hat unvollständige Daten geliefert.', url };
  }
}

/** Open-Meteo: Schneehöhe, Sicht, Neuschnee 24 h, 3-Tages-Vorschau. Höhe = Gipfelhöhe. */
export async function getOpenMeteo(lat, lon, elevation) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    elevation,
    current: 'temperature_2m,snow_depth,visibility,weather_code',
    hourly: 'snowfall',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,snowfall_sum,wind_speed_10m_max,wind_direction_10m_dominant',
    past_days: 1,
    forecast_days: 3,
    timezone: 'Europe/Berlin',
  });
  const url = `${OPEN_METEO}?${params}`;
  let d;
  try {
    d = await fetchJson(url);
  } catch (error) {
    return { verfuegbar: false, grund: `Open-Meteo nicht erreichbar (${error.message}).`, url };
  }
  try {
    const c = d.current || {};

    // Neuschnee der letzten 24 Stunden = Summe der stündlichen Werte bis jetzt
    let neuschnee24h = null;
    if (d.hourly?.time && c.time) {
      const idx = d.hourly.time.findIndex((t) => t >= c.time.slice(0, 13));
      if (idx >= 24) {
        const last = d.hourly.snowfall.slice(idx - 24, idx).filter((x) => num(x) != null);
        neuschnee24h = last.length ? last.reduce((a, b) => a + b, 0) : null;
      }
    }

    // Vorschau: past_days=1 → Index 0 ist gestern, 1 heute, 2 morgen, 3 übermorgen
    const days = (d.daily?.time || []).slice(1, 4).map((t, k) => {
      const j = k + 1;
      return {
        datum: t,
        wetter: weatherCodeText(d.daily.weather_code[j]),
        tMax: num(d.daily.temperature_2m_max[j]),
        tMin: num(d.daily.temperature_2m_min[j]),
        neuschneeCm: num(d.daily.snowfall_sum[j]),
        windMaxKmh: num(d.daily.wind_speed_10m_max[j]),
        windRichtung: degToCompass(num(d.daily.wind_direction_10m_dominant[j])),
      };
    });

    return {
      verfuegbar: true,
      zeitpunkt: c.time ? `${c.time}:00` : null,
      temperatur: num(c.temperature_2m),
      schneehoeheCm: num(c.snow_depth) != null ? c.snow_depth * 100 : null,
      sichtM: num(c.visibility),
      wetter: weatherCodeText(num(c.weather_code)),
      neuschnee24hCm: neuschnee24h,
      vorschau: days,
      url,
    };
  } catch {
    return { verfuegbar: false, grund: 'Open-Meteo hat unvollständige Daten geliefert.', url };
  }
}
