import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR || __dirname;
const DB_PATH = process.env.DB_PATH || path.join(DATA_DIR, 'db.json');
const OUTBOX_PATH = process.env.OUTBOX_PATH || path.join(DATA_DIR, 'verification-outbox.txt');
const ENV_PATH = path.join(__dirname, '.env');
const PORT = Number(process.env.PORT || 4000);

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
fs.mkdirSync(path.dirname(OUTBOX_PATH), { recursive: true });

function getMailConfig() {
  const fileVars = {};
  try {
    if (fs.existsSync(ENV_PATH)) {
      const lines = fs.readFileSync(ENV_PATH, 'utf8').split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx === -1) continue;
        const key = trimmed.slice(0, eqIdx).trim();
        let val = trimmed.slice(eqIdx + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
        }
        fileVars[key] = val;
      }
    }
  } catch {
    // Ignore malformed .env reads
  }
  return {
    apiKey: process.env.BREVO_API_KEY || fileVars.BREVO_API_KEY || '',
    senderEmail: process.env.BREVO_SENDER_EMAIL || fileVars.BREVO_SENDER_EMAIL || '',
    senderName: process.env.BREVO_SENDER_NAME || fileVars.BREVO_SENDER_NAME || 'TravelSense',
  };
}
const TOKEN_SECRET =
  process.env.TRAVELSENSE_SECRET ||
  crypto.createHash('sha256').update(__dirname + 'ts-auth-v2').digest('hex');

const DEFAULT_FLAGS = {
  liveWeatherTelemetry: true,
  communityHazardReports: true,
  instantTicketQR: true,
  smsEmergencyFallback: false,
};

const CITY_COORDS = {
  Lagos: { lat: 6.5244, lon: 3.3792, state: 'Lagos' },
  Ibadan: { lat: 7.3775, lon: 3.947, state: 'Oyo' },
  Abeokuta: { lat: 7.1475, lon: 3.3619, state: 'Ogun' },
  Akure: { lat: 7.2571, lon: 5.2058, state: 'Ondo' },
  Abuja: { lat: 9.0765, lon: 7.3986, state: 'FCT Abuja' },
  'Benin City': { lat: 6.335, lon: 5.6037, state: 'Edo' },
  Owerri: { lat: 5.4891, lon: 7.0176, state: 'Imo' },
  'Port Harcourt': { lat: 4.8156, lon: 7.0498, state: 'Rivers' },
  Enugu: { lat: 6.4584, lon: 7.5464, state: 'Enugu' },
  Calabar: { lat: 4.9757, lon: 8.3417, state: 'Cross River' },
  Bauchi: { lat: 10.3158, lon: 9.8442, state: 'Bauchi' },
  Kaduna: { lat: 10.5105, lon: 7.4165, state: 'Kaduna' },
};

const WMO_LABELS = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy mist',
  48: 'Hazy fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Light rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  80: 'Passing showers',
  81: 'Rain showers',
  82: 'Heavy showers',
  95: 'Thunderstorm',
};

function createEmptyDb() {
  return {
    travelers: [],
    providers: [],
    admins: [],
    fleet: [],
    schedules: [],
    trips: [],
    bookings: [],
    alerts: [],
    content: [],
    flags: { ...DEFAULT_FLAGS },
  };
}

function readDb() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      const fresh = createEmptyDb();
      fs.writeFileSync(DB_PATH, JSON.stringify(fresh, null, 2));
      return fresh;
    }
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return { ...createEmptyDb(), ...parsed };
  } catch {
    return createEmptyDb();
  }
}

const sseClients = new Set();
const exploreCache = new Map();
const weatherCache = new Map();
const corridorCache = new Map();

function broadcastChange(entity = 'all') {
  const payload = `data: ${JSON.stringify({ type: 'sync', entity, ts: Date.now() })}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
}

function writeDb(db, entity = 'all') {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
  broadcastChange(entity);
}

// ---------------- CRYPTO & STRICT AUTH ----------------
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, original] = stored.split(':');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(original, 'hex'), Buffer.from(derived, 'hex'));
}

function isStrongPassword(password) {
  const p = String(password || '');
  return p.length >= 8 && /[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p);
}

function createSignedToken(payload) {
  const data = {
    ...payload,
    exp: Date.now() + 24 * 60 * 60 * 1000,
    jti: crypto.randomUUID(),
  };
  const encoded = Buffer.from(JSON.stringify(data)).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySignedToken(token) {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function extractAuth(req, url) {
  const header = req.headers.authorization || '';
  const bearer = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const queryTok = url?.searchParams?.get('token') || '';
  return verifySignedToken(bearer || queryTok);
}

function sanitizeAccount(record) {
  if (!record) return null;
  const {
    passwordHash: _ph,
    verificationCodeHash: _vh,
    verificationCodeExpiresAt: _ve,
    otpAttempts: _oa,
    failedLoginCount: _fl,
    lockUntil: _lu,
    resetCodeHash: _rh,
    resetCodeExpiresAt: _re,
    ...clean
  } = record;
  return clean;
}

function generateOtpRecord() {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  return {
    code,
    verificationCodeHash: hashPassword(code),
    verificationCodeExpiresAt: Date.now() + 10 * 60 * 1000,
    otpAttempts: 0,
    lastOtpSentAt: Date.now(),
  };
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function dispatchVerificationEmail({ email, name, role, code, purpose = 'Verify Account' }) {
  const stamp = new Date().toISOString();
  const { apiKey, senderEmail, senderName } = getMailConfig();
  const safeName = name || 'Traveler';
  const roleLabel =
    role === 'provider' ? 'Provider Console' : role === 'admin' ? 'Admin Console' : 'Traveler Portal';
  const isReset = purpose.toLowerCase().includes('reset');
  const subject = isReset
    ? 'TravelSense Password Reset Code'
    : 'TravelSense Account Verification Code';

  if (apiKey && senderEmail) {
    const htmlContent = `
      <div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#F5F7FB;color:#0C1A3A;">
        <div style="background:#082052;color:#FFFFFF;padding:18px 24px;border-radius:14px 14px 0 0;">
          <strong style="font-size:18px;">TravelSense</strong>
          <span style="display:block;font-size:12px;color:#BFDBFE;margin-top:4px;">${escapeHtml(roleLabel)} · ${escapeHtml(purpose)}</span>
        </div>
        <div style="background:#FFFFFF;padding:24px;border:1px solid #DDE4F0;border-top:none;border-radius:0 0 14px 14px;">
          <p style="margin:0 0 12px;font-size:14px;">Hello ${escapeHtml(safeName)},</p>
          <p style="margin:0 0 18px;font-size:14px;color:#4B5B7C;">
            Use the 6-digit verification code below to ${isReset ? 'reset your password' : 'verify your email address'}. This code expires in <strong>10 minutes</strong>.
          </p>
          <div style="background:#F5F7FB;border:1px solid #DDE4F0;border-radius:12px;padding:16px;text-align:center;margin:0 0 18px;">
            <span style="font-family:monospace;font-size:30px;font-weight:bold;letter-spacing:8px;color:#082052;">${escapeHtml(code)}</span>
          </div>
          <p style="margin:0;font-size:12px;color:#4B5B7C;">
            If you did not request this code, you can safely ignore this email.
          </p>
        </div>
      </div>
    `;
    const textContent = `Hello ${safeName},\n\nYour TravelSense (${roleLabel}) ${purpose} code is: ${code}\nIt expires in 10 minutes.\n`;

    try {
      const resp = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'content-type': 'application/json',
          accept: 'application/json',
        },
        body: JSON.stringify({
          sender: { name: senderName, email: senderEmail },
          to: [{ email, name: safeName }],
          subject,
          htmlContent,
          textContent,
        }),
      });
      if (resp.ok) {
        const resData = await resp.json().catch(() => ({}));
        console.log(`[BREVO EMAIL SENT] [${purpose}] Role=${role} To=${email} messageId=${resData.messageId || 'ok'}`);
        return { delivered: true, channel: 'brevo', messageId: resData.messageId || null };
      }
      const errText = await resp.text().catch(() => '');
      console.error(`[BREVO ERROR ${resp.status}] Failed to deliver to ${email}: ${errText}`);
    } catch (err) {
      console.error(`[BREVO NETWORK ERROR] Failed to deliver to ${email}: ${err?.message || err}`);
    }
  }

  const entry = `[${stamp}] [${purpose}] Role=${role} To=${email} Name=${safeName} OTP=${code}\n`;
  fs.appendFileSync(OUTBOX_PATH, entry, 'utf8');
  console.log(`[VERIFICATION OUTBOX] ${entry.trim()}`);
  return { delivered: false, channel: 'outbox' };
}

function makeInitials(name) {
  const parts = String(name || 'TS').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return (parts[0] || 'TS').slice(0, 2).toUpperCase();
}

// ---------------- LIVE TELEMETRY (OPEN-METEO, OSRM, NOMINATIM) ----------------
async function getCoordsForCity(cityName) {
  const normalized = String(cityName || 'Lagos').trim();
  const matchedKey = Object.keys(CITY_COORDS).find(
    (k) => k.toLowerCase() === normalized.toLowerCase()
  );
  if (matchedKey) return { city: matchedKey, ...CITY_COORDS[matchedKey] };

  const resp = await fetch(
    `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=ng&limit=1&q=${encodeURIComponent(normalized)}`,
    { headers: { 'User-Agent': 'TravelSenseApp/1.0' } }
  );
  if (resp.ok) {
    const arr = await resp.json();
    if (arr?.[0]) {
      return {
        city: normalized,
        lat: Number(arr[0].lat),
        lon: Number(arr[0].lon),
        state: normalized,
      };
    }
  }
  return { city: 'Lagos', ...CITY_COORDS.Lagos };
}

async function fetchLiveWeather(lat, lon, label = 'City') {
  const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  const cached = weatherCache.get(key);
  if (cached && Date.now() - cached.ts < 10 * 60 * 1000) return cached.data;

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation_probability,weather_code,wind_speed_10m&timezone=Africa%2FLagos`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`Weather API failed (${resp.status})`);
  const json = await resp.json();
  const c = json.current || {};
  const code = Number(c.weather_code ?? 0);
  const data = {
    city: label,
    tempC: Math.round(Number(c.temperature_2m ?? 28)),
    humidity: Math.round(Number(c.relative_humidity_2m ?? 60)),
    rainChance: Math.round(Number(c.precipitation_probability ?? 0)),
    windKmh: Math.round(Number(c.wind_speed_10m ?? 10)),
    condition: WMO_LABELS[code] || 'Partly cloudy',
    observedAt: c.time || new Date().toISOString(),
  };
  weatherCache.set(key, { ts: Date.now(), data });
  return data;
}

