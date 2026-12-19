'use strict';

/**
 * Hajar Tours — Hardened Client-Side Aviation & AI Concierge Engine
 * Security Architecture:
 *  - Zero inline scripts / Zero eval / Strict CSP (`script-src 'self'`) compatible
 *  - Strict DOM textContent / escapeHtml sanitization (Zero-XSS)
 *  - Explicit HTTPS external host allowlist (blocks open redirects / javascript: URIs)
 *  - Honeypot anti-bot verification + submission rate limiting
 *  - Schema-validated localStorage shortlist persistence
 */

const WA_NUMBER = '96176445440';

// ==========================================================
// 0. SECURITY & SANITIZATION UTILITIES
// ==========================================================
const ALLOWED_EXTERNAL_HOSTS = new Set([
  'wa.me', 'www.google.com', 'www.skyscanner.net', 'instagram.com',
  'www.mea.com.lb', 'www.turkishairlines.com', 'www.emirates.com',
  'www.qatarairways.com', 'www.etihad.com', 'www.flypgs.com', 'ajet.com',
  'www.flydubai.com', 'www.airarabia.com', 'www.rj.com', 'www.egyptair.com',
  'www.airfrance.com', 'www.lufthansa.com', 'en.aegeanair.com',
  'www.cyprusairways.com', 'www.transavia.com', 'www.saudia.com',
  'www.kuwaitairways.com', 'www.jazeeraairways.com', 'www.gulfair.com',
  'www.ita-airways.com', 'www.britishairways.com', 'www.sunexpress.com',
  'www.royalairmaroc.com'
]);

function sanitizeText(val, maxLen = 120) {
  return String(val ?? '')
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeExternalUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return 'https://wa.me/' + WA_NUMBER;
    if (!ALLOWED_EXTERNAL_HOSTS.has(parsed.hostname.toLowerCase())) {
      return 'https://wa.me/' + WA_NUMBER;
    }
    return parsed.toString();
  } catch {
    return 'https://wa.me/' + WA_NUMBER;
  }
}

let lastSubmissionMs = 0;
function checkRateLimit(cooldownMs = 1800) {
  const now = Date.now();
  if (now - lastSubmissionMs < cooldownMs) {
    showToast('Please wait a moment before sending another enquiry.');
    return false;
  }
  lastSubmissionMs = now;
  return true;
}

function isHoneypotTripped(form) {
  const hp = form ? form.querySelector('.hp-field') : null;
  return Boolean(hp && hp.value && hp.value.trim().length > 0);
}

function sanitizeMultiline(val, maxLen = 900) {
  return String(val ?? '')
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F<>]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, maxLen);
}

function openWA(text) {
  const clean = sanitizeMultiline(text, 900);
  const url = safeExternalUrl('https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(clean));
  window.open(url, '_blank', 'noopener,noreferrer');
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = sanitizeText(msg, 180);
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
}

// ==========================================================
// 1. MULTI-CURRENCY & BILINGUAL (EN / AR) SUPPORT
// ==========================================================
const CURRENCIES = {
  USD: { symbol: '$', rate: 1.0 },
  EUR: { symbol: '€', rate: 0.92 },
  AED: { symbol: 'AED ', rate: 3.67 },
  GBP: { symbol: '£', rate: 0.79 }
};
let activeCurrency = 'USD';

function formatPrice(usdAmount) {
  const cur = CURRENCIES[activeCurrency] || CURRENCIES.USD;
  const converted = Math.round(Number(usdAmount || 0) * cur.rate);
  return cur.symbol + converted.toLocaleString('en-US');
}

const I18N = {
  en: {
    nav_flights: 'AI Flight Search', nav_airlines: '24+ Airlines', nav_packages: 'Smart Packages',
    nav_services: 'Services', nav_contact: 'Contact Office', saved_btn: 'Saved',
    ai_btn: 'AI Planner', book_btn: 'Book Flights',
    hero_eyebrow: '✦ Connected to 24+ Global Airlines • AI-Powered Search',
    hero_title: 'Travel beyond expectations.',
    hero_desc: 'From Beirut (BEY) to every major hub worldwide. Compare routes across Middle East Airlines, Turkish Airlines, Emirates, Qatar Airways, Air France, Lufthansa & more — with intelligent AI filtering, instant Lebanese passport visa checks, and direct office ticketing in Tripoli.',
    stat_airlines: 'Global Airlines', stat_airports: 'Airports & Hubs', stat_visas: 'Visa Profiles', stat_desk: 'WhatsApp Desk',
    ai_hero_h3: 'Describe your ideal trip',
    ai_hero_p: 'Type naturally — our AI parses destination, budget, direct flights, visa-free preference & airlines automatically.',
    ask_ai: 'Ask AI'
  },
  ar: {
    nav_flights: 'بحث الطيران بالذكاء الاصطناعي', nav_airlines: 'أكثر من 24 شركة طيران', nav_packages: 'العروض الذكية',
    nav_services: 'خدماتنا', nav_contact: 'تواصل معنا', saved_btn: 'المحفوظات',
    ai_btn: 'مساعد الذكاء الاصطناعي', book_btn: 'احجز رحلتك',
    hero_eyebrow: '✦ مرتبط بـ 24+ شركة طيران عالمية • بحث ذكي',
    hero_title: 'سافر أبعد من توقعاتك.',
    hero_desc: 'من مطار بيروت (BEY) إلى أهم الوجهات العالمية. قارن الرحلات عبر طيران الشرق الأوسط والتركية والإماراتية والقطرية والفرنسية ولوفتهانزا مع فلترة ذكية، فحص فوري للتأشيرات وحجز مباشر عبر مكتبنا في طرابلس.',
    stat_airlines: 'شركة طيران', stat_airports: 'مطار ووجهة', stat_visas: 'دليل تأشيرة', stat_desk: 'دعم واتساب',
    ai_hero_h3: 'صف رحلتك المثالية',
    ai_hero_p: 'اكتب بشكل طبيعي — يحدد الذكاء الاصطناعي الوجهة والميزانية والرحلات المباشرة وشركات الطيران تلقائياً.',
    ask_ai: 'اسأل الذكاء'
  }
};
let activeLang = 'en';

function applyLanguage(lang) {
  activeLang = lang === 'ar' ? 'ar' : 'en';
  document.documentElement.lang = activeLang;
  document.body.classList.toggle('rtl', activeLang === 'ar');
  const dict = I18N[activeLang];
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) el.textContent = dict[key];
  });
  const btn = document.getElementById('langToggle');
  if (btn) btn.textContent = activeLang === 'en' ? 'العربية' : 'English';
}

// ==========================================================
// 2. GLOBAL AIRPORTS, 24+ AIRLINES, PACKAGES & VISA DATABASE
// ==========================================================
const AIRPORTS = [
  { code:'BEY', city:'Beirut', country:'Lebanon', region:'levant' },
  { code:'IST', city:'Istanbul', country:'Türkiye', region:'tr' },
  { code:'SAW', city:'Istanbul Sabiha', country:'Türkiye', region:'tr' },
  { code:'AYT', city:'Antalya', country:'Türkiye', region:'tr' },
  { code:'DXB', city:'Dubai', country:'UAE', region:'gulf' },
  { code:'AUH', city:'Abu Dhabi', country:'UAE', region:'gulf' },
  { code:'SHJ', city:'Sharjah', country:'UAE', region:'gulf' },
  { code:'DOH', city:'Doha', country:'Qatar', region:'gulf' },
  { code:'RUH', city:'Riyadh', country:'Saudi Arabia', region:'gulf' },
  { code:'JED', city:'Jeddah', country:'Saudi Arabia', region:'gulf' },
  { code:'DMM', city:'Dammam', country:'Saudi Arabia', region:'gulf' },
  { code:'KWI', city:'Kuwait City', country:'Kuwait', region:'gulf' },
  { code:'BAH', city:'Bahrain', country:'Bahrain', region:'gulf' },
  { code:'MCT', city:'Muscat', country:'Oman', region:'gulf' },
  { code:'AMM', city:'Amman', country:'Jordan', region:'levant' },
  { code:'CAI', city:'Cairo', country:'Egypt', region:'africa' },
  { code:'SSH', city:'Sharm El Sheikh', country:'Egypt', region:'africa' },
  { code:'HRG', city:'Hurghada', country:'Egypt', region:'africa' },
  { code:'CMN', city:'Casablanca', country:'Morocco', region:'africa' },
  { code:'LCA', city:'Larnaca', country:'Cyprus', region:'eu' },
  { code:'ATH', city:'Athens', country:'Greece', region:'eu' },
  { code:'JTR', city:'Santorini', country:'Greece', region:'eu' },
  { code:'CDG', city:'Paris Charles de Gaulle', country:'France', region:'eu' },
  { code:'ORY', city:'Paris Orly', country:'France', region:'eu' },
  { code:'FCO', city:'Rome Fiumicino', country:'Italy', region:'eu' },
  { code:'MXP', city:'Milan Malpensa', country:'Italy', region:'eu' },
  { code:'VCE', city:'Venice', country:'Italy', region:'eu' },
  { code:'LHR', city:'London Heathrow', country:'United Kingdom', region:'eu' },
  { code:'FRA', city:'Frankfurt', country:'Germany', region:'eu' },
  { code:'MUC', city:'Munich', country:'Germany', region:'eu' },
  { code:'MAD', city:'Madrid', country:'Spain', region:'eu' },
  { code:'BCN', city:'Barcelona', country:'Spain', region:'eu' },
  { code:'AMS', city:'Amsterdam', country:'Netherlands', region:'eu' },
  { code:'GVA', city:'Geneva', country:'Switzerland', region:'eu' },
  { code:'ZRH', city:'Zurich', country:'Switzerland', region:'eu' },
  { code:'VIE', city:'Vienna', country:'Austria', region:'eu' },
  { code:'BRU', city:'Brussels', country:'Belgium', region:'eu' },
  { code:'TBS', city:'Tbilisi', country:'Georgia', region:'caucasus' },
  { code:'BUS', city:'Batumi', country:'Georgia', region:'caucasus' },
  { code:'EVN', city:'Yerevan', country:'Armenia', region:'caucasus' },
  { code:'MLE', city:'Malé (Maldives)', country:'Maldives', region:'asia' },
  { code:'BKK', city:'Bangkok', country:'Thailand', region:'asia' },
  { code:'KUL', city:'Kuala Lumpur', country:'Malaysia', region:'asia' },
  { code:'JFK', city:'New York JFK', country:'USA', region:'americas' },
  { code:'YYZ', city:'Toronto Pearson', country:'Canada', region:'americas' },
  { code:'YUL', city:'Montreal', country:'Canada', region:'americas' },
  { code:'SYD', city:'Sydney', country:'Australia', region:'oceania' }
];

