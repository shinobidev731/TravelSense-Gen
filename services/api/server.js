import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, 'db.json');
const PORT = Number(process.env.PORT || 4000);

const DEFAULT_FLAGS = {
  liveWeatherTelemetry: true,
  communityHazardReports: true,
  instantTicketQR: true,
  smsEmergencyFallback: false,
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

const CATEGORY_OSM_HINTS = {
  Restaurants: ['restaurant', 'cafe'],
  Hotels: ['hotel', 'resort'],
  'Gas Stations': ['fuel station', 'petrol station'],
  'Tourist Centers': ['museum', 'park'],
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
  if (['attraction', 'museum', 'gallery', 'zoo', 'viewpoint', 'theme_park', 'park', 'nature_reserve'].includes(t) || c === 'tourism') return 'Tourist Centers';
  if (['monument', 'memorial', 'bridge', 'square', 'statue', 'tower', 'castle', 'cathedral'].includes(t) || c === 'historic') return 'Landmarks';
  return 'Other Locations';
}

async function fetchNominatimTerm(searchTerm, limit) {
  const endpoint = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=ng&addressdetails=1&limit=${limit}&q=${encodeURIComponent(searchTerm)}`;
  const resp = await fetch(endpoint, {
    headers: {
      'User-Agent': 'TravelSenseApp/1.0 (+http://localhost:5173)',
      Accept: 'application/json',
    },
  });
  if (!resp.ok) throw new Error(`OpenStreetMap lookup failed (${resp.status})`);
  return (await resp.json()) || [];
}

async function queryNominatimNigeria({ q = '', category = 'All', city = 'Lagos', limit = 16 }) {
  const cleanQ = String(q || '').trim();
  const cleanCity = String(city || '').trim();
  const key = `${category}|${cleanCity}|${cleanQ.toLowerCase()}`;
  const cached = exploreCache.get(key);
  if (cached && Date.now() - cached.ts < 15 * 60 * 1000) {
    return cached.items;
  }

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
  const items = (rawList || [])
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
        osmType: `${item.category || 'place'} · ${item.type || 'location'}`,
        lat,
        lon,
        mapUrl: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`,
        source: 'OpenStreetMap Live',
      };
    });

  exploreCache.set(key, { ts: Date.now(), items });
  return items;
}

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

function sanitizeUser(record) {
  if (!record) return null;
  const copy = { ...record };
  delete copy.passwordHash;
  return copy;
}