function formatDuration(minutes) {
  const mins = Math.max(15, Math.round(minutes));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

async function fetchLiveCorridor(originCity, destinationCity) {
  const cacheKey = `${originCity.toLowerCase()}->${destinationCity.toLowerCase()}`;
  const cached = corridorCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < 10 * 60 * 1000) return cached.data;

  const [orig, dest] = await Promise.all([
    getCoordsForCity(originCity),
    getCoordsForCity(destinationCity),
  ]);

  let distanceKm = 135;
  let durationMin = 120;
  let midpoint = {
    lat: (orig.lat + dest.lat) / 2,
    lon: (orig.lon + dest.lon) / 2,
  };

  try {
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${orig.lon},${orig.lat};${dest.lon},${dest.lat}?overview=simplified&geometries=geojson&steps=false`;
    const r = await fetch(osrmUrl);
    if (r.ok) {
      const rd = await r.json();
      const rt = rd.routes?.[0];
      if (rt) {
        distanceKm = Math.max(5, Math.round(rt.distance / 1000));
        durationMin = Math.max(15, Math.round(rt.duration / 60));
        const coords = rt.geometry?.coordinates || [];
        if (coords.length >= 3) {
          const midPt = coords[Math.floor(coords.length / 2)];
          midpoint = { lon: midPt[0], lat: midPt[1] };
        }
      }
    }
  } catch {
    // Keep straight-line distance fallback only if routing API fails
  }

  const [origW, midW, destW] = await Promise.all([
    fetchLiveWeather(orig.lat, orig.lon, orig.city),
    fetchLiveWeather(midpoint.lat, midpoint.lon, 'Midway Corridor'),
    fetchLiveWeather(dest.lat, dest.lon, dest.city),
  ]);

  const durationLabel = formatDuration(durationMin);
  const altDurationLabel = formatDuration(Math.round(durationMin * 1.18));
  const altDistanceKm = Math.round(distanceKm * 1.12);

  const highRain = Math.max(origW.rainChance, midW.rainChance, destW.rainChance) >= 55;

  const data = {
    id: `${orig.city.toLowerCase()}-${dest.city.toLowerCase()}`.replace(/\s+/g, '-'),
    origin: orig.city,
    destination: dest.city,
    distanceKm,
    durationMin,
    durationLabel,
    recommendedDeparture: '06:30 AM',
    delayedDeparture: '07:30 AM',
    weatherSummary: `${origW.tempC}°C (${origW.condition}) at ${orig.city} → ${destW.tempC}°C (${destW.condition}) in ${dest.city}`,
    safetyLevel: highRain ? 'Caution' : 'Clear',
    safetyHeadline: highRain
      ? `Rain probability ${Math.max(origW.rainChance, midW.rainChance, destW.rainChance)}% along corridor — keep wet-road braking buffers.`
      : `Daylight corridor weather favorable (${midW.condition}, ${midW.windKmh} km/h wind).`,
    routes: [
      {
        id: 'rt-main',
        name: `${orig.city}–${dest.city} Direct Highway`,
        duration: durationLabel,
        distance: `${distanceKm} km`,
        delayRisk: highRain ? 'Moderate (Weather)' : 'Low',
        summary: `Fastest primary highway route measured via live road network (${distanceKm} km).`,
        recommended: true,
      },
      {
        id: 'rt-alt',
        name: `${orig.city}–${dest.city} Secondary Link`,
        duration: altDurationLabel,
        distance: `${altDistanceKm} km`,
        delayRisk: 'Low',
        summary: `Alternative daytime bypass covering ${altDistanceKm} km if primary corridor slows.`,
        recommended: false,
      },
    ],
    waypoints: [
      {
        id: 'wp-orig',
        name: `${orig.city} Departure`,
        city: orig.state,
        km: 0,
        lat: orig.lat,
        lon: orig.lon,
        x: 74,
        y: 204,
        weather: `${origW.tempC}°C · ${origW.condition}`,
        rainChance: origW.rainChance,
        windKmh: origW.windKmh,
        humidity: origW.humidity,
        status: origW.rainChance >= 60 ? 'Caution' : 'Clear',
        roadwork: `Live departure conditions: ${origW.condition}, ${origW.windKmh} km/h wind`,
      },
      {
        id: 'wp-mid',
        name: 'Corridor Midpoint',
        city: `${Math.round(distanceKm * 0.5)} km mark`,
        km: Math.round(distanceKm * 0.5),
        lat: midpoint.lat,
        lon: midpoint.lon,
        x: 290,
        y: 136,
        weather: `${midW.tempC}°C · ${midW.condition}`,
        rainChance: midW.rainChance,
        windKmh: midW.windKmh,
        humidity: midW.humidity,
        status: midW.rainChance >= 60 ? 'Caution' : 'Clear',
        roadwork: `Midpoint forecast: ${midW.rainChance}% rain probability · ${midW.humidity}% humidity`,
      },
      {
        id: 'wp-dest',
        name: `${dest.city} Arrival`,
        city: dest.state,
        km: distanceKm,
        lat: dest.lat,
        lon: dest.lon,
        x: 504,
        y: 74,
        weather: `${destW.tempC}°C · ${destW.condition}`,
        rainChance: destW.rainChance,
        windKmh: destW.windKmh,
        humidity: destW.humidity,
        status: destW.rainChance >= 60 ? 'Caution' : 'Clear',
        roadwork: `Arrival forecast: ${destW.tempC}°C ${destW.condition}`,
      },
    ],
  };

  corridorCache.set(cacheKey, { ts: Date.now(), data });
  return data;
}

const CATEGORY_OSM_HINTS = {
  Restaurants: ['restaurant', 'cafe'],
  Hotels: ['hotel', 'resort'],
  'Gas Stations': ['fuel station', 'petrol station'],
  'Tourist Centers': ['museum', 'park', 'beach'],
  Landmarks: ['bridge', 'monument', 'cathedral'],
  'Other Locations': ['mall', 'market'],
};

function mapOsmCategory(item, fallbackCategory) {
  const t = String(item.type || '').toLowerCase();
  const c = String(item.category || '').toLowerCase();
  if (fallbackCategory && fallbackCategory !== 'All') return fallbackCategory;
  if (['restaurant', 'cafe', 'fast_food', 'food_court', 'bar', 'pub'].includes(t)) return 'Restaurants';
  if (['hotel', 'guest_house', 'hostel', 'motel', 'resort'].includes(t)) return 'Hotels';
  if (t === 'fuel' || t === 'charging_station') return 'Gas Stations';
  if (['attraction', 'museum', 'gallery', 'zoo', 'viewpoint', 'theme_park', 'park', 'nature_reserve', 'beach'].includes(t) || c === 'tourism') return 'Tourist Centers';
  if (['monument', 'memorial', 'bridge', 'square', 'statue', 'tower', 'castle', 'cathedral'].includes(t) || c === 'historic') return 'Landmarks';
  return 'Other Locations';
}

async function fetchNominatimTerm(searchTerm, limit) {
  const endpoint = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=ng&addressdetails=1&limit=${limit}&q=${encodeURIComponent(searchTerm)}`;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const resp = await fetch(endpoint, {
      headers: {
        'User-Agent': 'TravelSenseWeb/1.0 (ops@travelsense.ng)',
        Accept: 'application/json',
      },
    });
    if (resp.ok) return (await resp.json()) || [];
    if (attempt === 0 && (resp.status === 429 || resp.status >= 500)) {
      await new Promise((r) => setTimeout(r, 700));
      continue;
    }
    throw new Error(`Location lookup failed (${resp.status})`);
  }
  return [];
}

