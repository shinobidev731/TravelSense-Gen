function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildQrRects(seedText, originX, originY, cellSize = 6) {
  const seed = String(seedText || 'TS-00000');
  const size = 15;
  let rects = '';
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inTopLeft = r < 4 && c < 4;
      const inTopRight = r < 4 && c >= size - 4;
      const inBotLeft = r >= size - 4 && c < 4;
      const isFinder =
        inTopLeft || inTopRight || inBotLeft
          ? r === 0 || c === 0 || r === 3 || c === 3 || r === size - 1 || c === size - 1 || r === size - 4 || c === size - 4
          : ((seed.charCodeAt((r * 7 + c) % seed.length) + r * 3 + c * 5) % 2 === 0);
      if (isFinder) {
        rects += `<rect x="${originX + c * cellSize}" y="${originY + r * cellSize}" width="${cellSize}" height="${cellSize}" fill="#082052"/>`;
      }
    }
  }
  return rects;
}

export function buildTicketSvgString(booking) {
  const code = esc(booking.ticketCode || 'TS-88412');
  const operator = esc(booking.operatorName || 'Verified Bus Operator');
  const route = esc(booking.route || 'Lagos → Ibadan');
  const passenger = esc(booking.passengerName || 'Traveler');
  const plate = esc(booking.plateNumber || 'PENDING');
  const driver = esc(booking.driverName || 'Assigned Driver');
  const seat = esc(booking.seat || '1A');
  const date = esc(booking.date || '');
  const time = esc(booking.departureTime || '06:30 AM');
  const terminal = esc(booking.terminal || 'Main Hub Terminal');
  const receipt = esc(booking.receiptNumber || 'RCP-0001');
  const qr = buildQrRects(booking.ticketCode || 'TS-0000', 672, 146, 6.5);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="840" height="390" viewBox="0 0 840 390" role="img" aria-label="TravelSense Boarding Ticket ${code}">
  <defs>
    <linearGradient id="tsHeaderGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#082052"/>
      <stop offset="100%" stop-color="#014BAA"/>
    </linearGradient>
    <pattern id="tsTicketWatermark" width="210" height="110" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
      <text x="14" y="58" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="22" font-weight="800" fill="#082052" fill-opacity="0.065">TravelSense</text>
    </pattern>
  </defs>
  <rect width="840" height="390" rx="24" fill="#FFFFFF" stroke="#DDE4F0" stroke-width="2"/>
  <rect y="92" width="840" height="298" rx="24" fill="url(#tsTicketWatermark)"/>
  <path d="M0 24 C0 10.745 10.745 0 24 0 H816 C829.255 0 840 10.745 840 24 V92 H0 V24 Z" fill="url(#tsHeaderGrad)"/>
  <text x="32" y="42" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="22" font-weight="800" fill="#FFFFFF">TravelSense E-Ticket</text>
  <text x="32" y="68" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="13" font-weight="600" fill="#BFDBFE">${operator} · Verified Intercity Boarding Pass</text>
  <rect x="640" y="26" width="168" height="40" rx="12" fill="#FFFFFF" fill-opacity="0.16"/>
  <text x="724" y="52" text-anchor="middle" font-family="monospace" font-size="17" font-weight="800" fill="#34D399">${code}</text>

  <!-- Perforation line between left pass details and right QR stub -->
  <line x1="615" y1="108" x2="615" y2="368" stroke="#CBD5E1" stroke-width="2" stroke-dasharray="7 6"/>
  <circle cx="615" cy="92" r="10" fill="#F5F7FB"/>
  <circle cx="615" cy="390" r="10" fill="#F5F7FB"/>

  <!-- Corridor Banner -->
  <text x="32" y="132" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="11" font-weight="700" fill="#4B5B7C">CORRIDOR ROUTE</text>
  <text x="32" y="160" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="22" font-weight="800" fill="#082052">${route}</text>

  <!-- Row 1 Fields -->
  <text x="32" y="205" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="11" font-weight="700" fill="#4B5B7C">PASSENGER</text>
  <text x="32" y="226" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="15" font-weight="700" fill="#0C1A3A">${passenger}</text>

  <text x="235" y="205" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="11" font-weight="700" fill="#4B5B7C">DEPARTURE DATE &amp; TIME</text>
  <text x="235" y="226" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="15" font-weight="700" fill="#0C1A3A">${date} · ${time}</text>

  <text x="470" y="205" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="11" font-weight="700" fill="#4B5B7C">SEAT</text>
  <rect x="470" y="212" width="76" height="28" rx="8" fill="#EBF2FF"/>
  <text x="508" y="231" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="15" font-weight="800" fill="#014BAA">${seat}</text>

  <!-- Row 2 Fields -->
  <text x="32" y="275" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="11" font-weight="700" fill="#4B5B7C">LOCKED VEHICLE PLATE</text>
  <text x="32" y="296" font-family="monospace" font-size="16" font-weight="800" fill="#082052">${plate}</text>

  <text x="235" y="275" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="11" font-weight="700" fill="#4B5B7C">ASSIGNED DRIVER</text>
  <text x="235" y="296" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="14" font-weight="700" fill="#0C1A3A">${driver}</text>

  <text x="32" y="338" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="11" font-weight="700" fill="#4B5B7C">BOARDING TERMINAL</text>
  <text x="32" y="358" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="14" font-weight="600" fill="#0C1A3A">${terminal}</text>

  <text x="470" y="338" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="11" font-weight="700" fill="#4B5B7C">RECEIPT REF</text>
  <text x="470" y="358" font-family="monospace" font-size="13" font-weight="700" fill="#0F7855">${receipt}</text>

  <!-- Right Stub QR Code -->
  <text x="726" y="130" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="11" font-weight="800" fill="#082052">SCAN AT GATE</text>
  <rect x="658" y="138" width="128" height="128" rx="12" fill="#F8FAFC" stroke="#DDE4F0"/>
  ${qr}
  <rect x="664" y="286" width="116" height="28" rx="14" fill="#ECFDF5" stroke="#A7F3D0"/>
  <text x="722" y="304" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="11" font-weight="800" fill="#0F7855">CONFIRMED</text>
  <text x="722" y="342" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="10" font-weight="600" fill="#4B5B7C">Valid ID required at bay</text>
</svg>`;
}

export function buildReceiptSvgString(booking) {
  const receipt = esc(booking.receiptNumber || 'RCP-0001');
  const code = esc(booking.ticketCode || 'TS-88412');
  const payer = esc(booking.payerName || booking.passengerName || 'Traveler');
  const method = esc(booking.paymentMethod || 'Card');
  const summary = esc(booking.paymentSummary || 'Card Payment Verified');
  const route = esc(booking.route || 'Lagos → Ibadan');
  const operator = esc(booking.operatorName || 'Verified Bus Operator');
  const datePaid = esc((booking.paidAt || booking.createdAt || '').slice(0, 16).replace('T', ' '));
  const fare = Number(booking.fare || 0).toLocaleString();
  const fee = Number(booking.serviceFee || 350).toLocaleString();
  const total = Number(booking.total || Number(booking.fare || 0) + 350).toLocaleString();

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="840" height="520" viewBox="0 0 840 520" role="img" aria-label="TravelSense Payment Receipt ${receipt}">
  <defs>
    <pattern id="tsReceiptWatermark" width="210" height="110" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
      <text x="14" y="58" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="22" font-weight="800" fill="#082052" fill-opacity="0.065">TravelSense</text>
    </pattern>
  </defs>
  <rect width="840" height="520" rx="22" fill="#FFFFFF" stroke="#DDE4F0" stroke-width="2"/>
  <rect y="92" width="840" height="428" rx="22" fill="url(#tsReceiptWatermark)"/>
  <path d="M0 22 C0 9.85 9.85 0 22 0 H818 C830.15 0 840 9.85 840 22 V92 H0 V22 Z" fill="#082052"/>
  <text x="32" y="42" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="20" font-weight="800" fill="#FFFFFF">TravelSense Payment Receipt</text>
  <text x="32" y="66" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="12" font-weight="600" fill="#BFDBFE">Official Electronic Transaction Record</text>
  <rect x="698" y="28" width="110" height="32" rx="16" fill="#0F7855"/>
  <text x="753" y="49" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="13" font-weight="800" fill="#FFFFFF">PAID</text>

  <text x="32" y="132" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="11" font-weight="700" fill="#4B5B7C">RECEIPT NUMBER</text>
  <text x="32" y="154" font-family="monospace" font-size="16" font-weight="800" fill="#082052">${receipt}</text>

  <text x="450" y="132" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="11" font-weight="700" fill="#4B5B7C">TICKET CODE</text>
  <text x="450" y="154" font-family="monospace" font-size="16" font-weight="800" fill="#014BAA">${code}</text>

  <text x="32" y="196" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="11" font-weight="700" fill="#4B5B7C">PAID BY</text>
  <text x="32" y="216" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="14" font-weight="700" fill="#0C1A3A">${payer}</text>

  <text x="450" y="196" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="11" font-weight="700" fill="#4B5B7C">DATE &amp; TIME</text>
  <text x="450" y="216" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="14" font-weight="600" fill="#0C1A3A">${datePaid}</text>

  <text x="32" y="256" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="11" font-weight="700" fill="#4B5B7C">PAYMENT CHANNEL</text>
  <text x="32" y="276" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="14" font-weight="700" fill="#0C1A3A">${method} · ${summary}</text>

  <text x="32" y="314" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="11" font-weight="700" fill="#4B5B7C">SERVICE DETAILS</text>
  <text x="32" y="334" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="13" font-weight="600" fill="#0C1A3A">${operator} (${route})</text>

  <rect x="32" y="360" width="776" height="122" rx="14" fill="#F5F7FB" fill-opacity="0.88" stroke="#DDE4F0"/>
  <text x="52" y="390" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="13" font-weight="600" fill="#4B5B7C">Coach Seat Fare</text>
  <text x="788" y="390" text-anchor="end" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="14" font-weight="700" fill="#0C1A3A">NGN ${fare}</text>

  <text x="52" y="418" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="13" font-weight="600" fill="#4B5B7C">Manifest &amp; Safety Protection Fee</text>
  <text x="788" y="418" text-anchor="end" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="14" font-weight="700" fill="#0C1A3A">NGN ${fee}</text>

  <line x1="52" y1="436" x2="788" y2="436" stroke="#CBD5E1" stroke-dasharray="4 4"/>
  <text x="52" y="464" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="16" font-weight="800" fill="#082052">Total Amount Paid</text>
  <text x="788" y="464" text-anchor="end" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="18" font-weight="800" fill="#0F7855">NGN ${total}</text>
</svg>`;
}