const AIRLINES = [
  { code:'ME', name:'Middle East Airlines (MEA)', cls:'bg-me', region:'me', directBEY:true, alliance:'SkyTeam', bag:'30 kg Checked', hubs:['BEY','CDG','LHR','FRA','DXB','DOH','IST','CAI','LCA','ATH','MXP','FCO','JED','RUH','KWI','AMM'], url:'https://www.mea.com.lb/' },
  { code:'TK', name:'Turkish Airlines', cls:'bg-tk', region:'tr', directBEY:true, alliance:'Star Alliance', bag:'30 kg Checked', hubs:['IST','BEY','CDG','FCO','LHR','FRA','JFK','YYZ','MLE','BKK','TBS','DXB','BCN'], url:'https://www.turkishairlines.com/' },
  { code:'EK', name:'Emirates', cls:'bg-ek', region:'me', directBEY:true, alliance:'Global Partner', bag:'30 kg Checked', hubs:['DXB','BEY','LHR','CDG','MLE','BKK','SYD','JFK','FCO','MXP'], url:'https://www.emirates.com/' },
  { code:'QR', name:'Qatar Airways', cls:'bg-qr', region:'me', directBEY:true, alliance:'oneworld', bag:'30 kg Checked', hubs:['DOH','BEY','LHR','CDG','MLE','BKK','JFK','YUL','SYD','FCO','BCN'], url:'https://www.qatarairways.com/' },
  { code:'EY', name:'Etihad Airways', cls:'bg-ey', region:'me', directBEY:true, alliance:'Global Partner', bag:'25–30 kg Checked', hubs:['AUH','BEY','LHR','CDG','MLE','BKK','JFK','FCO'], url:'https://www.etihad.com/' },
  { code:'PC', name:'Pegasus Airlines', cls:'bg-pc', region:'tr', directBEY:true, alliance:'Low-Cost', bag:'20 kg (Saver+)', hubs:['SAW','AYT','BEY','TBS','CDG','FRA','AMS','FCO','MXP','LHR'], url:'https://www.flypgs.com/en' },
  { code:'VF', name:'AJet (AnadoluJet)', cls:'bg-vf', region:'tr', directBEY:true, alliance:'Low-Cost', bag:'20 kg (ExtraJet)', hubs:['SAW','IST','BEY','DXB','FRA','AMS','VIE'], url:'https://ajet.com/en' },
  { code:'FZ', name:'flydubai', cls:'bg-fz', region:'me', directBEY:true, alliance:'Emirates Partner', bag:'20–30 kg Value', hubs:['DXB','BEY','MLE','TBS','EVN','IST'], url:'https://www.flydubai.com/' },
  { code:'G9', name:'Air Arabia', cls:'bg-g9', region:'me', directBEY:true, alliance:'Low-Cost', bag:'20 kg Value', hubs:['SHJ','AUH','BEY','CAI','IST','TBS','KUL'], url:'https://www.airarabia.com/' },
  { code:'RJ', name:'Royal Jordanian', cls:'bg-rj', region:'me', directBEY:true, alliance:'oneworld', bag:'23–30 kg Checked', hubs:['AMM','BEY','CAI','LHR','CDG','FRA','JFK','YUL','DXB','SSH'], url:'https://www.rj.com/' },
  { code:'MS', name:'EgyptAir', cls:'bg-ms', region:'me', directBEY:true, alliance:'Star Alliance', bag:'23 kg x2', hubs:['CAI','SSH','HRG','BEY','DXB','CDG','LHR','FCO','JFK'], url:'https://www.egyptair.com/' },
  { code:'AF', name:'Air France', cls:'bg-af', region:'eu', directBEY:true, alliance:'SkyTeam', bag:'23 kg Standard', hubs:['CDG','BEY','JFK','YUL','YYZ','FCO','BCN','AMS'], url:'https://www.airfrance.com/' },
  { code:'LH', name:'Lufthansa', cls:'bg-lh', region:'eu', directBEY:true, alliance:'Star Alliance', bag:'23 kg Classic', hubs:['FRA','MUC','BEY','LHR','CDG','FCO','JFK','YYZ','ZRH'], url:'https://www.lufthansa.com/' },
  { code:'A3', name:'Aegean Airlines', cls:'bg-a3', region:'eu', directBEY:true, alliance:'Star Alliance', bag:'23 kg Flex', hubs:['ATH','JTR','LCA','BEY','FCO','CDG','LHR','FRA'], url:'https://en.aegeanair.com/' },
  { code:'CY', name:'Cyprus Airways', cls:'bg-cy', region:'eu', directBEY:true, alliance:'Regional Direct', bag:'23 kg Basic+', hubs:['LCA','BEY','ATH','CDG','MXP','DXB'], url:'https://www.cyprusairways.com/' },
  { code:'TO', name:'Transavia France', cls:'bg-to', region:'eu', directBEY:true, alliance:'Air France-KLM', bag:'20 kg Plus', hubs:['ORY','BEY','FCO','BCN','ATH','AMS'], url:'https://www.transavia.com/' },
  { code:'SV', name:'Saudia', cls:'bg-sv', region:'me', directBEY:true, alliance:'SkyTeam', bag:'23 kg x2', hubs:['RUH','JED','DMM','BEY','LHR','CDG','DXB','CAI'], url:'https://www.saudia.com/' },
  { code:'KU', name:'Kuwait Airways', cls:'bg-ku', region:'me', directBEY:true, alliance:'Regional Full', bag:'23 kg x2', hubs:['KWI','BEY','DXB','LHR','CDG','BKK'], url:'https://www.kuwaitairways.com/' },
  { code:'J9', name:'Jazeera Airways', cls:'bg-j9', region:'me', directBEY:true, alliance:'Low-Cost', bag:'20–30 kg', hubs:['KWI','BEY','DXB','CAI','IST','SSH'], url:'https://www.jazeeraairways.com/' },
  { code:'GF', name:'Gulf Air', cls:'bg-gf', region:'me', directBEY:true, alliance:'Full Service', bag:'23–30 kg', hubs:['BAH','BEY','DXB','LHR','CDG','MLE','BKK'], url:'https://www.gulfair.com/' },
  { code:'AZ', name:'ITA Airways', cls:'bg-az', region:'eu', directBEY:false, alliance:'SkyTeam', bag:'23 kg Classic', hubs:['FCO','MXP','VCE','CDG','LHR','JFK','ATH'], url:'https://www.ita-airways.com/' },
  { code:'BA', name:'British Airways', cls:'bg-ba', region:'eu', directBEY:false, alliance:'oneworld', bag:'23 kg Standard', hubs:['LHR','CDG','FCO','JFK','YYZ','DXB','DOH','LCA'], url:'https://www.britishairways.com/' },
  { code:'XQ', name:'SunExpress', cls:'bg-xq', region:'tr', directBEY:true, alliance:'LH / TK Joint', bag:'20–25 kg', hubs:['AYT','IST','BEY','FRA','MUC'], url:'https://www.sunexpress.com/' },
  { code:'AT', name:'Royal Air Maroc', cls:'bg-at', region:'me', directBEY:false, alliance:'oneworld', bag:'23 kg x2', hubs:['CMN','CDG','MAD','LHR','JFK','YUL','CAI','DOH'], url:'https://www.royalairmaroc.com/' }
];