async function queryNominatimNigeria({ q = '', category = 'All', city = 'Lagos', limit = 16 }) {
  const cleanQ = String(q || '').trim();
  const cleanCity = String(city || '').trim();
  const key = `${category}|${cleanCity}|${cleanQ.toLowerCase()}`;
  const cached = exploreCache.get(key);
  if (cached && Date.now() - cached.ts < 15 * 60 * 1000) return cached.items;

  let rawList = [];
  if (cleanQ) {
    const term =
      cleanCity && !cleanQ.toLowerCase().includes(cleanCity.toLowerCase())
        ? `${cleanQ} ${cleanCity}`.trim()
        : cleanQ;
    rawList = await fetchNominatimTerm(term, limit);
  } else {
    const hints = CATEGORY_OSM_HINTS[category] || ['restaurant', 'hotel'];
    const seenIds = new Set();
    for (const h of hints) {
      const term = `${h} ${cleanCity || 'Lagos'}`.trim();
      const batch = await fetchNominatimTerm(term, limit);
      for (const item of batch) {
        const uid = `${item.osm_type}-${item.osm_id}`;
        if (!seenIds.has(uid)) {
          seenIds.add(uid);
          rawList.push(item);
        }
      }
      if (rawList.length >= 6) break;
    }
  }

  const items = rawList
    .filter((item) => item.name || item.display_name)
    .map((item) => {
      const addr = item.address || {};
      const resolvedCity = addr.city || addr.town || addr.county || addr.state_district || addr.state || cleanCity || 'Nigeria';
      const resolvedState = addr.state || resolvedCity;
      const lat = Number(item.lat);
      const lon = Number(item.lon);
      return {
        id: `osm-${item.osm_type || 'n'}-${item.osm_id}`,
        name: item.name || String(item.display_name || '').split(',')[0],
        category: mapOsmCategory(item, category),
        city: resolvedCity,
        state: resolvedState,
        address: item.display_name,
        lat,
        lon,
        mapUrl: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`,
      };
    });

  exploreCache.set(key, { ts: Date.now(), items });
  return items;
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 2 * 1024 * 1024) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  res.end(JSON.stringify(data));
}

if (!fs.existsSync(DB_PATH)) {
  writeDb(createEmptyDb(), 'init');
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = url.pathname;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    });
    return res.end();
  }

  if (req.method === 'GET' && pathname === '/api/events') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': '*',
    });
    res.write(`data: ${JSON.stringify({ type: 'connected', ts: Date.now() })}\n\n`);
    sseClients.add(res);
    req.on('close', () => sseClients.delete(res));
    return;
  }

  if (req.method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, { ok: true });
  }

  // ---------------- LIVE WEATHER / CORRIDOR / EXPLORE ----------------
  if (req.method === 'GET' && pathname === '/api/weather') {
    try {
      const city = url.searchParams.get('city') || 'Lagos';
      const coords = await getCoordsForCity(city);
      const weather = await fetchLiveWeather(coords.lat, coords.lon, coords.city);
      return sendJson(res, 200, { weather });
    } catch (err) {
      return sendJson(res, 502, { error: err?.message || 'Unable to load weather' });
    }
  }

  if (req.method === 'GET' && pathname === '/api/corridor') {
    try {
      const origin = url.searchParams.get('origin') || 'Lagos';
      const destination = url.searchParams.get('destination') || 'Ibadan';
      const corridor = await fetchLiveCorridor(origin, destination);
      return sendJson(res, 200, { corridor });
    } catch (err) {
      return sendJson(res, 502, { error: err?.message || 'Unable to load corridor telemetry' });
    }
  }

  if (req.method === 'GET' && pathname === '/api/explore') {
    try {
      const q = url.searchParams.get('q') || '';
      const category = url.searchParams.get('category') || 'All';
      const city = url.searchParams.get('city') || 'Lagos';

      if (category === 'All' && !q.trim()) {
        const cats = ['Tourist Centers', 'Restaurants', 'Hotels', 'Gas Stations', 'Landmarks', 'Other Locations'];
        const merged = [];
        const seen = new Set();
        for (const c of cats) {
          try {
            const batch = await queryNominatimNigeria({ category: c, city, limit: 4 });
            for (const place of batch) {
              if (!seen.has(place.id)) {
                seen.add(place.id);
                merged.push(place);
              }
            }
          } catch {
            // Continue collecting other categories if a single upstream query is rate-limited
          }
        }
        return sendJson(res, 200, { items: merged });
      }

      const items = await queryNominatimNigeria({ q, category, city, limit: 18 });
      return sendJson(res, 200, { items });
    } catch (err) {
      return sendJson(res, 502, { error: err?.message || 'Unable to fetch places', items: [] });
    }
  }

  try {
    const db = readDb();

    // ---------------- TRAVELER AUTH & STRICT VERIFICATION ----------------
    if (req.method === 'POST' && pathname === '/api/auth/traveler/signup') {
      const body = await parseBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const name = String(body.name || '').trim();
      const phone = String(body.phone || '').trim();
      const password = String(body.password || '');

      if (!name || !email || !phone) {
        return sendJson(res, 400, { error: 'Full name, email, and phone number are required.' });
      }
      if (!isStrongPassword(password)) {
        return sendJson(res, 400, {
          error: 'Password must be at least 8 characters and include uppercase, lowercase, and a number.',
        });
      }
      if (db.travelers.some((t) => t.email === email)) {
        return sendJson(res, 409, { error: 'A traveler account with this email already exists.' });
      }

      const otp = generateOtpRecord();
      const traveler = {
        id: `usr-${Date.now()}`,
        name,
        firstName: name.split(/\s+/)[0] || name,
        initials: makeInitials(name),
        email,
        phone,
        homeCity: body.homeCity || 'Lagos',
        role: 'Traveler',
        status: 'Active',
        verified: false,
        onboardingCompleted: false,
        memberSince: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        createdAt: new Date().toISOString(),
        passwordHash: hashPassword(password),
        verificationCodeHash: otp.verificationCodeHash,
        verificationCodeExpiresAt: otp.verificationCodeExpiresAt,
        otpAttempts: 0,
        lastOtpSentAt: otp.lastOtpSentAt,
        failedLoginCount: 0,
        lockUntil: 0,
        emergencyContacts: [],
        savedPlaces: [],
        preferences: {
          seatPreference: 'Window',
          departureWindow: 'Early Morning (06:00 - 08:30)',
          alertSensitivity: 'All corridor advisories',
          defaultOrigin: body.homeCity || 'Lagos',
          budgetTier: 'Standard Comfort',
        },
        notificationSettings: {
          tripReminders: true,
          weatherShifts: true,
          roadHazards: true,
          eveningChecklist: true,
          bookingUpdates: true,
          smsFallback: false,
        },
        paymentMethods: [],
      };
      db.travelers.unshift(traveler);
      writeDb(db, 'travelers');
      const mail = await dispatchVerificationEmail({ email, name, role: 'traveler', code: otp.code });

      const pendingToken = createSignedToken({ sub: traveler.id, role: 'traveler', verified: false });
      return sendJson(res, 201, {
        token: pendingToken,
        user: sanitizeAccount(traveler),
        verificationRequired: true,
        emailChannel: mail.channel,
      });
    }

    if (req.method === 'POST' && pathname === '/api/auth/verify') {
      const body = await parseBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const role = String(body.role || 'traveler').toLowerCase();
      const code = String(body.code || '').trim();

      const collectionName = role === 'provider' ? 'providers' : role === 'admin' ? 'admins' : 'travelers';
      const account = db[collectionName].find((u) => u.email === email);
      if (!account) return sendJson(res, 404, { error: 'Account not found.' });
      if (account.verified) {
        const token = createSignedToken({ sub: account.id, role, verified: true });
        return sendJson(res, 200, { token, account: sanitizeAccount(account) });
      }
      if ((account.otpAttempts || 0) >= 5) {
        return sendJson(res, 429, { error: 'Too many invalid attempts. Request a fresh verification code.' });
      }
      if (!account.verificationCodeExpiresAt || Date.now() > account.verificationCodeExpiresAt) {
        return sendJson(res, 400, { error: 'Verification code expired. Please resend a new code.' });
      }
      if (!verifyPassword(code, account.verificationCodeHash)) {
        account.otpAttempts = (account.otpAttempts || 0) + 1;
        writeDb(db, collectionName);
        return sendJson(res, 400, { error: `Invalid verification code (${5 - account.otpAttempts} attempts left).` });
      }

      account.verified = true;
      account.otpAttempts = 0;
      account.verificationCodeHash = null;
      writeDb(db, collectionName);
      const token = createSignedToken({ sub: account.id, role, verified: true });
      return sendJson(res, 200, { token, account: sanitizeAccount(account) });
    }

    if (req.method === 'POST' && pathname === '/api/auth/resend-otp') {
      const body = await parseBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const role = String(body.role || 'traveler').toLowerCase();
      const collectionName = role === 'provider' ? 'providers' : role === 'admin' ? 'admins' : 'travelers';
      const account = db[collectionName].find((u) => u.email === email);
      if (!account) return sendJson(res, 404, { error: 'Account not found.' });
      if (account.lastOtpSentAt && Date.now() - account.lastOtpSentAt < 25 * 1000) {
        return sendJson(res, 429, { error: 'Please wait 25 seconds before requesting another code.' });
      }
      const otp = generateOtpRecord();
      account.verificationCodeHash = otp.verificationCodeHash;
      account.verificationCodeExpiresAt = otp.verificationCodeExpiresAt;
      account.otpAttempts = 0;
      account.lastOtpSentAt = otp.lastOtpSentAt;
      writeDb(db, collectionName);
      const mail = await dispatchVerificationEmail({ email, name: account.name, role, code: otp.code, purpose: 'Resend OTP' });
      return sendJson(res, 200, {
        ok: true,
        emailChannel: mail.channel,
        message:
          mail.channel === 'brevo'
            ? `A new 6-digit verification code was emailed to ${email}.`
            : 'A new 6-digit verification code was dispatched.',
      });
    }

    if (req.method === 'POST' && pathname === '/api/auth/traveler/login') {
      const body = await parseBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const traveler = db.travelers.find((t) => t.email === email);
      if (!traveler) return sendJson(res, 401, { error: 'Invalid email or password.' });
      if (traveler.lockUntil && Date.now() < traveler.lockUntil) {
        return sendJson(res, 429, { error: 'Account temporarily locked after repeated failed logins. Try again shortly.' });
      }
      if (!verifyPassword(password, traveler.passwordHash)) {
        traveler.failedLoginCount = (traveler.failedLoginCount || 0) + 1;
        if (traveler.failedLoginCount >= 5) {
          traveler.lockUntil = Date.now() + 2 * 60 * 1000;
          traveler.failedLoginCount = 0;
        }
        writeDb(db, 'travelers');
        return sendJson(res, 401, { error: 'Invalid email or password.' });
      }
      if (traveler.status === 'Suspended') {
        return sendJson(res, 403, { error: 'Your account has been suspended by an administrator.' });
      }
      traveler.failedLoginCount = 0;
      traveler.lockUntil = 0;
      writeDb(db, 'travelers');

      const token = createSignedToken({ sub: traveler.id, role: 'traveler', verified: Boolean(traveler.verified) });
      if (!traveler.verified) {
        return sendJson(res, 403, {
          error: 'Email verification required before signing in.',
          verificationRequired: true,
          token,
          user: sanitizeAccount(traveler),
        });
      }
      return sendJson(res, 200, { token, user: sanitizeAccount(traveler) });
    }

    if (req.method === 'POST' && pathname === '/api/auth/traveler/forgot-password') {
      const body = await parseBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const traveler = db.travelers.find((t) => t.email === email);
      if (traveler) {
        const otp = generateOtpRecord();
        traveler.resetCodeHash = otp.verificationCodeHash;
        traveler.resetCodeExpiresAt = otp.verificationCodeExpiresAt;
        writeDb(db, 'travelers');
        await dispatchVerificationEmail({ email, name: traveler.name, role: 'traveler', code: otp.code, purpose: 'Password Reset' });
      }
      return sendJson(res, 200, { ok: true, message: 'If that email exists, a reset code was dispatched.' });
    }

    if (req.method === 'POST' && pathname === '/api/auth/traveler/reset-password') {
      const body = await parseBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const code = String(body.code || '').trim();
      const newPassword = String(body.password || '');
      const traveler = db.travelers.find((t) => t.email === email);
      if (!traveler || !traveler.resetCodeHash || Date.now() > (traveler.resetCodeExpiresAt || 0)) {
        return sendJson(res, 400, { error: 'Invalid or expired reset code.' });
      }
      if (!verifyPassword(code, traveler.resetCodeHash)) {
        return sendJson(res, 400, { error: 'Incorrect reset verification code.' });
      }
      if (!isStrongPassword(newPassword)) {
        return sendJson(res, 400, {
          error: 'Password must be at least 8 characters with uppercase, lowercase, and a number.',
        });
      }
      traveler.passwordHash = hashPassword(newPassword);
      traveler.failedLoginCount = 0;
      traveler.lockUntil = 0;
      traveler.resetCodeHash = null;
      traveler.resetCodeExpiresAt = null;
      writeDb(db, 'travelers');
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname === '/api/auth/provider/forgot-password') {
      const body = await parseBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const provider = db.providers.find((p) => p.email === email);
      if (provider) {
        const otp = generateOtpRecord();
        provider.resetCodeHash = otp.verificationCodeHash;
        provider.resetCodeExpiresAt = otp.verificationCodeExpiresAt;
        writeDb(db, 'providers');
        await dispatchVerificationEmail({ email, name: provider.name, role: 'provider', code: otp.code, purpose: 'Password Reset' });
      }
      return sendJson(res, 200, { ok: true, message: 'If that operator email exists, a reset code was dispatched.' });
    }

    if (req.method === 'POST' && pathname === '/api/auth/provider/reset-password') {
      const body = await parseBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const code = String(body.code || '').trim();
      const newPassword = String(body.password || '');
      const provider = db.providers.find((p) => p.email === email);
      if (!provider || !provider.resetCodeHash || Date.now() > (provider.resetCodeExpiresAt || 0)) {
        return sendJson(res, 400, { error: 'Invalid or expired reset code.' });
      }
      if (!verifyPassword(code, provider.resetCodeHash)) {
        return sendJson(res, 400, { error: 'Incorrect reset verification code.' });
      }
      if (!isStrongPassword(newPassword)) {
        return sendJson(res, 400, {
          error: 'Password must be at least 8 characters with uppercase, lowercase, and a number.',
        });
      }
      provider.passwordHash = hashPassword(newPassword);
      provider.failedLoginCount = 0;
      provider.lockUntil = 0;
      provider.resetCodeHash = null;
      provider.resetCodeExpiresAt = null;
      writeDb(db, 'providers');
      return sendJson(res, 200, { ok: true });
    }

    // ---------------- PROVIDER AUTH & VERIFICATION ----------------
    if (req.method === 'POST' && pathname === '/api/auth/provider/register') {
      const body = await parseBody(req);
      const companyName = String(body.companyName || '').trim();
      const managerName = String(body.managerName || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const phone = String(body.phone || '').trim();
      const hub = String(body.hub || '').trim();
      const state = String(body.state || '').trim();
      const password = String(body.password || '');

      if (!companyName || !managerName || !email || !hub || !state) {
        return sendJson(res, 400, { error: 'All operator details, bus terminal, and state are required.' });
      }
      if (!isStrongPassword(password)) {
        return sendJson(res, 400, {
          error: 'Password must be 8+ chars with uppercase, lowercase, and a number.',
        });
      }
      if (db.providers.some((p) => p.email === email)) {
        return sendJson(res, 409, { error: 'An operator with this email already exists.' });
      }

      const code = companyName.split(/\s+/).map((w) => w[0]).join('').toUpperCase().slice(0, 4);
      const otp = generateOtpRecord();
      const provider = {
        id: `op-${Date.now()}`,
        name: companyName,
        shortName: companyName,
        code: code || 'OPS',
        initials: makeInitials(companyName),
        managerName,
        email,
        phone,
        hub,
        state,
        status: 'Active',
        verified: false,
        tier: 'Verified Operator',
        createdAt: new Date().toISOString(),
        passwordHash: hashPassword(password),
        verificationCodeHash: otp.verificationCodeHash,
        verificationCodeExpiresAt: otp.verificationCodeExpiresAt,
        otpAttempts: 0,
        lastOtpSentAt: otp.lastOtpSentAt,
        failedLoginCount: 0,
        lockUntil: 0,
      };
      db.providers.unshift(provider);
      writeDb(db, 'providers');
      const mail = await dispatchVerificationEmail({ email, name: companyName, role: 'provider', code: otp.code });

      const pendingToken = createSignedToken({ sub: provider.id, role: 'provider', verified: false });
      return sendJson(res, 201, {
        token: pendingToken,
        operator: sanitizeAccount(provider),
        verificationRequired: true,
        emailChannel: mail.channel,
      });
    }

    if (req.method === 'POST' && pathname === '/api/auth/provider/login') {
      const body = await parseBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const provider = db.providers.find((p) => p.email === email);
      if (!provider) return sendJson(res, 401, { error: 'Invalid operator email or password.' });
      if (provider.lockUntil && Date.now() < provider.lockUntil) {
        return sendJson(res, 429, { error: 'Operator login temporarily locked. Try again shortly.' });
      }
      if (!verifyPassword(password, provider.passwordHash)) {
        provider.failedLoginCount = (provider.failedLoginCount || 0) + 1;
        if (provider.failedLoginCount >= 5) {
          provider.lockUntil = Date.now() + 2 * 60 * 1000;
          provider.failedLoginCount = 0;
        }
        writeDb(db, 'providers');
        return sendJson(res, 401, { error: 'Invalid operator email or password.' });
      }
      if (provider.status === 'Suspended') {
        return sendJson(res, 403, { error: 'Operator account is currently suspended by Admin.' });
      }
      provider.failedLoginCount = 0;
      provider.lockUntil = 0;
      writeDb(db, 'providers');

      const token = createSignedToken({ sub: provider.id, role: 'provider', verified: Boolean(provider.verified) });
      if (!provider.verified) {
        return sendJson(res, 403, {
          error: 'Operator email verification required before accessing dispatch.',
          verificationRequired: true,
          token,
          operator: sanitizeAccount(provider),
        });
      }
      return sendJson(res, 200, { token, operator: sanitizeAccount(provider) });
    }

    // ---------------- ADMIN AUTH & VERIFICATION ----------------
    if (req.method === 'POST' && pathname === '/api/auth/admin/register') {
      const body = await parseBody(req);
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const role = String(body.role || 'Platform Admin').trim();
      const password = String(body.password || '');

      if (!name || !email) {
        return sendJson(res, 400, { error: 'Admin name and email are required.' });
      }
      if (!isStrongPassword(password)) {
        return sendJson(res, 400, {
          error: 'Password must be 8+ chars with uppercase, lowercase, and a number.',
        });
      }
      if (db.admins.some((a) => a.email === email)) {
        return sendJson(res, 409, { error: 'Admin email already registered.' });
      }
      const otp = generateOtpRecord();
      const admin = {
        id: `adm-${Date.now()}`,
        name,
        initials: makeInitials(name),
        email,
        role,
        status: 'Active',
        verified: false,
        createdAt: new Date().toISOString(),
        passwordHash: hashPassword(password),
        verificationCodeHash: otp.verificationCodeHash,
        verificationCodeExpiresAt: otp.verificationCodeExpiresAt,
        otpAttempts: 0,
        lastOtpSentAt: otp.lastOtpSentAt,
        failedLoginCount: 0,
        lockUntil: 0,
      };
      db.admins.unshift(admin);
      writeDb(db, 'admins');
      const mail = await dispatchVerificationEmail({ email, name, role: 'admin', code: otp.code });

      const pendingToken = createSignedToken({ sub: admin.id, role: 'admin', verified: false });
      return sendJson(res, 201, {
        token: pendingToken,
        admin: sanitizeAccount(admin),
        verificationRequired: true,
        emailChannel: mail.channel,
      });
    }

    if (req.method === 'POST' && pathname === '/api/auth/admin/login') {
      const body = await parseBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const admin = db.admins.find((a) => a.email === email);
      if (!admin) return sendJson(res, 401, { error: 'Invalid admin credentials.' });
      if (admin.lockUntil && Date.now() < admin.lockUntil) {
        return sendJson(res, 429, { error: 'Admin login locked briefly due to failed attempts.' });
      }
      if (!verifyPassword(password, admin.passwordHash)) {
        admin.failedLoginCount = (admin.failedLoginCount || 0) + 1;
        if (admin.failedLoginCount >= 5) {
          admin.lockUntil = Date.now() + 2 * 60 * 1000;
          admin.failedLoginCount = 0;
        }
        writeDb(db, 'admins');
        return sendJson(res, 401, { error: 'Invalid admin credentials.' });
      }
      admin.failedLoginCount = 0;
      admin.lockUntil = 0;
      writeDb(db, 'admins');

      const token = createSignedToken({ sub: admin.id, role: 'admin', verified: Boolean(admin.verified) });
      if (!admin.verified) {
        return sendJson(res, 403, {
          error: 'Admin email verification required.',
          verificationRequired: true,
          token,
          admin: sanitizeAccount(admin),
        });
      }
      return sendJson(res, 200, { token, admin: sanitizeAccount(admin) });
    }

    // ---------------- AUTHORIZED STATE READS ----------------
    if (req.method === 'GET' && pathname === '/api/state/traveler') {
      const auth = extractAuth(req, url);
      if (!auth || auth.role !== 'traveler') {
        return sendJson(res, 401, { error: 'Authentication required.' });
      }
      const user = db.travelers.find((t) => t.id === auth.sub);
      if (!user) return sendJson(res, 401, { error: 'Session expired.' });
      if (!user.verified) return sendJson(res, 403, { error: 'Account email not verified.', verificationRequired: true });

      return sendJson(res, 200, {
        user: sanitizeAccount(user),
        trips: db.trips.filter((t) => t.userId === user.id),
        bookings: db.bookings.filter((b) => b.userId === user.id),
        schedules: db.schedules.filter((s) => s.status !== 'Cancelled'),
        alerts: db.alerts.filter((a) => a.status === 'Published' || !a.status),
        content: db.content.filter((c) => c.published),
        flags: db.flags,
      });
    }

    if (req.method === 'GET' && pathname === '/api/state/provider') {
      const auth = extractAuth(req, url);
      if (!auth || auth.role !== 'provider') {
        return sendJson(res, 401, { error: 'Operator authentication required.' });
      }
      const operator = db.providers.find((p) => p.id === auth.sub);
      if (!operator) return sendJson(res, 401, { error: 'Session expired.' });
      if (!operator.verified) return sendJson(res, 403, { error: 'Operator email verification required.', verificationRequired: true });

      return sendJson(res, 200, {
        operator: sanitizeAccount(operator),
        fleet: db.fleet.filter((f) => f.providerId === operator.id),
        schedules: db.schedules.filter((s) => s.providerId === operator.id),
        bookings: db.bookings.filter((b) => b.providerId === operator.id),
        alerts: db.alerts.filter((a) => a.status === 'Published'),
      });
    }

    if (req.method === 'GET' && pathname === '/api/state/admin') {
      const auth = extractAuth(req, url);
      if (!auth || auth.role !== 'admin') {
        return sendJson(res, 401, { error: 'Admin authentication required.' });
      }
      const admin = db.admins.find((a) => a.id === auth.sub);
      if (!admin || !admin.verified) {
        return sendJson(res, 403, { error: 'Verified admin account required.' });
      }

      return sendJson(res, 200, {
        admins: db.admins.map(sanitizeAccount),
        users: db.travelers.map((u) => ({
          ...sanitizeAccount(u),
          tripsCount: db.trips.filter((t) => t.userId === u.id).length,
        })),
        providers: db.providers.map((p) => ({
          ...sanitizeAccount(p),
          fleetCount: db.fleet.filter((f) => f.providerId === p.id).length,
          dispatchesCount: db.schedules.filter((s) => s.providerId === p.id).length,
        })),
        fleet: db.fleet,
        schedules: db.schedules,
        trips: db.trips,
        bookings: db.bookings,
        alerts: db.alerts,
        content: db.content,
        flags: db.flags,
      });
    }

    // ---------------- AUTHORIZED MUTATIONS ----------------
    if (req.method === 'POST' && pathname === '/api/reset') {
      const auth = extractAuth(req, url);
      if (!auth || auth.role !== 'admin' || !auth.verified) {
        return sendJson(res, 403, { error: 'Verified admin authorization required to wipe database.' });
      }
      writeDb(createEmptyDb(), 'reset');
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'PATCH' && pathname.startsWith('/api/travelers/')) {
      const auth = extractAuth(req, url);
      if (!auth || (!['traveler', 'admin'].includes(auth.role))) {
        return sendJson(res, 401, { error: 'Unauthorized.' });
      }
      const id = decodeURIComponent(pathname.replace('/api/travelers/', ''));
      const idx = db.travelers.findIndex((t) => t.id === id || t.email === id);
      if (idx === -1) return sendJson(res, 404, { error: 'Traveler not found.' });
      if (auth.role === 'traveler' && db.travelers[idx].id !== auth.sub) {
        return sendJson(res, 403, { error: 'Forbidden.' });
      }
      const patch = await parseBody(req);
      const { passwordHash: _p, verificationCodeHash: _v, status: patchStatus, ...safePatch } = patch;
      if (auth.role === 'admin' && patchStatus) safePatch.status = patchStatus;
      db.travelers[idx] = { ...db.travelers[idx], ...safePatch };
      writeDb(db, 'travelers');
      return sendJson(res, 200, { user: sanitizeAccount(db.travelers[idx]) });
    }

    if (req.method === 'PATCH' && pathname.startsWith('/api/providers/')) {
      const auth = extractAuth(req, url);
      if (!auth || !['provider', 'admin'].includes(auth.role)) {
        return sendJson(res, 401, { error: 'Unauthorized.' });
      }
      const id = pathname.replace('/api/providers/', '');
      const idx = db.providers.findIndex((p) => p.id === id);
      if (idx === -1) return sendJson(res, 404, { error: 'Provider not found.' });
      if (auth.role === 'provider' && db.providers[idx].id !== auth.sub) {
        return sendJson(res, 403, { error: 'Forbidden.' });
      }
      const patch = await parseBody(req);
      const { passwordHash: _p, verificationCodeHash: _v, status: patchStatus, ...safePatch } = patch;
      if (auth.role === 'admin' && patchStatus) safePatch.status = patchStatus;
      db.providers[idx] = { ...db.providers[idx], ...safePatch };
      writeDb(db, 'providers');
      return sendJson(res, 200, { operator: sanitizeAccount(db.providers[idx]) });
    }

    if (req.method === 'POST' && pathname === '/api/fleet') {
      const auth = extractAuth(req, url);
      if (!auth || auth.role !== 'provider' || !auth.verified) {
        return sendJson(res, 401, { error: 'Verified operator authorization required.' });
      }
      const provider = db.providers.find((p) => p.id === auth.sub);
      if (!provider) return sendJson(res, 404, { error: 'Operator not found.' });
      const body = await parseBody(req);
      const plateNumber = String(body.plateNumber || '').trim().toUpperCase();
      const brandName = String(body.brandName || '').trim();
      const terminal = String(body.terminal || '').trim();
      const state = String(body.state || '').trim();
      const driverName = String(body.driverName || '').trim();
      const driverPhone = String(body.driverPhone || '').trim();

      if (!plateNumber || !brandName || !terminal || !state || !driverName || !driverPhone) {
        return sendJson(res, 400, { error: 'All vehicle & driver fields are required.' });
      }
      if (db.fleet.some((f) => f.plateNumber === plateNumber)) {
        return sendJson(res, 409, { error: `Vehicle ${plateNumber} is already registered.` });
      }

      const vehicle = {
        id: `flt-${Date.now()}`,
        providerId: provider.id,
        providerName: provider.name,
        plateNumber,
        brandName,
        terminal,
        state,
        driverName,
        driverPhone,
        totalSeats: Number(body.totalSeats) || 14,
        status: 'Active',
        image: '/images/fleet/executive-coach.jpg',
        createdAt: new Date().toISOString(),
      };
      db.fleet.unshift(vehicle);
      writeDb(db, 'fleet');
      return sendJson(res, 201, { vehicle });
    }

    if (req.method === 'PATCH' && pathname.startsWith('/api/fleet/')) {
      const auth = extractAuth(req, url);
      if (!auth || auth.role !== 'provider') return sendJson(res, 401, { error: 'Unauthorized.' });
      const id = pathname.replace('/api/fleet/', '');
      const idx = db.fleet.findIndex((f) => f.id === id && f.providerId === auth.sub);
      if (idx === -1) return sendJson(res, 404, { error: 'Vehicle not found.' });
      const patch = await parseBody(req);
      db.fleet[idx] = { ...db.fleet[idx], ...patch };
      writeDb(db, 'fleet');
      return sendJson(res, 200, { vehicle: db.fleet[idx] });
    }

    if (req.method === 'POST' && pathname === '/api/schedules') {
      const auth = extractAuth(req, url);
      if (!auth || auth.role !== 'provider' || !auth.verified) {
        return sendJson(res, 401, { error: 'Verified operator authorization required.' });
      }
      const body = await parseBody(req);
      const vehicle = db.fleet.find((f) => f.id === body.fleetId && f.providerId === auth.sub);
      if (!vehicle) return sendJson(res, 404, { error: 'Select a registered fleet vehicle first.' });
      const provider = db.providers.find((p) => p.id === auth.sub);
      const driverName = String(body.driverName || '').trim();
      const driverPhone = String(body.driverPhone || '').trim();
      if (!driverName || !driverPhone) {
        return sendJson(res, 400, { error: 'Driver name and phone number are required for dispatch.' });
      }

      const schedule = {
        id: `sch-${Date.now()}`,
        providerId: vehicle.providerId,
        operatorName: provider?.name || vehicle.providerName,
        operatorCode: provider?.code || 'OPS',
        fleetId: vehicle.id,
        plateNumber: vehicle.plateNumber,
        brandName: vehicle.brandName,
        terminal: vehicle.terminal,
        state: vehicle.state,
        driverName,
        driverPhone,
        origin: body.origin || 'Lagos',
        destination: body.destination || 'Ibadan',
        route: `${body.origin || 'Lagos'} (${vehicle.terminal}) → ${body.destination || 'Ibadan'}`,
        date: body.date,
        departureTime: body.departureTime,
        fare: Number(body.fare) || 7500,
        totalSeats: vehicle.totalSeats || 14,
        bookedSeats: 0,
        occupiedSeats: [],
        terminalBay: body.terminalBay || 'Bay 1',
        status: 'Boarding',
        createdAt: new Date().toISOString(),
      };
      db.schedules.unshift(schedule);
      writeDb(db, 'schedules');
      return sendJson(res, 201, { schedule });
    }

    if (req.method === 'PATCH' && pathname.startsWith('/api/schedules/')) {
      const auth = extractAuth(req, url);
      if (!auth || auth.role !== 'provider') return sendJson(res, 401, { error: 'Unauthorized.' });
      const id = pathname.replace('/api/schedules/', '');
      const idx = db.schedules.findIndex((s) => s.id === id && s.providerId === auth.sub);
      if (idx === -1) return sendJson(res, 404, { error: 'Schedule not found.' });
      const patch = await parseBody(req);
      const { plateNumber: _locked, ...safePatch } = patch;
      db.schedules[idx] = { ...db.schedules[idx], ...safePatch };
      writeDb(db, 'schedules');
      return sendJson(res, 200, { schedule: db.schedules[idx] });
    }

    if (req.method === 'POST' && pathname === '/api/trips') {
      const auth = extractAuth(req, url);
      if (!auth || auth.role !== 'traveler' || !auth.verified) {
        return sendJson(res, 401, { error: 'Verified traveler authorization required.' });
      }
      const body = await parseBody(req);
      const trip = {
        ...body,
        userId: auth.sub,
        id: `trip-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      db.trips.unshift(trip);
      writeDb(db, 'trips');
      return sendJson(res, 201, { trip });
    }

    if (req.method === 'PATCH' && pathname.startsWith('/api/trips/')) {
      const auth = extractAuth(req, url);
      if (!auth || auth.role !== 'traveler') return sendJson(res, 401, { error: 'Unauthorized.' });
      const id = pathname.replace('/api/trips/', '');
      const idx = db.trips.findIndex((t) => t.id === id && t.userId === auth.sub);
      if (idx === -1) return sendJson(res, 404, { error: 'Trip not found.' });
      const patch = await parseBody(req);
      db.trips[idx] = { ...db.trips[idx], ...patch };
      writeDb(db, 'trips');
      return sendJson(res, 200, { trip: db.trips[idx] });
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/trips/')) {
      const auth = extractAuth(req, url);
      if (!auth || auth.role !== 'traveler') return sendJson(res, 401, { error: 'Unauthorized.' });
      const id = pathname.replace('/api/trips/', '');
      db.trips = db.trips.filter((t) => !(t.id === id && t.userId === auth.sub));
      writeDb(db, 'trips');
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname === '/api/bookings') {
      const auth = extractAuth(req, url);
      if (!auth || auth.role !== 'traveler' || !auth.verified) {
        return sendJson(res, 401, { error: 'Verified traveler authorization required.' });
      }
      const body = await parseBody(req);
      const schedule = db.schedules.find((s) => s.id === body.scheduleId);
      if (!schedule) return sendJson(res, 404, { error: 'Dispatched bus schedule not found.' });
      const seat = String(body.seat || '1A');
      if ((schedule.occupiedSeats || []).includes(seat)) {
        return sendJson(res, 409, { error: `Seat ${seat} was already booked.` });
      }
      schedule.occupiedSeats = [...(schedule.occupiedSeats || []), seat];
      schedule.bookedSeats = schedule.occupiedSeats.length;

      const serviceFee = 350;
      const receiptNumber = `RCP-${Date.now().toString().slice(-6)}`;
      const booking = {
        id: `bk-${Date.now()}`,
        userId: auth.sub,
        tripId: body.tripId,
        scheduleId: schedule.id,
        providerId: schedule.providerId,
        operatorName: schedule.operatorName,
        plateNumber: schedule.plateNumber,
        driverName: schedule.driverName,
        driverPhone: schedule.driverPhone,
        route: schedule.route,
        terminal: `${schedule.terminal}, ${schedule.state}`,
        departureTime: schedule.departureTime,
        date: schedule.date,
        seat,
        passengerName: body.passengerName,
        passengerPhone: body.passengerPhone,
        fare: schedule.fare,
        serviceFee,
        total: schedule.fare + serviceFee,
        paymentMethod: body.paymentMethod || 'Card',
        paymentSummary: body.paymentSummary || 'Card Payment Verified',
        payerName: body.payerName || body.passengerName,
        receiptNumber,
        paidAt: new Date().toISOString(),
        status: 'Confirmed',
        ticketCode: `TS-${Math.floor(10000 + Math.random() * 89999)}`,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      db.bookings.unshift(booking);

      if (body.tripId) {
        const tIdx = db.trips.findIndex((t) => t.id === body.tripId && t.userId === auth.sub);
        if (tIdx !== -1) {
          db.trips[tIdx] = {
            ...db.trips[tIdx],
            bookingId: booking.id,
            departureTime: schedule.departureTime,
            status: db.trips[tIdx].status === 'Draft' ? 'Planned' : db.trips[tIdx].status,
            readiness: Math.max(db.trips[tIdx].readiness || 80, 95),
          };
        }
      }

      writeDb(db, 'bookings');
      return sendJson(res, 201, { booking });
    }

    if (req.method === 'PATCH' && pathname.startsWith('/api/bookings/')) {
      const auth = extractAuth(req, url);
      if (!auth || !['traveler', 'provider'].includes(auth.role)) {
        return sendJson(res, 401, { error: 'Unauthorized.' });
      }
      const id = pathname.replace('/api/bookings/', '');
      const idx = db.bookings.findIndex((b) => b.id === id);
      if (idx === -1) return sendJson(res, 404, { error: 'Booking not found.' });
      const prev = db.bookings[idx];
      if (auth.role === 'traveler' && prev.userId !== auth.sub) return sendJson(res, 403, { error: 'Forbidden.' });
      if (auth.role === 'provider' && prev.providerId !== auth.sub) return sendJson(res, 403, { error: 'Forbidden.' });

      const patch = await parseBody(req);
      db.bookings[idx] = { ...prev, ...patch };
      if (patch.status === 'Cancelled' && prev.scheduleId) {
        const sch = db.schedules.find((s) => s.id === prev.scheduleId);
        if (sch) {
          sch.occupiedSeats = (sch.occupiedSeats || []).filter((s) => s !== prev.seat);
          sch.bookedSeats = sch.occupiedSeats.length;
        }
      }
      writeDb(db, 'bookings');
      return sendJson(res, 200, { booking: db.bookings[idx] });
    }

    if (req.method === 'POST' && pathname === '/api/alerts') {
      const auth = extractAuth(req, url);
      if (!auth || !['admin', 'traveler'].includes(auth.role)) {
        return sendJson(res, 401, { error: 'Authentication required.' });
      }
      const body = await parseBody(req);
      const alert = {
        id: `alt-${Date.now()}`,
        category: body.category || 'Safety',
        severity: body.severity || 'Caution',
        title: body.title,
        corridor: body.corridor,
        body: body.body,
        status: 'Published',
        timeAgo: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        createdAt: new Date().toISOString(),
      };
      db.alerts.unshift(alert);
      writeDb(db, 'alerts');
      return sendJson(res, 201, { alert });
    }

    if (req.method === 'PATCH' && pathname.startsWith('/api/alerts/')) {
      const auth = extractAuth(req, url);
      if (!auth || auth.role !== 'admin') return sendJson(res, 403, { error: 'Admin authorization required.' });
      const id = pathname.replace('/api/alerts/', '');
      const idx = db.alerts.findIndex((a) => a.id === id);
      if (idx === -1) return sendJson(res, 404, { error: 'Alert not found.' });
      const patch = await parseBody(req);
      db.alerts[idx] = { ...db.alerts[idx], ...patch };
      writeDb(db, 'alerts');
      return sendJson(res, 200, { alert: db.alerts[idx] });
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/alerts/')) {
      const auth = extractAuth(req, url);
      if (!auth || auth.role !== 'admin') return sendJson(res, 403, { error: 'Admin authorization required.' });
      const id = pathname.replace('/api/alerts/', '');
      db.alerts = db.alerts.filter((a) => a.id !== id);
      writeDb(db, 'alerts');
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname === '/api/content') {
      const auth = extractAuth(req, url);
      if (!auth || auth.role !== 'admin') return sendJson(res, 403, { error: 'Admin authorization required.' });
      const body = await parseBody(req);
      const item = {
        id: `cnt-${Date.now()}`,
        title: body.title,
        category: body.category || 'Editorial Guide',
        corridor: body.corridor || 'Nigeria',
        published: body.published ?? true,
        updatedAt: new Date().toLocaleDateString(),
        image: body.image || '/images/content/lagos-waterfront-cover.jpg',
        excerpt: body.excerpt || '',
      };
      db.content.unshift(item);
      writeDb(db, 'content');
      return sendJson(res, 201, { item });
    }

    if (req.method === 'PATCH' && pathname.startsWith('/api/content/')) {
      const auth = extractAuth(req, url);
      if (!auth || auth.role !== 'admin') return sendJson(res, 403, { error: 'Admin authorization required.' });
      const id = pathname.replace('/api/content/', '');
      const idx = db.content.findIndex((c) => c.id === id);
      if (idx === -1) return sendJson(res, 404, { error: 'Content item not found.' });
      const patch = await parseBody(req);
      db.content[idx] = { ...db.content[idx], ...patch };
      writeDb(db, 'content');
      return sendJson(res, 200, { item: db.content[idx] });
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/content/')) {
      const auth = extractAuth(req, url);
      if (!auth || auth.role !== 'admin') return sendJson(res, 403, { error: 'Admin authorization required.' });
      const id = pathname.replace('/api/content/', '');
      db.content = db.content.filter((c) => c.id !== id);
      writeDb(db, 'content');
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'PATCH' && pathname === '/api/flags') {
      const auth = extractAuth(req, url);
      if (!auth || auth.role !== 'admin') return sendJson(res, 403, { error: 'Admin authorization required.' });
      const patch = await parseBody(req);
      db.flags = { ...db.flags, ...patch };
      writeDb(db, 'flags');
      return sendJson(res, 200, { flags: db.flags });
    }

    return sendJson(res, 404, { error: 'Endpoint not found' });
  } catch (err) {
    return sendJson(res, 500, { error: err?.message || 'Internal server error' });
  }
});

server.listen(PORT, () => {
  console.log(`TravelSense API listening on http://localhost:${PORT}`);
});