export function buildCombinedTicketAndReceiptSvg(booking) {
  const code = esc(booking.ticketCode || 'TS-88412');
  const receipt = esc(booking.receiptNumber || 'RCP-0001');
  const ticketInner = buildTicketSvgString(booking).replace(/^<\?xml[^>]*\?>\s*/, '');
  const receiptInner = buildReceiptSvgString(booking).replace(/^<\?xml[^>]*\?>\s*/, '');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="880" height="1010" viewBox="0 0 880 1010" role="img" aria-label="TravelSense Ticket ${code} and Payment Receipt ${receipt}">
  <rect width="880" height="1010" fill="#FFFFFF"/>
  <text x="20" y="30" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="12" font-weight="800" letter-spacing="1" fill="#4B5B7C">DIGITAL BOARDING PASS (${code})</text>
  <g transform="translate(20, 42)">
    ${ticketInner}
  </g>
  <text x="20" y="464" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="12" font-weight="800" letter-spacing="1" fill="#4B5B7C">OFFICIAL PAYMENT RECEIPT (${receipt})</text>
  <g transform="translate(20, 476)">
    ${receiptInner}
  </g>
</svg>`;
}

export function downloadSvgFile(svgString, filename) {
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadSvgAsPng(svgString, filename, width, height) {
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.onload = () => {
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((pngBlob) => {
      if (pngBlob) {
        const pngUrl = URL.createObjectURL(pngBlob);
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = filename;
        a.click();
        setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
      }
      URL.revokeObjectURL(url);
    }, 'image/png');
  };
  img.src = url;
}

export function printTicketAndReceiptPdf(booking) {
  const ticketSvg = buildTicketSvgString(booking);
  const receiptSvg = buildReceiptSvgString(booking);
  const win = window.open('', '_blank', 'width=920,height=900');
  if (!win) return;
  win.document.write(`<!doctype html>
<html>
  <head>
    <title>TravelSense Ticket ${esc(booking.ticketCode)} & Receipt</title>
    <style>
      body { font-family: Arial, sans-serif; margin: 28px; color: #0C1A3A; background: #fff; }
      .sheet { max-width: 840px; margin: 0 auto; display: grid; gap: 28px; }
      svg { width: 100%; height: auto; display: block; }
      h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.08em; color: #4B5B7C; margin: 0 0 8px; }
      @media print { body { margin: 12px; } }
    </style>
  </head>
  <body>
    <div class="sheet">
      <div><h2>Digital Boarding Pass (${esc(booking.ticketCode)})</h2>${ticketSvg}</div>
      <div><h2>Official Payment Receipt (${esc(booking.receiptNumber)})</h2>${receiptSvg}</div>
    </div>
    <script>window.onload = function () { setTimeout(function () { window.print(); }, 250); };</script>
  </body>
</html>`);
  win.document.close();
}

export async function shareTicketDocument(booking, showToast) {
  const svgString = buildTicketSvgString(booking);
  const file = new File([svgString], `TravelSense-Ticket-${booking.ticketCode}.svg`, {
    type: 'image/svg+xml',
  });
  const text = `TravelSense Ticket ${booking.ticketCode} | Receipt ${booking.receiptNumber} | ${booking.route} · Seat ${booking.seat} · Plate ${booking.plateNumber}`;
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: `TravelSense E-Ticket ${booking.ticketCode}`,
        text,
        files: [file],
      });
      return;
    }
    if (navigator.share) {
      await navigator.share({ title: `TravelSense E-Ticket ${booking.ticketCode}`, text });
      return;
    }
  } catch {
    // Fall back to clipboard cleanly
  }
  await navigator.clipboard?.writeText(text);
  showToast?.(`Ticket & receipt details copied for sharing (${booking.ticketCode})`);
}

export function buildTripCardSvgString(trip) {
  const title = esc(trip.title || `${trip.origin} to ${trip.destination}`);
  const origin = esc(trip.origin || 'Lagos');
  const dest = esc(trip.destination || 'Ibadan');
  const date = esc(trip.date || '');
  const time = esc(trip.departureTime || '06:30 AM');
  const mode = esc(trip.mode || 'Intercity Coach');
  const route = esc(trip.routeName || 'Primary Highway Corridor');
  const weather = esc(trip.weatherSummary || 'Clear daylight corridor window');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="720" height="330" viewBox="0 0 720 330" role="img" aria-label="TravelSense Trip Briefing ${title}">
  <rect width="720" height="330" rx="22" fill="#FFFFFF" stroke="#DDE4F0" stroke-width="2"/>
  <path d="M0 22 C0 9.85 9.85 0 22 0 H698 C710.15 0 720 9.85 720 22 V88 H0 V22 Z" fill="#082052"/>
  <text x="32" y="40" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="20" font-weight="800" fill="#FFFFFF">TravelSense Corridor Briefing</text>
  <text x="32" y="64" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="13" font-weight="600" fill="#BFDBFE">${origin} to ${dest} · ${mode}</text>
  <rect x="530" y="26" width="158" height="34" rx="17" fill="#0F7855"/>
  <text x="609" y="48" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="12" font-weight="800" fill="#FFFFFF">${esc(trip.status || 'Planned')}</text>

  <text x="32" y="132" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="22" font-weight="800" fill="#082052">${title}</text>
  <text x="32" y="160" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="13" font-weight="600" fill="#4B5B7C">${route}</text>

  <rect x="32" y="185" width="205" height="62" rx="12" fill="#F5F7FB" stroke="#DDE4F0"/>
  <text x="48" y="208" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="10" font-weight="700" fill="#4B5B7C">DEPARTURE</text>
  <text x="48" y="232" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="14" font-weight="800" fill="#0C1A3A">${date} · ${time}</text>

  <rect x="255" y="185" width="433" height="62" rx="12" fill="#F5F7FB" stroke="#DDE4F0"/>
  <text x="271" y="208" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="10" font-weight="700" fill="#4B5B7C">CORRIDOR WEATHER</text>
  <text x="271" y="232" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="13" font-weight="700" fill="#014BAA">${weather.slice(0, 52)}</text>

  <text x="32" y="294" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="12" font-weight="600" fill="#0F7855">Live Readiness: ${Number(trip.readiness || 80)}% · TravelSense Verified Itinerary</text>
</svg>`;
}

export async function shareTripDocument(trip, shareUrl, showToast) {
  const svgString = buildTripCardSvgString(trip);
  const file = new File([svgString], `TravelSense-Trip-${trip.id}.svg`, {
    type: 'image/svg+xml',
  });
  const text = `TravelSense Trip: ${trip.title} (${trip.date} at ${trip.departureTime}) via ${trip.routeName} — ${shareUrl}`;
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ title: trip.title, text, files: [file] });
      return;
    }
    if (navigator.share) {
      await navigator.share({ title: trip.title, text, url: shareUrl });
      return;
    }
  } catch {
    // Fall back to clipboard
  }
  await navigator.clipboard?.writeText(text);
  showToast?.('Live trip briefing details copied for sharing');
}