const PACKAGES = [
  { id:'istanbul', title:'Istanbul, Türkiye', tag:'City & Bosphorus', visa:'Visa-Free (LB)', visaFree:true, cats:['visafree','city','budget'], price:385, nights:'4 Nights · 4★ Hotel + Flight', airlines:'MEA / Turkish / Pegasus', img:'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=900&q=85', desc:'Direct 1h 55m flights from Beirut, Taksim & Sultanahmet boutique stays, Bosphorus dinner cruise and shopping transfers.', destCode:'IST' },
  { id:'sharm', title:'Sharm El Sheikh, Egypt', tag:'All-Inclusive Resort', visa:'Group Visa Easy', visaFree:true, cats:['visafree','beach','budget'], price:440, nights:'5 Nights · 5★ All-Inclusive + Flight', airlines:'MEA / EgyptAir / Charter', img:'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=85', desc:'Crystal-clear Red Sea coral reefs, 5-star beachfront resorts with meals & drinks included, ideal for families and couples.', destCode:'SSH' },
  { id:'georgia', title:'Tbilisi & Batumi, Georgia', tag:'Nature & City', visa:'Visa-Free (LB)', visaFree:true, cats:['visafree','city','budget'], price:490, nights:'5 Nights · 4★ Hotel + Tours', airlines:'Pegasus / flydubai / MEA', img:'https://images.unsplash.com/photo-1565008576549-57569a49371d?auto=format&fit=crop&w=900&q=85', desc:'Caucasus mountains, historic Old Tbilisi, Black Sea promenade, and effortless visa-free entry for Lebanese travelers.', destCode:'TBS' },
  { id:'dubai', title:'Dubai, UAE', tag:'Luxury & Shopping', visa:'UAE e-Visa (We Handle)', visaFree:false, cats:['city','luxury'], price:620, nights:'4 Nights · 5★ Downtown + Flight', airlines:'Emirates / MEA / flydubai', img:'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=900&q=85', desc:'Direct flights on Emirates or MEA, Burj Khalifa views, desert safari, and complete UAE tourist visa processing by Hajar Tours.', destCode:'DXB' },
  { id:'cyprus', title:'Larnaca & Ayia Napa, Cyprus', tag:'35-Min Island Escape', visa:'Cyprus Visa (We Assist)', visaFree:false, cats:['beach','budget'], price:395, nights:'4 Nights · Beach Hotel + Direct Flight', airlines:'MEA / Cyprus Airways', img:'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=85', desc:'Just 35 minutes from Beirut — turquoise Mediterranean beaches, seaside dining, and fast visa file preparation.', destCode:'LCA' },
  { id:'italy', title:'Rome & Amalfi Coast, Italy', tag:'European Classic', visa:'Schengen Visa Assist', visaFree:false, cats:['city','luxury'], price:980, nights:'6 Nights · 4★/5★ + Flights', airlines:'MEA / Turkish / ITA Airways', img:'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=900&q=85', desc:'Timeless Roman history paired with Positano cliffside views, curated rail links, and complete Schengen visa guidance.', destCode:'FCO' },
  { id:'greece', title:'Athens & Santorini, Greece', tag:'Island Honeymoon', visa:'Schengen Visa Assist', visaFree:false, cats:['beach','luxury'], price:890, nights:'5 Nights · Caldera Stay + Direct Flight', airlines:'Aegean / MEA', img:'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=900&q=85', desc:'Iconic whitewashed sunsets in Oia, Acropolis city break, and seamless direct Aegean/MEA connections from Beirut.', destCode:'ATH' },
  { id:'paris', title:'Paris, France', tag:'Culture & Romance', visa:'Schengen Visa Assist', visaFree:false, cats:['city','luxury'], price:940, nights:'5 Nights · Central Hotel + Direct Flight', airlines:'Air France / MEA / Transavia', img:'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=900&q=85', desc:'Direct flights to Paris CDG/ORY, Champs-Élysées boutique stays, Louvre & Disneyland add-ons, and full visa file support.', destCode:'CDG' },
  { id:'maldives', title:'Maldives Water Villas', tag:'Ultra Luxury', visa:'Visa on Arrival (Free)', visaFree:true, cats:['visafree','beach','luxury'], price:1590, nights:'5 Nights · Overwater Villa + Transfers', airlines:'Qatar Airways / Emirates / Etihad', img:'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=900&q=85', desc:'World-class 5-star overwater villas via Doha or Dubai with speedboat/seaplane transfers and free 30-day visa on arrival.', destCode:'MLE' }
];

const VISA_RULES_LB = [
  { keys:['turkey','türkiye','istanbul','antalya'], free:true, status:'Visa-Free (Up to 90 Days)', docs:'Valid passport (6+ months) & return ticket.', time:'Instant entry' },
  { keys:['georgia','tbilisi','batumi'], free:true, status:'Visa-Free (Up to 1 Year)', docs:'Valid passport, hotel booking, travel insurance & return ticket.', time:'Instant entry' },
  { keys:['jordan','amman','petra'], free:true, status:'Visa-Free (Up to 90 Days)', docs:'Valid Lebanese passport & confirmed hotel/flight.', time:'Instant entry' },
  { keys:['maldives','male'], free:true, status:'Free Visa on Arrival (30 Days)', docs:'Valid passport, resort confirmation & IMUGA traveler form.', time:'On arrival' },
  { keys:['qatar','doha'], free:true, status:'Visa on Arrival (30 Days — Hotel via Discover Qatar)', docs:'Valid passport (6+ months), return ticket & approved hotel.', time:'On arrival' },
  { keys:['malaysia','kuala lumpur'], free:true, status:'Visa-Free (90 Days)', docs:'Valid passport (6+ months) & MDAC digital arrival card.', time:'Instant entry' },
  { keys:['armenia','yerevan'], free:true, status:'Visa on Arrival / e-Visa', docs:'Valid passport & return ticket.', time:'1–3 days / On arrival' },
  { keys:['egypt','cairo','sharm','hurghada'], free:false, status:'Tourist Visa / Easy Sharm Group Charter Visa', docs:'Passport, 2 photos, flight & hotel booking (Hajar handles Sharm group visa).', time:'3–7 business days' },
  { keys:['uae','dubai','abu dhabi','sharjah'], free:false, status:'UAE Tourist e-Visa Required', docs:'Passport scan + photo. Hajar Tours processes 30-day & 60-day UAE e-Visas.', time:'2–5 business days' },
  { keys:['cyprus','larnaca','ayia napa'], free:false, status:'Cyprus National Visa Required', docs:'Passport, bank statement, employment/student letter, flight & hotel (Hajar prepares full file).', time:'5–10 business days' },
  { keys:['italy','france','spain','germany','greece','netherlands','switzerland','austria','belgium','schengen','rome','paris','athens','barcelona','milan'], free:false, status:'Schengen Visa Required', docs:'Passport, bank statement, travel insurance, flight/hotel bookings & embassy/TLS/VFS appointment.', time:'15–21 business days' },
  { keys:['uk','london','united kingdom','britain'], free:false, status:'UK Standard Visitor Visa Required', docs:'Online form, biometrics in Beirut, financial proof & itinerary.', time:'3–4 weeks' },
  { keys:['usa','united states','new york','canada','toronto','montreal'], free:false, status:'Embassy Visa Required', docs:'DS-160 / IRCC application, biometrics & interview scheduling.', time:'Varies by embassy' }
];

// ==========================================================
// 3. SAFE SHORTLIST PERSISTENCE (Validated localStorage)
// ==========================================================
const STORAGE_KEY = 'hajar_tours_shortlist_v2';
let savedItems = [];

function loadSavedItems() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 20).filter(x => x && typeof x.id === 'string' && typeof x.label === 'string' && typeof x.priceUsd === 'number')
      .map(x => ({
        id: sanitizeText(x.id, 40),
        type: x.type === 'flight' ? 'flight' : 'package',
        label: sanitizeText(x.label, 120),
        sub: sanitizeText(x.sub, 120),
        priceUsd: Math.max(0, Math.min(50000, Math.round(x.priceUsd)))
      }));
  } catch {
    return [];
  }
}

function persistSavedItems() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(savedItems)); } catch {}
  const badge = document.getElementById('savedCountBadge');
  if (badge) badge.textContent = String(savedItems.length);
}

function toggleSaveItem(item) {
  const idx = savedItems.findIndex(x => x.id === item.id);
  if (idx >= 0) {
    savedItems.splice(idx, 1);
    showToast('Removed from Saved Shortlist.');
  } else {
    if (savedItems.length >= 15) {
      showToast('Shortlist limit reached (15 items). Remove one first.');
      return;
    }
    savedItems.push(item);
    showToast('Saved "' + item.label + '" to your shortlist!');
  }
  persistSavedItems();
  renderPackages(activePkgCat);
  if (currentFlights.length) renderFlightResults();
}

function renderSavedModal() {
  const body = document.getElementById('savedModalBody');
  body.textContent = '';
  if (!savedItems.length) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = 'No saved flights or packages yet. Tap "♡ Save" on any flight or package to compare them here and send to our office in one click.';
    body.appendChild(p);
    return;
  }
  savedItems.forEach(item => {
    const row = document.createElement('div');
    row.className = 'saved-row';
    const info = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = (item.type === 'flight' ? '✈️ ' : '🌍 ') + item.label;
    const sub = document.createElement('div');
    sub.className = 'airline-meta';
    sub.textContent = item.sub + ' • Est. ' + formatPrice(item.priceUsd);
    info.appendChild(title);
    info.appendChild(sub);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn outline sm';
    delBtn.textContent = 'Remove';
    delBtn.addEventListener('click', () => {
      savedItems = savedItems.filter(x => x.id !== item.id);
      persistSavedItems();
      renderSavedModal();
      renderPackages(activePkgCat);
      if (currentFlights.length) renderFlightResults();
    });

    row.appendChild(info);
    row.appendChild(delBtn);
    body.appendChild(row);
  });
}