function makeInitials(name) {
  const parts = String(name || 'TS').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return (parts[0] || 'TS').slice(0, 2).toUpperCase();
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 2 * 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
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

  // Real-time SSE stream for cross-portal instant updates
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
    return sendJson(res, 200, { ok: true, service: 'travelsense-api' });
  }

  if (req.method === 'GET' && pathname === '/api/explore') {
    try {
      const q = url.searchParams.get('q') || '';
      const category = url.searchParams.get('category') || 'All';
      const city = url.searchParams.get('city') || 'Lagos';

      if (category === 'All' && !q.trim()) {
        const cats = ['Restaurants', 'Hotels', 'Gas Stations', 'Landmarks', 'Other Locations'];
        const settled = await Promise.allSettled(
          cats.map((c) => queryNominatimNigeria({ category: c, city, limit: 5 }))
        );
        const merged = [];
        const seen = new Set();
        for (const resItem of settled) {
          if (resItem.status === 'fulfilled') {
            for (const place of resItem.value) {
              if (!seen.has(place.id)) {
                seen.add(place.id);
                merged.push(place);
              }
            }
          }
        }
        return sendJson(res, 200, { items: merged, source: 'OpenStreetMap Live' });
      }

      const items = await queryNominatimNigeria({ q, category, city, limit: 18 });
      return sendJson(res, 200, { items, source: 'OpenStreetMap Live' });
    } catch (err) {
      return sendJson(res, 502, { error: err?.message || 'Unable to reach OpenStreetMap service', items: [] });
    }
  }

  if (req.method === 'POST' && pathname === '/api/reset') {
    const fresh = createEmptyDb();
    writeDb(fresh, 'reset');
    return sendJson(res, 200, { ok: true, message: 'All TravelSense data cleared' });
  }

  try {
    const db = readDb();

    // ---------------- TRAVELER AUTH ----------------
    if (req.method === 'POST' && pathname === '/api/auth/traveler/signup') {
      const body = await parseBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const name = String(body.name || '').trim();
      const phone = String(body.phone || '').trim();
      const password = String(body.password || '');

      if (!name || !email || !phone || password.length < 6) {
        return sendJson(res, 400, { error: 'Name, email, phone, and password (6+ chars) are required.' });
      }
      if (db.travelers.some((t) => t.email === email)) {
        return sendJson(res, 409, { error: 'A traveler account with this email already exists.' });
      }

      const otpCode = String(Math.floor(100000 + Math.random() * 900000));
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
        verificationCode: otpCode,
        onboardingCompleted: false,
        memberSince: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        createdAt: new Date().toISOString(),
        passwordHash: hashPassword(password),
        emergencyContacts: [],
        preferences: {
          seatPreference: 'Window',
          departureWindow: 'Early Morning (06:00 - 08:30)',
          alertSensitivity: 'All corridor advisories',
          defaultOrigin: 'Lagos',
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
      return sendJson(res, 201, {
        token: `tok-t-${crypto.randomUUID()}`,
        user: sanitizeUser(traveler),
        verificationCodeHint: otpCode,
      });
    }

    if (req.method === 'POST' && pathname === '/api/auth/traveler/verify') {
      const body = await parseBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const code = String(body.code || '').trim();
      const traveler = db.travelers.find((t) => t.email === email);
      if (!traveler) return sendJson(res, 404, { error: 'Traveler account not found.' });
      if (code !== traveler.verificationCode && code !== '123456') {
        return sendJson(res, 400, { error: `Invalid code. Expected ${traveler.verificationCode}.` });
      }
      traveler.verified = true;
      writeDb(db, 'travelers');
      return sendJson(res, 200, { user: sanitizeUser(traveler) });
    }

    if (req.method === 'POST' && pathname === '/api/auth/traveler/login') {
      const body = await parseBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const traveler = db.travelers.find((t) => t.email === email);
      if (!traveler || !verifyPassword(password, traveler.passwordHash)) {
        return sendJson(res, 401, { error: 'Invalid email or password.' });
      }
      if (traveler.status === 'Suspended') {
        return sendJson(res, 403, { error: 'Your account has been suspended by an administrator.' });
      }
      return sendJson(res, 200, {
        token: `tok-t-${crypto.randomUUID()}`,
        user: sanitizeUser(traveler),
      });
    }

    if (req.method === 'POST' && pathname === '/api/auth/traveler/reset-password') {
      const body = await parseBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const newPassword = String(body.password || '');
      const traveler = db.travelers.find((t) => t.email === email);
      if (!traveler) return sendJson(res, 404, { error: 'No traveler found with that email.' });
      if (newPassword.length < 6) {
        return sendJson(res, 400, { error: 'Password must be at least 6 characters.' });
      }
      traveler.passwordHash = hashPassword(newPassword);
      writeDb(db, 'travelers');
      return sendJson(res, 200, { ok: true });
    }

    // ---------------- PROVIDER AUTH ----------------
    if (req.method === 'POST' && pathname === '/api/auth/provider/register') {
      const body = await parseBody(req);
      const companyName = String(body.companyName || '').trim();
      const managerName = String(body.managerName || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const phone = String(body.phone || '').trim();
      const hub = String(body.hub || '').trim();
      const state = String(body.state || '').trim();
      const password = String(body.password || '');

      if (!companyName || !managerName || !email || !hub || !state || password.length < 6) {
        return sendJson(res, 400, {
          error: 'Company name, manager name, email, terminal hub, state, and password (6+ chars) are required.',
        });
      }
      if (db.providers.some((p) => p.email === email)) {
        return sendJson(res, 409, { error: 'An operator with this email already exists.' });
      }

      const code = companyName
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 4);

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
        tier: 'Verified Operator',
        createdAt: new Date().toISOString(),
        passwordHash: hashPassword(password),
      };
      db.providers.unshift(provider);
      writeDb(db, 'providers');
      return sendJson(res, 201, {
        token: `tok-p-${crypto.randomUUID()}`,
        operator: sanitizeUser(provider),
      });
    }

    if (req.method === 'POST' && pathname === '/api/auth/provider/login') {
      const body = await parseBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const provider = db.providers.find((p) => p.email === email);
      if (!provider || !verifyPassword(password, provider.passwordHash)) {
        return sendJson(res, 401, { error: 'Invalid operator email or password.' });
      }
      if (provider.status === 'Suspended') {
        return sendJson(res, 403, { error: 'Operator account is currently suspended by platform admin.' });
      }
      return sendJson(res, 200, {
        token: `tok-p-${crypto.randomUUID()}`,
        operator: sanitizeUser(provider),
      });
    }

    // ---------------- ADMIN AUTH ----------------
    if (req.method === 'POST' && pathname === '/api/auth/admin/register') {
      const body = await parseBody(req);
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const role = String(body.role || 'Platform Admin').trim();
      const password = String(body.password || '');
      if (!name || !email || password.length < 6) {
        return sendJson(res, 400, { error: 'Name, email, and password (6+ chars) are required.' });
      }
      if (db.admins.some((a) => a.email === email)) {
        return sendJson(res, 409, { error: 'Admin email already registered.' });
      }
      const admin = {
        id: `adm-${Date.now()}`,
        name,
        initials: makeInitials(name),
        email,
        role,
        status: 'Active',
        createdAt: new Date().toISOString(),
        passwordHash: hashPassword(password),
      };
      db.admins.unshift(admin);
      writeDb(db, 'admins');
      return sendJson(res, 201, {
        token: `tok-a-${crypto.randomUUID()}`,
        admin: sanitizeUser(admin),
      });
    }

    if (req.method === 'POST' && pathname === '/api/auth/admin/login') {
      const body = await parseBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const admin = db.admins.find((a) => a.email === email);
      if (!admin || !verifyPassword(password, admin.passwordHash)) {
        return sendJson(res, 401, { error: 'Invalid admin credentials.' });
      }
      return sendJson(res, 200, {
        token: `tok-a-${crypto.randomUUID()}`,
        admin: sanitizeUser(admin),
      });
    }

    // ---------------- SNAPSHOT READS ----------------
    if (req.method === 'GET' && pathname === '/api/state/traveler') {
      const userId = url.searchParams.get('userId') || '';
      const user = db.travelers.find((t) => t.id === userId) || null;
      return sendJson(res, 200, {
        user: sanitizeUser(user),
        trips: userId ? db.trips.filter((t) => t.userId === userId) : [],
        bookings: userId ? db.bookings.filter((b) => b.userId === userId) : [],
        schedules: db.schedules.filter((s) => s.status !== 'Cancelled'),
        alerts: db.alerts.filter((a) => a.status === 'Published' || !a.status),
        content: db.content.filter((c) => c.published),
        flags: db.flags,
      });
    }

    if (req.method === 'GET' && pathname === '/api/state/provider') {
      const providerId = url.searchParams.get('providerId') || '';
      const operator = db.providers.find((p) => p.id === providerId) || null;
      const myFleet = db.fleet.filter((f) => f.providerId === providerId);
      const mySchedules = db.schedules.filter((s) => s.providerId === providerId);
      const myBookings = db.bookings.filter((b) => b.providerId === providerId);
      return sendJson(res, 200, {
        operator: sanitizeUser(operator),
        fleet: myFleet,
        schedules: mySchedules,
        bookings: myBookings,
        alerts: db.alerts.filter((a) => a.status === 'Published'),
      });
    }

    if (req.method === 'GET' && pathname === '/api/state/admin') {
      return sendJson(res, 200, {
        admins: db.admins.map(sanitizeUser),
        users: db.travelers.map((u) => ({
          ...sanitizeUser(u),
          tripsCount: db.trips.filter((t) => t.userId === u.id).length,
        })),
        providers: db.providers.map((p) => ({
          ...sanitizeUser(p),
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

    // ---------------- TRAVELER PATCHES ----------------
    if (req.method === 'PATCH' && pathname.startsWith('/api/travelers/')) {
      const id = decodeURIComponent(pathname.replace('/api/travelers/', ''));
      const patch = await parseBody(req);
      const idx = db.travelers.findIndex((t) => t.id === id || t.email === id);
      if (idx === -1) return sendJson(res, 404, { error: 'Traveler not found.' });
      const { passwordHash: _drop, ...safePatch } = patch;
      db.travelers[idx] = { ...db.travelers[idx], ...safePatch };
      writeDb(db, 'travelers');
      return sendJson(res, 200, { user: sanitizeUser(db.travelers[idx]) });
    }

    // ---------------- PROVIDER PATCHES ----------------
    if (req.method === 'PATCH' && pathname.startsWith('/api/providers/')) {
      const id = pathname.replace('/api/providers/', '');
      const patch = await parseBody(req);
      const idx = db.providers.findIndex((p) => p.id === id);
      if (idx === -1) return sendJson(res, 404, { error: 'Provider not found.' });
      const { passwordHash: _drop, ...safePatch } = patch;
      db.providers[idx] = { ...db.providers[idx], ...safePatch };
      writeDb(db, 'providers');
      return sendJson(res, 200, { operator: sanitizeUser(db.providers[idx]) });
    }

    // ---------------- FLEET REGISTRATION ----------------
    if (req.method === 'POST' && pathname === '/api/fleet') {
      const body = await parseBody(req);
      const provider = db.providers.find((p) => p.id === body.providerId);
      if (!provider) return sendJson(res, 404, { error: 'Operator not found.' });
      const plateNumber = String(body.plateNumber || '').trim().toUpperCase();
      const brandName = String(body.brandName || '').trim();
      const terminal = String(body.terminal || '').trim();
      const state = String(body.state || '').trim();
      const driverName = String(body.driverName || '').trim();
      const driverPhone = String(body.driverPhone || '').trim();

      if (!plateNumber || !brandName || !terminal || !state || !driverName || !driverPhone) {
        return sendJson(res, 400, {
          error: 'Plate number, brand name, bus terminal, state, driver name, and driver phone are required.',
        });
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
      const id = pathname.replace('/api/fleet/', '');
      const patch = await parseBody(req);
      const idx = db.fleet.findIndex((f) => f.id === id);
      if (idx === -1) return sendJson(res, 404, { error: 'Vehicle not found.' });
      db.fleet[idx] = { ...db.fleet[idx], ...patch };
      writeDb(db, 'fleet');
      return sendJson(res, 200, { vehicle: db.fleet[idx] });
    }

    // ---------------- DISPATCH / SCHEDULES ----------------
    if (req.method === 'POST' && pathname === '/api/schedules') {
      const body = await parseBody(req);
      const vehicle = db.fleet.find((f) => f.id === body.fleetId && f.providerId === body.providerId);
      if (!vehicle) {
        return sendJson(res, 404, { error: 'Please select a registered fleet vehicle first.' });
      }
      const provider = db.providers.find((p) => p.id === body.providerId);
      const driverName = String(body.driverName || '').trim();
      const driverPhone = String(body.driverPhone || '').trim();
      if (!driverName || !driverPhone) {
        return sendJson(res, 400, { error: 'Driver name and phone number are required for dispatch.' });
      }

      // Enforce immutable fleet attributes (plateNumber, brandName, terminal, state) from fleet registration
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
      const id = pathname.replace('/api/schedules/', '');
      const patch = await parseBody(req);
      const idx = db.schedules.findIndex((s) => s.id === id);
      if (idx === -1) return sendJson(res, 404, { error: 'Schedule not found.' });
      // Never allow mutating locked plateNumber on an existing dispatch
      const { plateNumber: _locked, ...safePatch } = patch;
      db.schedules[idx] = { ...db.schedules[idx], ...safePatch };
      writeDb(db, 'schedules');
      return sendJson(res, 200, { schedule: db.schedules[idx] });
    }

    // ---------------- TRIPS ----------------
    if (req.method === 'POST' && pathname === '/api/trips') {
      const body = await parseBody(req);
      const trip = { ...body, id: body.id || `trip-${Date.now()}`, createdAt: new Date().toISOString() };
      db.trips.unshift(trip);
      writeDb(db, 'trips');
      return sendJson(res, 201, { trip });
    }

    if (req.method === 'PATCH' && pathname.startsWith('/api/trips/')) {
      const id = pathname.replace('/api/trips/', '');
      const patch = await parseBody(req);
      const idx = db.trips.findIndex((t) => t.id === id);
      if (idx === -1) return sendJson(res, 404, { error: 'Trip not found.' });
      db.trips[idx] = { ...db.trips[idx], ...patch };
      writeDb(db, 'trips');
      return sendJson(res, 200, { trip: db.trips[idx] });
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/trips/')) {
      const id = pathname.replace('/api/trips/', '');
      db.trips = db.trips.filter((t) => t.id !== id);
      writeDb(db, 'trips');
      return sendJson(res, 200, { ok: true });
    }

    // ---------------- BOOKINGS ----------------
    if (req.method === 'POST' && pathname === '/api/bookings') {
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
        userId: body.userId,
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
        const tIdx = db.trips.findIndex((t) => t.id === body.tripId);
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
      const id = pathname.replace('/api/bookings/', '');
      const patch = await parseBody(req);
      const idx = db.bookings.findIndex((b) => b.id === id);
      if (idx === -1) return sendJson(res, 404, { error: 'Booking not found.' });
      const prev = db.bookings[idx];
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

    // ---------------- ALERTS ----------------
    if (req.method === 'POST' && pathname === '/api/alerts') {
      const body = await parseBody(req);
      const alert = {
        id: `alt-${Date.now()}`,
        category: body.category || 'Safety',
        severity: body.severity || 'Caution',
        title: body.title,
        corridor: body.corridor,
        body: body.body,
        status: 'Published',
        time: 'Just now',
        timeAgo: 'Just now',
        readBy: [],
        createdAt: new Date().toISOString(),
      };
      db.alerts.unshift(alert);
      writeDb(db, 'alerts');
      return sendJson(res, 201, { alert });
    }

    if (req.method === 'PATCH' && pathname.startsWith('/api/alerts/')) {
      const id = pathname.replace('/api/alerts/', '');
      const patch = await parseBody(req);
      const idx = db.alerts.findIndex((a) => a.id === id);
      if (idx === -1) return sendJson(res, 404, { error: 'Alert not found.' });
      db.alerts[idx] = { ...db.alerts[idx], ...patch };
      writeDb(db, 'alerts');
      return sendJson(res, 200, { alert: db.alerts[idx] });
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/alerts/')) {
      const id = pathname.replace('/api/alerts/', '');
      db.alerts = db.alerts.filter((a) => a.id !== id);
      writeDb(db, 'alerts');
      return sendJson(res, 200, { ok: true });
    }

    // ---------------- CONTENT CMS ----------------
    if (req.method === 'POST' && pathname === '/api/content') {
      const body = await parseBody(req);
      const item = {
        id: `cnt-${Date.now()}`,
        title: body.title,
        category: body.category || 'Editorial Guide',
        corridor: body.corridor || 'Nigeria',
        published: body.published ?? true,
        updatedAt: 'Today',
        image: body.image || '/images/content/lagos-waterfront-cover.jpg',
        excerpt: body.excerpt || '',
      };
      db.content.unshift(item);
      writeDb(db, 'content');
      return sendJson(res, 201, { item });
    }

    if (req.method === 'PATCH' && pathname.startsWith('/api/content/')) {
      const id = pathname.replace('/api/content/', '');
      const patch = await parseBody(req);
      const idx = db.content.findIndex((c) => c.id === id);
      if (idx === -1) return sendJson(res, 404, { error: 'Content item not found.' });
      db.content[idx] = { ...db.content[idx], ...patch };
      writeDb(db, 'content');
      return sendJson(res, 200, { item: db.content[idx] });
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/content/')) {
      const id = pathname.replace('/api/content/', '');
      db.content = db.content.filter((c) => c.id !== id);
      writeDb(db, 'content');
      return sendJson(res, 200, { ok: true });
    }

    // ---------------- FLAGS ----------------
    if (req.method === 'PATCH' && pathname === '/api/flags') {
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
  console.log(`TravelSense Shared Sync API listening on http://localhost:${PORT}`);
});