// ==========================================================
// 4. FLIGHT ENGINE & SMART MULTI-FACET FILTERING
// ==========================================================
let currentFlights = [];
let flightFilterState = { sort:'ai', stops:'any', maxPrice:1800, airlines:new Set() };
let lastSearchMeta = { fromCode:'BEY', toCode:'IST', fromLabel:'Beirut (BEY)', toLabel:'Istanbul (IST)', depart:'', ret:'', pax:'1', cabin:'Economy', tripType:'round' };
let activeAirlineRegion = 'all';
let activePkgCat = 'all';

function extractAirport(val) {
  const cleanVal = sanitizeText(val, 60);
  const m = cleanVal.match(/\(([A-Z]{3})\)/i);
  if (m) {
    const found = AIRPORTS.find(a => a.code === m[1].toUpperCase());
    if (found) return found;
  }
  const q = cleanVal.toLowerCase();
  const byMatch = AIRPORTS.find(a => a.code.toLowerCase() === q || a.city.toLowerCase().includes(q) || a.country.toLowerCase().includes(q));
  const fallbackCode = (cleanVal.replace(/[^a-zA-Z]/g, '').slice(0, 3) || 'DST').toUpperCase();
  return byMatch || { code: fallbackCode, city: cleanVal || 'Destination', country: '', region: 'eu' };
}

function generateMultiAirlineFlights(fromAp, toAp, cabin, tripType, preferredAirlines = []) {
  const regionBase = {
    levant: { dur:55, price:185 }, tr: { dur:115, price:245 }, africa: { dur:95, price:265 },
    gulf: { dur:205, price:340 }, caucasus: { dur:155, price:310 }, eu: { dur:240, price:420 },
    asia: { dur:490, price:720 }, americas: { dur:760, price:940 }, oceania: { dur:1020, price:1280 }
  };
  const cfg = regionBase[toAp.region] || { dur:240, price:420 };
  const cabinMult = cabin === 'Business' ? 2.45 : (cabin === 'Premium Economy' ? 1.48 : 1.0);
  const tripMult = tripType === 'oneway' ? 0.62 : 1.0;

  const scored = AIRLINES.map(a => {
    const servesFrom = a.hubs.includes(fromAp.code) || (fromAp.code === 'BEY' && a.directBEY);
    const servesTo = a.hubs.includes(toAp.code);
    let rel = 0;
    if (servesFrom && servesTo) rel += 40;
    else if (servesTo) rel += 24;
    else if (servesFrom) rel += 16;
    if (preferredAirlines.includes(a.code)) rel += 50;
    return { airline: a, servesFrom, servesTo, rel };
  }).sort((x, y) => y.rel - x.rel).slice(0, 9);

  const depSlots = ['06:40','08:15','10:30','13:20','15:45','18:10','20:35','22:50','01:15'];
  return scored.map((entry, idx) => {
    const a = entry.airline;
    const isDirect = (entry.servesFrom && entry.servesTo && cfg.dur <= 300) || (toAp.code === 'LCA' && a.code === 'CY') || (toAp.code === 'IST' && ['ME','TK'].includes(a.code));
    const stops = isDirect ? 0 : 1;
    const stopHub = stops === 0 ? null : (a.hubs[0] !== fromAp.code && a.hubs[0] !== toAp.code ? a.hubs[0] : (a.hubs[1] || 'IST'));
    const extraMins = stops === 0 ? (idx % 3) * 10 : 115 + (idx % 4) * 35;
    const totalMins = cfg.dur + extraMins;
    const isLowCost = a.alliance === 'Low-Cost';
    const priceJitter = (isLowCost ? 0.82 : (['EK','QR','AF','LH'].includes(a.code) ? 1.16 : 1.0)) * (0.94 + (idx % 5) * 0.045);
    const price = Math.round((cfg.price * priceJitter * cabinMult * tripMult) / 5) * 5;
    const depTime = depSlots[idx % depSlots.length];
    const [dh, dm] = depTime.split(':').map(Number);
    const arrTotal = (dh * 60 + dm + totalMins) % 1440;
    const arrTime = String(Math.floor(arrTotal / 60)).padStart(2,'0') + ':' + String(arrTotal % 60).padStart(2,'0');
    const nextDay = (dh * 60 + dm + totalMins) >= 1440 ? '+1' : '';

    let aiScore = 100 - (price / (cfg.price * cabinMult * tripMult)) * 26 - (stops * 14) - (totalMins / 90) * 3 + (isLowCost ? -4 : 6);
    if (preferredAirlines.includes(a.code)) aiScore += 25;
    aiScore = Math.max(68, Math.min(99, Math.round(aiScore)));

    return {
      id: `${a.code}${200 + idx * 37}`,
      airline: a,
      from: fromAp.code,
      to: toAp.code,
      depTime, arrTime, nextDay, depHour: dh,
      durationMins: totalMins,
      durationText: `${Math.floor(totalMins / 60)}h ${totalMins % 60}m`,
      stops, stopHub, price, cabin, aiScore
    };
  });
}

function runFlightSearch(opts = {}) {
  const fromAp = extractAirport(document.getElementById('from').value);
  const toAp = extractAirport(document.getElementById('to').value);
  const depart = document.getElementById('depart').value;
  const ret = document.getElementById('returnDate').value;
  const pax = document.getElementById('pax').value;
  const cabin = document.getElementById('cabin').value;
  const tripType = document.querySelector('input[name="tripType"]:checked').value;

  if (tripType === 'round' && depart && ret && ret < depart) {
    document.getElementById('returnDate').value = depart;
    showToast('Return date adjusted to match or follow departure date.');
  }

  lastSearchMeta = {
    fromCode: fromAp.code, toCode: toAp.code,
    fromLabel: `${fromAp.city} (${fromAp.code})`, toLabel: `${toAp.city} (${toAp.code})`,
    depart, ret: document.getElementById('returnDate').value, pax, cabin, tripType
  };

  currentFlights = generateMultiAirlineFlights(fromAp, toAp, cabin, tripType, opts.preferredAirlines || []);
  const maxFound = Math.max(...currentFlights.map(f => f.price), 800);
  const slider = document.getElementById('maxPriceSlider');
  slider.max = String(Math.ceil((maxFound + 250) / 50) * 50);
  flightFilterState.maxPrice = opts.maxPrice ? Math.min(Number(slider.max), Math.max(150, opts.maxPrice)) : Number(slider.max);
  slider.value = String(flightFilterState.maxPrice);
  document.getElementById('maxPriceLabel').textContent = formatPrice(flightFilterState.maxPrice);

  flightFilterState.stops = opts.stops ?? 'any';
  flightFilterState.sort = opts.sort ?? 'ai';
  flightFilterState.airlines = new Set(opts.preferredAirlines || []);

  document.querySelectorAll('[data-sort]').forEach(b => b.classList.toggle('active', b.dataset.sort === flightFilterState.sort));
  document.querySelectorAll('[data-stops]').forEach(b => b.classList.toggle('active', b.dataset.stops === String(flightFilterState.stops)));

  const gQuery = `Flights from ${fromAp.code} to ${toAp.code} on ${depart}` + (tripType === 'round' && lastSearchMeta.ret ? ` through ${lastSearchMeta.ret}` : '');
  document.getElementById('gFlightsLiveLink').href = safeExternalUrl('https://www.google.com/travel/flights?q=' + encodeURIComponent(gQuery));
  const skyDep = (depart || '').replace(/-/g,'').slice(2);
  const skyRet = tripType === 'round' && lastSearchMeta.ret ? '/' + lastSearchMeta.ret.replace(/-/g,'').slice(2) : '';
  document.getElementById('skyscannerLiveLink').href = safeExternalUrl(`https://www.skyscanner.net/transport/flights/${fromAp.code.toLowerCase()}/${toAp.code.toLowerCase()}/${skyDep}${skyRet}/`);

  renderAirlineFilterChips();
  renderFlightResults(opts.aiNote || '');

  const area = document.getElementById('flightResultsArea');
  area.classList.remove('hidden');
  area.scrollIntoView({ behavior:'smooth', block:'start' });
}

function renderAirlineFilterChips() {
  const box = document.getElementById('airlineFilterChips');
  box.textContent = '';
  const lbl = document.createElement('span');
  lbl.className = 'filter-lbl';
  lbl.textContent = 'Airlines:';
  box.appendChild(lbl);

  const uniq = [];
  const seen = new Set();
  currentFlights.forEach(f => {
    if (!seen.has(f.airline.code)) { seen.add(f.airline.code); uniq.push(f.airline); }
  });

  const allBtn = document.createElement('button');
  allBtn.type = 'button';
  allBtn.className = 'fpill' + (flightFilterState.airlines.size === 0 ? ' active' : '');
  allBtn.textContent = `All (${uniq.length})`;
  allBtn.addEventListener('click', () => {
    flightFilterState.airlines.clear();
    renderAirlineFilterChips();
    renderFlightResults();
  });
  box.appendChild(allBtn);

  uniq.forEach(a => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'fpill' + (flightFilterState.airlines.has(a.code) ? ' active' : '');
    b.textContent = `${a.name} (${a.code})`;
    b.addEventListener('click', () => {
      if (flightFilterState.airlines.has(a.code)) flightFilterState.airlines.delete(a.code);
      else flightFilterState.airlines.add(a.code);
      renderAirlineFilterChips();
      renderFlightResults();
    });
    box.appendChild(b);
  });
}

function renderFlightResults(customAiNote = '') {
  document.getElementById('maxPriceLabel').textContent = formatPrice(flightFilterState.maxPrice);

  let list = currentFlights.filter(f => {
    if (flightFilterState.stops !== 'any' && f.stops !== Number(flightFilterState.stops)) return false;
    if (f.price > flightFilterState.maxPrice) return false;
    if (flightFilterState.airlines.size > 0 && !flightFilterState.airlines.has(f.airline.code)) return false;
    return true;
  });

  if (flightFilterState.sort === 'price') list.sort((a,b) => a.price - b.price);
  else if (flightFilterState.sort === 'duration') list.sort((a,b) => a.durationMins - b.durationMins);
  else if (flightFilterState.sort === 'depart') list.sort((a,b) => a.depHour - b.depHour);
  else list.sort((a,b) => b.aiScore - a.aiScore);

  const cheapest = list.length ? list.reduce((m,f) => f.price < m.price ? f : m, list[0]) : null;
  const fastest = list.length ? list.reduce((m,f) => f.durationMins < m.durationMins ? f : m, list[0]) : null;
  const aiBest = list.length ? list.reduce((m,f) => f.aiScore > m.aiScore ? f : m, list[0]) : null;

  const summary = document.getElementById('aiSummaryText');
  if (!list.length) {
    summary.textContent = `No flights match your strict filter ceiling (${formatPrice(flightFilterState.maxPrice)}). Raise the price slider or switch Stops to Any to unlock all ${currentFlights.length} airline options.`;
  } else {
    const directCnt = list.filter(f => f.stops === 0).length;
    const prefix = customAiNote ? `${sanitizeText(customAiNote, 110)} — ` : '';
    summary.textContent = `${prefix}Found ${list.length} airline options (${directCnt} direct) from ${lastSearchMeta.fromLabel} to ${lastSearchMeta.toLabel}. AI Top Pick: ${aiBest.airline.name} (${formatPrice(aiBest.price)}, ${aiBest.durationText}) • Cheapest from ${formatPrice(cheapest.price)}.`;
  }

  const container = document.getElementById('flightList');
  container.textContent = '';

  if (!list.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-flights';
    empty.textContent = 'No flights match the current filters. ';
    const rst = document.createElement('button');
    rst.type = 'button';
    rst.className = 'btn sm';
    rst.textContent = 'Reset Filters';
    rst.addEventListener('click', resetFlightFilters);
    empty.appendChild(rst);
    container.appendChild(empty);
    return;
  }

  list.forEach(f => {
    const isAiTop = aiBest && f.id === aiBest.id;
    const isSaved = savedItems.some(x => x.id === 'flt_' + f.id);
    const card = document.createElement('div');
    card.className = 'flight-card' + (isAiTop ? ' ai-top' : '');

    // Col 1: Airline + Badges
    const col1 = document.createElement('div');
    const bRow = document.createElement('div');
    bRow.className = 'fc-badge-row';
    if (isAiTop) {
      const b = document.createElement('span'); b.className = 'fc-badge gold'; b.textContent = `✨ AI Top Pick · ${f.aiScore}% Match`; bRow.appendChild(b);
    }
    if (cheapest && f.id === cheapest.id) {
      const b = document.createElement('span'); b.className = 'fc-badge green'; b.textContent = '💰 Cheapest'; bRow.appendChild(b);
    }
    if (fastest && f.id === fastest.id) {
      const b = document.createElement('span'); b.className = 'fc-badge blue'; b.textContent = '⚡ Fastest'; bRow.appendChild(b);
    }
    col1.appendChild(bRow);

    const logoBox = document.createElement('div');
    logoBox.className = 'airline-logo-box';
    const iata = document.createElement('div');
    iata.className = 'airline-iata ' + f.airline.cls;
    iata.textContent = f.airline.code;
    const aTxt = document.createElement('div');
    const aName = document.createElement('div'); aName.className = 'airline-name'; aName.textContent = f.airline.name;
    const aMeta = document.createElement('div'); aMeta.className = 'airline-meta'; aMeta.textContent = `${f.id} • ${f.airline.alliance}`;
    aTxt.appendChild(aName); aTxt.appendChild(aMeta);
    logoBox.appendChild(iata); logoBox.appendChild(aTxt);
    col1.appendChild(logoBox);

    // Col 2: Route Timeline (100% DOM API — Zero innerHTML)
    const col2 = document.createElement('div');
    col2.className = 'route-line';

    const depDiv = document.createElement('div');
    const depTimeEl = document.createElement('div'); depTimeEl.className = 'time-big'; depTimeEl.textContent = f.depTime;
    const depApEl = document.createElement('div'); depApEl.className = 'airport-sm'; depApEl.textContent = f.from;
    depDiv.appendChild(depTimeEl); depDiv.appendChild(depApEl);

    const midDiv = document.createElement('div');
    midDiv.className = 'dur-mid';
    const durTxt = document.createElement('div'); durTxt.className = 'dur-txt'; durTxt.textContent = f.durationText;
    const durLine = document.createElement('div'); durLine.className = 'dur-line';
    const stopsTxt = document.createElement('div');
    stopsTxt.className = 'stops-txt ' + (f.stops === 0 ? 'direct' : 'stop');
    stopsTxt.textContent = f.stops === 0 ? 'Direct Non-Stop' : '1 Stop via ' + f.stopHub;
    midDiv.appendChild(durTxt); midDiv.appendChild(durLine); midDiv.appendChild(stopsTxt);

    const arrDiv = document.createElement('div');
    const arrTimeEl = document.createElement('div'); arrTimeEl.className = 'time-big'; arrTimeEl.textContent = f.arrTime;
    if (f.nextDay) {
      const sup = document.createElement('sup'); sup.className = 'next-day'; sup.textContent = f.nextDay;
      arrTimeEl.appendChild(sup);
    }
    const arrApEl = document.createElement('div'); arrApEl.className = 'airport-sm'; arrApEl.textContent = f.to;
    arrDiv.appendChild(arrTimeEl); arrDiv.appendChild(arrApEl);
    col2.appendChild(depDiv); col2.appendChild(midDiv); col2.appendChild(arrDiv);

    // Col 3: Cabin & Baggage
    const col3 = document.createElement('div');
    col3.className = 'bag-col';
    const cabRow = document.createElement('div');
    const cabStrong = document.createElement('strong'); cabStrong.textContent = f.cabin;
    cabRow.appendChild(cabStrong);
    const bagRow = document.createElement('div'); bagRow.textContent = '🧳 ' + f.airline.bag;
    const holdRow = document.createElement('div'); holdRow.textContent = '⚡ Free Hajar seat hold check';
    col3.appendChild(cabRow); col3.appendChild(bagRow); col3.appendChild(holdRow);

    // Col 4: Price & Safe Event-Bound Actions
    const col4 = document.createElement('div');
    col4.className = 'price-col';
    const pHead = document.createElement('div');
    const pVal = document.createElement('span'); pVal.className = 'price-val'; pVal.textContent = formatPrice(f.price);
    const pSub = document.createElement('span'); pSub.className = 'price-sub'; pSub.textContent = ' est. / pax';
    pHead.appendChild(pVal); pHead.appendChild(pSub);
    const acts = document.createElement('div');
    acts.className = 'price-actions';

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'btn outline sm' + (isSaved ? ' saved-on' : '');
    saveBtn.textContent = isSaved ? '♥ Saved' : '♡ Save';
    saveBtn.addEventListener('click', () => toggleSaveItem({
      id: 'flt_' + f.id,
      type: 'flight',
      label: `${f.airline.name} (${f.from} → ${f.to})`,
      sub: `${f.depTime} • ${f.durationText} • ${f.stops === 0 ? 'Direct' : '1 Stop'}`,
      priceUsd: f.price
    }));

    const portalA = document.createElement('a');
    portalA.className = 'btn outline sm';
    portalA.href = safeExternalUrl(f.airline.url);
    portalA.target = '_blank';
    portalA.rel = 'noopener noreferrer';
    portalA.textContent = 'Airline ↗';

    const bookBtn = document.createElement('button');
    bookBtn.type = 'button';
    bookBtn.className = 'btn sm';
    bookBtn.textContent = 'Book Office';
    bookBtn.addEventListener('click', () => {
      if (!checkRateLimit()) return;
      openWA(`Hello Hajar Tours! Please confirm live availability & office fare for:\nAirline: ${f.airline.name} (${f.id})\nRoute: ${lastSearchMeta.fromLabel} -> ${lastSearchMeta.toLabel}\nTrip: ${lastSearchMeta.tripType === 'round' ? 'Round Trip' : 'One Way'}\nDeparture: ${lastSearchMeta.depart} (${f.depTime})${lastSearchMeta.tripType === 'round' && lastSearchMeta.ret ? '\nReturn: ' + lastSearchMeta.ret : ''}\nCabin: ${f.cabin} | Passengers: ${lastSearchMeta.pax}\nEst. Price: ${formatPrice(f.price)}`);
    });

    acts.appendChild(saveBtn);
    acts.appendChild(portalA);
    acts.appendChild(bookBtn);
    col4.appendChild(pHead);
    col4.appendChild(acts);

    card.appendChild(col1); card.appendChild(col2); card.appendChild(col3); card.appendChild(col4);
    container.appendChild(card);
  });
}

function resetFlightFilters() {
  flightFilterState.stops = 'any';
  flightFilterState.sort = 'ai';
  flightFilterState.airlines.clear();
  const slider = document.getElementById('maxPriceSlider');
  flightFilterState.maxPrice = Number(slider.max);
  slider.value = slider.max;
  document.querySelectorAll('[data-sort]').forEach(b => b.classList.toggle('active', b.dataset.sort === 'ai'));
  document.querySelectorAll('[data-stops]').forEach(b => b.classList.toggle('active', b.dataset.stops === 'any'));
  renderAirlineFilterChips();
  renderFlightResults();
}

// ==========================================================
// 5. AI NATURAL-LANGUAGE INTENT PARSER
// ==========================================================
function parseAndApplyAiQuery(rawQuery) {
  const q = sanitizeText(rawQuery, 160);
  const ql = q.toLowerCase();
  if (!q) return 'Tell me a destination, budget, or airline and I will filter the best options for you!';

  const budgetMatch = ql.match(/(?:under|below|max|budget|less than|\$|usd)\s*\$?\s*(\d{3,4})/i);
  const maxBudget = budgetMatch ? parseInt(budgetMatch[1], 10) : null;
  const wantDirect = /\b(direct|nonstop|non-stop|no stop)\b/.test(ql);
  const wantCheap = /\b(cheap|cheapest|budget|lowest|affordable|economical)\b/.test(ql);
  const wantFast = /\b(fast|fastest|quickest|shortest)\b/.test(ql);
  const wantLuxury = /\b(luxury|honeymoon|5 star|5-star|business|first class|vip)\b/.test(ql);
  const wantVisaFree = /\b(visa[\s-]?free|no visa|without visa)\b/.test(ql);
  const wantBeach = /\b(beach|sea|resort|island|summer|sharm|maldives|cyprus)\b/.test(ql);

  const matchedAirlines = AIRLINES.filter(a =>
    ql.includes(a.name.toLowerCase()) ||
    ql.includes(a.name.split(' ')[0].toLowerCase()) ||
    new RegExp('\\b' + a.code.toLowerCase() + '\\b').test(ql) ||
    (a.code === 'ME' && /\bmea\b/.test(ql)) ||
    (a.code === 'TK' && /turkish/.test(ql)) ||
    (a.code === 'PC' && /pegasus/.test(ql))
  ).map(a => a.code);

  let matchedDest = null;
  for (const ap of AIRPORTS) {
    if (ap.code === 'BEY') continue;
    if (ql.includes(ap.city.toLowerCase()) || ql.includes(ap.country.toLowerCase()) || new RegExp('\\b' + ap.code.toLowerCase() + '\\b').test(ql)) {
      matchedDest = ap;
      break;
    }
  }

  if (!matchedDest && (wantVisaFree || wantBeach || wantLuxury || /\b(package|holiday|escape|trip|family)\b/.test(ql))) {
    const cat = wantVisaFree ? 'visafree' : (wantBeach ? 'beach' : (wantLuxury ? 'luxury' : (wantCheap || (maxBudget && maxBudget <= 550) ? 'budget' : 'all')));
    activePkgCat = cat;
    renderPackages(cat, maxBudget);
    document.querySelectorAll('#pkgFilterTabs .fpill').forEach(b => b.classList.toggle('active', b.dataset.pkg === cat));
    document.getElementById('packages').scrollIntoView({ behavior:'smooth' });
    const count = document.querySelectorAll('#packagesGrid .card').length;
    return `Filtered ${count} tailored Hajar Tours packages (${cat.toUpperCase()}${maxBudget ? ', under $' + maxBudget : ''}). Top picks include Istanbul, Sharm El Sheikh & Tbilisi!`;
  }

  document.querySelector('[data-tab="flight"]').click();
  if (matchedDest) document.getElementById('to').value = `${matchedDest.city} (${matchedDest.code})`;
  if (wantLuxury && /business/.test(ql)) document.getElementById('cabin').value = 'Business';

  const noteParts = [];
  if (matchedDest) noteParts.push(`Route: BEY → ${matchedDest.city}`);
  if (wantDirect) noteParts.push('Direct Only');
  if (maxBudget) noteParts.push(`Under $${maxBudget}`);
  if (matchedAirlines.length) noteParts.push(`Airlines: ${matchedAirlines.join(', ')}`);

  runFlightSearch({
    stops: wantDirect ? 0 : 'any',
    sort: wantCheap ? 'price' : (wantFast ? 'duration' : 'ai'),
    maxPrice: maxBudget,
    preferredAirlines: matchedAirlines,
    aiNote: noteParts.length ? `AI Applied Filters (${noteParts.join(' • ')})` : 'AI Smart Route Comparison'
  });

  return `Launched AI flight search to ${matchedDest ? matchedDest.city + ' (' + matchedDest.code + ')' : sanitizeText(document.getElementById('to').value, 50)}${wantDirect ? ' (Direct Only)' : ''}${maxBudget ? ' under $' + maxBudget : ''}${matchedAirlines.length ? ' featuring ' + matchedAirlines.join(', ') : ''}. Compare airlines above or tap Book Office!`;
}

// ==========================================================
// 6. AIRLINES DIRECTORY, PACKAGES & VISA CHECKER RENDERERS
// ==========================================================
function renderAirlinesDirectory(region = 'all', query = '') {
  const ql = sanitizeText(query, 50).toLowerCase();
  const filtered = AIRLINES.filter(a => {
    const regOk = region === 'all' || (region === 'bey' ? a.directBEY : a.region === region);
    const qOk = !ql || a.name.toLowerCase().includes(ql) || a.code.toLowerCase().includes(ql) || a.alliance.toLowerCase().includes(ql);
    return regOk && qOk;
  });

  const grid = document.getElementById('airlinesGrid');
  grid.textContent = '';
  filtered.forEach(a => {
    const card = document.createElement('div');
    card.className = 'airline-card';
    const top = document.createElement('div'); top.className = 'ac-top';
    const iata = document.createElement('div'); iata.className = 'airline-iata sm ' + a.cls; iata.textContent = a.code;
    const info = document.createElement('div'); info.className = 'ac-info';
    const h4 = document.createElement('h4'); h4.textContent = a.name;
    const sp = document.createElement('span'); sp.textContent = `${a.alliance} • ${a.bag}`;
    info.appendChild(h4); info.appendChild(sp);
    top.appendChild(iata); top.appendChild(info);

    const tags = document.createElement('div'); tags.className = 'ac-tags';
    const t1 = document.createElement('span'); t1.className = a.directBEY ? 'ac-tag bey' : 'ac-tag'; t1.textContent = a.directBEY ? 'Direct from BEY' : 'Connecting Hub';
    const t2 = document.createElement('span'); t2.className = 'ac-tag'; t2.textContent = 'Hub: ' + a.hubs[0];
    tags.appendChild(t1); tags.appendChild(t2);

    const foot = document.createElement('div'); foot.className = 'ac-foot';
    const cmpBtn = document.createElement('button'); cmpBtn.type = 'button'; cmpBtn.textContent = 'Compare Fares →';
    cmpBtn.addEventListener('click', () => {
      const defHub = a.hubs[0] === 'BEY' ? (a.hubs[1] || 'IST') : a.hubs[0];
      const ap = AIRPORTS.find(x => x.code === defHub) || AIRPORTS[1];
      document.querySelector('[data-tab="flight"]').click();
      document.getElementById('from').value = 'Beirut (BEY)';
      document.getElementById('to').value = `${ap.city} (${ap.code})`;
      runFlightSearch({ preferredAirlines: [a.code], aiNote: `Filtered for ${a.name} (${a.code})` });
    });
    const siteA = document.createElement('a');
    siteA.href = safeExternalUrl(a.url);
    siteA.target = '_blank';
    siteA.rel = 'noopener noreferrer';
    siteA.textContent = 'Official Site ↗';
    foot.appendChild(cmpBtn); foot.appendChild(siteA);

    card.appendChild(top); card.appendChild(tags); card.appendChild(foot);
    grid.appendChild(card);
  });
}

function renderPackages(cat = 'all', maxBudget = null) {
  const list = PACKAGES.filter(p => {
    const catOk = cat === 'all' || p.cats.includes(cat);
    const budOk = !maxBudget || p.price <= maxBudget;
    return catOk && budOk;
  });
  document.getElementById('pkgCountLabel').textContent = `Showing ${list.length} of ${PACKAGES.length} curated packages`;
  const grid = document.getElementById('packagesGrid');
  grid.textContent = '';

  list.forEach(p => {
    const isSaved = savedItems.some(x => x.id === 'pkg_' + p.id);
    const art = document.createElement('article'); art.className = 'card';
    const pw = document.createElement('div'); pw.className = 'photo-wrap';
    const img = document.createElement('img'); img.className = 'photo-img'; img.src = p.img; img.alt = p.title; img.loading = 'lazy';
    const tg = document.createElement('span'); tg.className = 'tag'; tg.textContent = p.tag;
    const vt = document.createElement('span'); vt.className = 'visa-tag' + (p.visaFree ? '' : ' req'); vt.textContent = p.visa;
    pw.appendChild(img); pw.appendChild(tg); pw.appendChild(vt);

    const body = document.createElement('div'); body.className = 'cardbody';
    const h3 = document.createElement('h3'); h3.textContent = p.title;
    const al = document.createElement('div'); al.className = 'card-airlines'; al.textContent = `✈️ ${p.airlines} • ${p.nights}`;
    const desc = document.createElement('p'); desc.textContent = p.desc;

    const bot = document.createElement('div'); bot.className = 'cardbottom';
    const pr = document.createElement('div'); pr.className = 'pkg-price';
    pr.appendChild(document.createTextNode('From '));
    const prStrong = document.createElement('strong'); prStrong.textContent = formatPrice(p.price);
    const prUnit = document.createElement('span'); prUnit.className = 'pkg-unit'; prUnit.textContent = ' / pax';
    pr.appendChild(prStrong); pr.appendChild(prUnit);

    const acts = document.createElement('div'); acts.className = 'pkg-actions';
    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'btn outline sm' + (isSaved ? ' saved-on' : '');
    saveBtn.textContent = isSaved ? '♥' : '♡';
    saveBtn.title = isSaved ? 'Remove from shortlist' : 'Save to shortlist';
    saveBtn.addEventListener('click', () => toggleSaveItem({
      id: 'pkg_' + p.id, type: 'package', label: p.title, sub: p.nights, priceUsd: p.price
    }));

    const fltBtn = document.createElement('button'); fltBtn.type = 'button'; fltBtn.className = 'link'; fltBtn.textContent = 'Flights';
    fltBtn.addEventListener('click', () => {
      const ap = AIRPORTS.find(a => a.code === p.destCode);
      document.querySelector('[data-tab="flight"]').click();
      if (ap) document.getElementById('to').value = `${ap.city} (${ap.code})`;
      runFlightSearch({ aiNote: `Flights for ${p.title}` });
    });

    const enqBtn = document.createElement('button'); enqBtn.type = 'button'; enqBtn.className = 'btn sm'; enqBtn.textContent = 'Enquire →';
    enqBtn.addEventListener('click', () => {
      if (!checkRateLimit()) return;
      openWA(`Hello Hajar Tours! I would like current dates & availability for the ${p.title} package (starting from ${formatPrice(p.price)}/person).`);
    });

    acts.appendChild(saveBtn); acts.appendChild(fltBtn); acts.appendChild(enqBtn);
    bot.appendChild(pr); bot.appendChild(acts);
    body.appendChild(h3); body.appendChild(al); body.appendChild(desc); body.appendChild(bot);
    art.appendChild(pw); art.appendChild(body);
    grid.appendChild(art);
  });
}

function lookupVisaRule(countryInput) {
  const q = sanitizeText(countryInput, 60).toLowerCase();
  if (!q) return null;
  return VISA_RULES_LB.find(r => r.keys.some(k => q.includes(k) || k.includes(q))) || {
    free: false,
    status: 'Visa Requirements Vary — Office Verification Recommended',
    docs: 'Valid passport (6+ months), travel itinerary & supporting documents. Contact Hajar Tours for exact embassy rules.',
    time: 'Confirm with our visa desk'
  };
}

function renderVisaResult(country, nat, purpose, date) {
  const rule = lookupVisaRule(country);
  const box = document.getElementById('visaResultBox');
  if (!rule) { box.classList.add('hidden'); return; }
  box.className = 'visa-result-box ' + (rule.free ? 'free' : 'req');
  box.textContent = '';

  const info = document.createElement('div');
  const pill = document.createElement('span');
  pill.className = 'visa-status-pill ' + (rule.free ? 'free' : 'req');
  pill.textContent = rule.status;
  const p1 = document.createElement('p');
  p1.className = 'visa-docs';
  p1.textContent = `Documents: ${rule.docs} • Est. Processing: ${rule.time}.`;
  info.appendChild(pill);
  info.appendChild(p1);

  const waBtn = document.createElement('button');
  waBtn.type = 'button';
  waBtn.className = 'btn wa-btn sm';
  waBtn.textContent = 'Prepare File on WhatsApp ↗';
  waBtn.addEventListener('click', () => {
    if (!checkRateLimit()) return;
    openWA(`Hello Hajar Tours, I need visa assistance:\nCountry: ${sanitizeText(country, 60)}\nNationality: ${sanitizeText(nat, 40)}\nPurpose: ${sanitizeText(purpose, 30)}\nTravel Date: ${date || 'Flexible'}`);
  });

  box.appendChild(info);
  box.appendChild(waBtn);
}

// ==========================================================
// 7. INITIALIZATION & SAFE EVENT BINDING
// ==========================================================
function initDates() {
  const fmt = d => d.toISOString().split('T')[0];
  const today = new Date();
  const d1 = new Date(); d1.setDate(today.getDate() + 14);
  const d2 = new Date(); d2.setDate(today.getDate() + 21);
  const todayStr = fmt(today);

  ['depart', 'returnDate', 'checkin', 'checkout', 'packageDate', 'visaDate'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.min = todayStr;
  });
  document.getElementById('depart').value = fmt(d1);
  document.getElementById('returnDate').value = fmt(d2);
  document.getElementById('checkin').value = fmt(d1);
  document.getElementById('checkout').value = fmt(d2);
  document.getElementById('packageDate').value = fmt(d1);

  document.getElementById('depart').addEventListener('change', e => {
    const ret = document.getElementById('returnDate');
    ret.min = e.target.value;
    if (ret.value && ret.value < e.target.value) ret.value = e.target.value;
  });
  document.getElementById('checkin').addEventListener('change', e => {
    const out = document.getElementById('checkout');
    out.min = e.target.value;
    if (out.value && out.value <= e.target.value) {
      const next = new Date(e.target.value);
      next.setDate(next.getDate() + 3);
      out.value = fmt(next);
    }
  });
}

function wireAutocomplete(inputId, listId) {
  const inp = document.getElementById(inputId);
  const list = document.getElementById(listId);
  function render() {
    const q = sanitizeText(inp.value, 40).toLowerCase();
    const matches = AIRPORTS.filter(a =>
      !q || a.city.toLowerCase().includes(q) || a.country.toLowerCase().includes(q) || a.code.toLowerCase().includes(q)
    ).slice(0, 8);
    list.textContent = '';
    if (!matches.length) { list.classList.add('hidden'); return; }
    matches.forEach(a => {
      const div = document.createElement('div');
      div.className = 'ac-item';
      const left = document.createElement('span');
      const strong = document.createElement('strong');
      strong.textContent = a.city;
      left.appendChild(strong);
      left.appendChild(document.createTextNode(', ' + a.country));
      const code = document.createElement('span');
      code.className = 'ac-code';
      code.textContent = a.code;
      div.appendChild(left);
      div.appendChild(code);
      div.addEventListener('mousedown', () => {
        inp.value = `${a.city} (${a.code})`;
        list.classList.add('hidden');
      });
      list.appendChild(div);
    });
    list.classList.remove('hidden');
  }
  inp.addEventListener('focus', render);
  inp.addEventListener('input', render);
  document.addEventListener('click', e => {
    if (!inp.contains(e.target) && !list.contains(e.target)) list.classList.add('hidden');
  });
}

function toggleAiDrawer(forceState) {
  const d = document.getElementById('aiDrawer');
  const open = typeof forceState === 'boolean' ? forceState : d.classList.contains('hidden');
  d.classList.toggle('hidden', !open);
  if (open) document.getElementById('aiChatInput').focus();
}

function appendChat(role, text) {
  const body = document.getElementById('aiChatBody');
  const div = document.createElement('div');
  div.className = 'chat-msg ' + (role === 'user' ? 'user' : 'bot');
  div.textContent = sanitizeMultiline(text, 700);
  body.appendChild(div);
  body.scrollTop = body.scrollHeight;
}

function initApp() {
  savedItems = loadSavedItems();
  persistSavedItems();
  initDates();
  wireAutocomplete('from', 'fromAc');
  wireAutocomplete('to', 'toAc');
  renderAirlinesDirectory();
  renderPackages();

  // Currency & Language
  document.getElementById('currencySelect').addEventListener('change', e => {
    if (CURRENCIES[e.target.value]) {
      activeCurrency = e.target.value;
      renderPackages(activePkgCat);
      if (currentFlights.length) renderFlightResults();
      showToast('Prices updated to ' + activeCurrency);
    }
  });
  document.getElementById('langToggle').addEventListener('click', () => {
    applyLanguage(activeLang === 'en' ? 'ar' : 'en');
  });

  // Booking Tabs
  const tabs = [...document.querySelectorAll('.tab')];
  const forms = [...document.querySelectorAll('.bookingform')];
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(x => x.classList.toggle('active', x === t));
    forms.forEach(f => f.classList.toggle('hidden', f.id !== t.dataset.tab + 'Form'));
    if (t.dataset.tab !== 'flight') document.getElementById('flightResultsArea').classList.add('hidden');
  }));

  // Swap & Trip Type
  document.getElementById('swapAirports').addEventListener('click', () => {
    const f = document.getElementById('from'), t = document.getElementById('to');
    const tmp = f.value; f.value = t.value; t.value = tmp;
  });
  document.querySelectorAll('input[name="tripType"]').forEach(r => {
    r.addEventListener('change', () => {
      document.getElementById('returnWrap').classList.toggle('hidden', r.value === 'oneway' && r.checked);
    });
  });

  // Flight Search & Filters
  document.getElementById('flightForm').addEventListener('submit', e => { e.preventDefault(); runFlightSearch(); });
  document.querySelectorAll('[data-sort]').forEach(b => b.addEventListener('click', () => {
    flightFilterState.sort = b.dataset.sort;
    document.querySelectorAll('[data-sort]').forEach(x => x.classList.toggle('active', x === b));
    renderFlightResults();
  }));
  document.querySelectorAll('[data-stops]').forEach(b => b.addEventListener('click', () => {
    flightFilterState.stops = b.dataset.stops;
    document.querySelectorAll('[data-stops]').forEach(x => x.classList.toggle('active', x === b));
    renderFlightResults();
  }));
  document.getElementById('maxPriceSlider').addEventListener('input', e => {
    flightFilterState.maxPrice = Number(e.target.value);
    renderFlightResults();
  });
  document.getElementById('sendAllSearchWa').addEventListener('click', () => {
    if (!checkRateLimit()) return;
    openWA(`Hello Hajar Tours! Please check live airline seats & best office rate:\nFrom: ${lastSearchMeta.fromLabel}\nTo: ${lastSearchMeta.toLabel}\nTrip: ${lastSearchMeta.tripType}\nDeparture: ${lastSearchMeta.depart}\nReturn: ${lastSearchMeta.ret || 'One Way'}\nCabin: ${lastSearchMeta.cabin} | Passengers: ${lastSearchMeta.pax}\nMax Budget: ${formatPrice(flightFilterState.maxPrice)}`);
  });

  // Hero AI Form & Chips
  document.getElementById('aiHeroForm').addEventListener('submit', e => {
    e.preventDefault();
    const res = parseAndApplyAiQuery(document.getElementById('aiHeroQuery').value);
    showToast(res);
  });
  document.querySelectorAll('#aiHeroChips .ai-chip').forEach(c => c.addEventListener('click', () => {
    document.getElementById('aiHeroQuery').value = c.dataset.ai;
    parseAndApplyAiQuery(c.dataset.ai);
  }));

  // Airlines Directory & Packages Filters
  document.querySelectorAll('#airlineRegionTabs .fpill').forEach(b => b.addEventListener('click', () => {
    activeAirlineRegion = b.dataset.region;
    document.querySelectorAll('#airlineRegionTabs .fpill').forEach(x => x.classList.toggle('active', x === b));
    renderAirlinesDirectory(activeAirlineRegion, document.getElementById('airlineSearchInput').value);
  }));
  document.getElementById('airlineSearchInput').addEventListener('input', e => {
    renderAirlinesDirectory(activeAirlineRegion, e.target.value);
  });
  document.querySelectorAll('#pkgFilterTabs .fpill').forEach(b => b.addEventListener('click', () => {
    activePkgCat = b.dataset.pkg;
    document.querySelectorAll('#pkgFilterTabs .fpill').forEach(x => x.classList.toggle('active', x === b));
    renderPackages(activePkgCat);
  }));

  // Hotel, Package, Visa & Contact Forms (with Honeypot + Rate Limit + Input Validation)
  document.getElementById('hotelForm').addEventListener('submit', e => {
    e.preventDefault();
    if (isHoneypotTripped(e.target) || !checkRateLimit()) return;
    openWA(`Hello Hajar Tours, please quote hotel options:\nDestination: ${sanitizeText(document.getElementById('hotelCity').value, 80)}\nCheck-in: ${document.getElementById('checkin').value}\nCheck-out: ${document.getElementById('checkout').value}\nRooms/Guests: ${document.getElementById('guests').value}`);
  });
  document.getElementById('packageForm').addEventListener('submit', e => {
    e.preventDefault();
    if (isHoneypotTripped(e.target) || !checkRateLimit()) return;
    openWA(`Hello Hajar Tours, please suggest holiday packages:\nDestination/Vibe: ${sanitizeText(document.getElementById('packageDest').value, 80)}\nDeparture: ${document.getElementById('packageDate').value || 'Flexible'}\nTravelers: ${document.getElementById('packagePax').value}\nBudget: ${sanitizeText(document.getElementById('budget').value, 30) || 'Flexible'}`);
  });
  document.getElementById('visaForm').addEventListener('submit', e => {
    e.preventDefault();
    if (isHoneypotTripped(e.target)) return;
    renderVisaResult(
      document.getElementById('visaCountry').value,
      document.getElementById('nationality').value,
      document.getElementById('purpose').value,
      document.getElementById('visaDate').value
    );
  });
  document.getElementById('contactForm').addEventListener('submit', e => {
    e.preventDefault();
    if (isHoneypotTripped(e.target) || !checkRateLimit()) return;
    const phone = sanitizeText(document.getElementById('cphone').value, 24);
    if (!/^[+\d\s\-()]{6,24}$/.test(phone)) {
      showToast('Please enter a valid phone or WhatsApp number.');
      return;
    }
    openWA(`Hello Hajar Tours, new office enquiry:\nName: ${sanitizeText(document.getElementById('cname').value, 70)}\nPhone: ${phone}\nService: ${document.getElementById('cservice').value}\nDestination: ${sanitizeText(document.getElementById('cdestination').value, 70)}\nDetails: ${sanitizeText(document.getElementById('cdetails').value, 600)}`);
  });

  // Shortlist Modal
  const savedModal = document.getElementById('savedModal');
  document.getElementById('openSavedBtn').addEventListener('click', () => { renderSavedModal(); savedModal.classList.remove('hidden'); });
  document.getElementById('closeSavedModal').addEventListener('click', () => savedModal.classList.add('hidden'));
  savedModal.addEventListener('click', e => { if (e.target === savedModal) savedModal.classList.add('hidden'); });
  document.getElementById('clearSavedBtn').addEventListener('click', () => {
    savedItems = []; persistSavedItems(); renderSavedModal(); renderPackages(activePkgCat);
    if (currentFlights.length) renderFlightResults();
  });
  document.getElementById('sendSavedWaBtn').addEventListener('click', () => {
    if (!savedItems.length) { showToast('Save at least one flight or package first.'); return; }
    if (!checkRateLimit()) return;
    const lines = savedItems.map((x, i) => `${i + 1}. ${x.label} (${x.sub}) — Est. ${formatPrice(x.priceUsd)}`).join('\n');
    openWA(`Hello Hajar Tours! Here is my saved trip shortlist:\n${lines}\n\nPlease share live availability & best office rates.`);
  });

  // AI Drawer
  document.getElementById('openAiHeaderBtn').addEventListener('click', () => toggleAiDrawer(true));
  document.getElementById('fabAiBtn').addEventListener('click', () => toggleAiDrawer());
  document.getElementById('closeAiDrawerBtn').addEventListener('click', () => toggleAiDrawer(false));
  document.getElementById('aiChatForm').addEventListener('submit', e => {
    e.preventDefault();
    const inp = document.getElementById('aiChatInput');
    const q = sanitizeText(inp.value, 200);
    if (!q) return;
    appendChat('user', q);
    inp.value = '';
    const ql = q.toLowerCase();
    let reply = '';
    if (/visa[\s-]?free|no visa/.test(ql)) {
      reply = 'Top Visa-Free / Easy-Entry escapes for Lebanese passports:\n• Istanbul & Antalya (Direct 1h 55m on MEA/Turkish/Pegasus)\n• Tbilisi & Batumi, Georgia (Visa-Free)\n• Jordan / Amman (Direct on MEA/RJ)\n• Maldives (Free 30-day Visa on Arrival)\n• Sharm El Sheikh (Easy group visa).\nI also filtered the Packages section for you!';
      activePkgCat = 'visafree';
      renderPackages('visafree');
    } else if (/schengen|europe visa|italy visa|france visa/.test(ql)) {
      reply = 'For a Schengen Visa (Italy, France, Greece, Germany, Spain), Hajar Tours prepares your full file: confirmed flight itinerary, hotel reservation, travel medical insurance & embassy appointment. Message us on WhatsApp (+961 76 445 440) to start!';
    } else if (/baggage|luggage|kg/.test(ql)) {
      reply = 'Standard Checked Baggage from Beirut (BEY):\n• MEA / Turkish / Emirates / Qatar: 30 kg Economy\n• Air France / Lufthansa / Aegean: 23 kg Economy\n• Pegasus / AJet / flydubai / Air Arabia: 20 kg Value (upgradeable to 30 kg).';
    } else {
      reply = parseAndApplyAiQuery(q);
    }
    setTimeout(() => appendChat('bot', reply), 160);
  });

  // Mobile Menu
  const menuBtn = document.getElementById('menuBtn');
  const navLinks = document.getElementById('navLinks');
  menuBtn.addEventListener('click', () => navLinks.classList.toggle('open'));
  navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => navLinks.classList.remove('open')));
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', initApp);
}

// Export pure helpers for automated security & unit tests
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { sanitizeText, sanitizeMultiline, escapeHtml, safeExternalUrl, extractAirport, generateMultiAirlineFlights, lookupVisaRule };
}
