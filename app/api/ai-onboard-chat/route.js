import { NextResponse } from 'next/server';
import {
  initOnboardingSession,
  resolveOrigin,
  normalizeIndianPhone,
  normalizeTrade,
  normalizePincode
} from '@/lib/onboarding.js';
import {
  checkRateLimit,
  checkWindowRateLimit,
  getClientIp,
  buildRateLimitHeaders
} from '@/lib/rate-limiter.js';

// Common Bangalore localities for smart Indian locality matching
const KNOWN_BANGALORE_LOCALITIES = [
  'Whitefield',
  'Koramangala',
  'Indiranagar',
  'HSR Layout',
  'Electronic City',
  'Jayanagar',
  'Marathahalli',
  'Bellandur',
  'BTM Layout',
  'Malleshwaram',
  'Hebbal',
  'Yelahanka',
  'Sarjapur',
  'Thanisandra',
  'Banashankari',
  'Rajajinagar',
  'JP Nagar',
  'RT Nagar',
  'Domlur',
  'Kalyan Nagar',
  'Vijayanagar',
  'Basavanagudi',
  'Richmond Town',
  'Frazer Town',
  'Ulsoor',
  'Mahadevapura',
  'KR Puram',
  'Kengeri',
  'Kanakapura Road',
  'Bannerghatta Road',
  'Kundalahalli',
  'Brookefield',
  'Kadugodi',
  'Varthur',
  'Hoodi',
  'Nagawara',
  'Hennur',
  'Horamavu',
  'Ramamurthy Nagar',
  'Harlur',
  'Kasavanahalli',
  'Kudlu Gate',
  'Bommanahalli',
  'Begur',
  'Singasandra',
  'Attibele',
  'Chandapura',
  'Devanahalli',
  'Yeshwanthpur',
  'Peenya',
  'Nagarbhavi'
];

const KNOWN_INDIAN_CITIES = [
  'Bangalore',
  'Bengaluru',
  'Mumbai',
  'Delhi',
  'New Delhi',
  'Hyderabad',
  'Chennai',
  'Pune',
  'Kolkata',
  'Ahmedabad',
  'Jaipur',
  'Lucknow',
  'Chandigarh',
  'Noida',
  'Gurgaon',
  'Gurugram',
  'Ghaziabad',
  'Faridabad',
  'Indore',
  'Bhopal',
  'Coimbatore',
  'Kochi',
  'Mysore',
  'Mysuru',
  'Nagpur',
  'Surat',
  'Vadodara',
  'Patna'
];

/**
 * Extracts entities using intelligent regex and heuristic NLP
 */
function extractEntitiesHeuristically(text, currentData = {}) {
  const input = String(text || '').trim();
  const lower = input.toLowerCase();
  const extracted = { ...currentData };

  // 1. Phone number extraction (10-digit Indian mobile starting with 6, 7, 8, 9)
  // Check exact 10-digit word boundary first to avoid merging with experience digits (e.g. "9876543210 ... 8 saal")
  const directMatch = input.match(/\b([6-9]\d{9})\b/);
  if (directMatch) {
    extracted.phone_number = directMatch[1];
  } else {
    // Handles +91, 0, spaces, hyphens
    const phoneRegex = /(?:\+?91[\s-]*)?(?:0[\s-]*)?([6-9]\d{4}[\s-]?\d{5})\b/;
    const formattedMatch = input.match(phoneRegex);
    if (formattedMatch && formattedMatch[1]) {
      const normalized = normalizeIndianPhone(formattedMatch[1]);
      if (normalized) extracted.phone_number = normalized;
    } else {
      // Look for individual 10+ digits sequence before non-digit words
      const seqMatch = input.match(/(?:mobile|phone|number|no|contact)?[\s:]*(?:\+?91[\s-]*)?(?:0[\s-]*)?([6-9]\d{9})/i);
      if (seqMatch && seqMatch[1]) {
        extracted.phone_number = seqMatch[1];
      }
    }
  }

  // 2. Trade extraction (all 14 standard website trades across English + Indian languages)
  if (!extracted.trade) {
    if (/(?:\b(tank\s*&?\s*sump|sump\s*clean|water\s*tank\s*clean|tank\s*cleaner|sump\s*cleaner)\b|टैंक\s*सफाई|टाकी|संप|ಟ್ಯಾಂಕ್|தொட்டி|ట్యాంక్|ট্যাঙ্ক)/i.test(lower)) {
      extracted.trade = 'Tank & Sump Cleaner';
    } else if (/(?:\b(ac\s*technician|ac\s*tech|ac\s*repair|ac\s*service|air\s*conditioner|air\s*conditioning|hvac)\b|एसी\s*तकनीशियन|एसी\s*मिस्त्री|एसी\s*तंत्रज्ञ|ಎಸಿ\s*ಟೆಕ್ನಿಷಿಯನ್|ஏசி\s*டெக்னீஷியன்|ఏసీ\s*టెక్నీషియన్|এসি\s*টেকনিশিয়ান)/i.test(lower)) {
      extracted.trade = 'AC Technician';
    } else if (/(?:\b(welder|welding|metal\s*fabrication|fabricator|fabrication|grill\s*work)\b|वेल्डर|वेल्डिंग|ವೆಲ್ಡರ್|வெல்டர்|వెల్డర్|ওয়েল্ডার)/i.test(lower)) {
      extracted.trade = 'Welder';
    } else if (/(?:\b(mason|masonry|rajmistri|mistri|brickwork|plastering)\b|राजमिस्त्री|मिस्त्री|गवंडी|ಮೇಸ್ತ್ರಿ|மேஸ்திரி|మేస్త్రీ|রাজমিস্ত্রি)/i.test(lower)) {
      extracted.trade = 'Mason';
    } else if (/(?:\b(gardener|gardening|landscaper|landscaping|mali|lawn\s*care)\b|माली|माळी|ತೋಟಗಾರ|தோட்டக்காரர்|తోటమాలి|মালী)/i.test(lower)) {
      extracted.trade = 'Gardener';
    } else if (/(?:\b(barber|haircut|hair\s*stylist|grooming)\b|नाई|बार्बर|न्हावी|ಕ್ಷೌರಿಕ|முடி\s*திருத்துபவர்|బార్బర్|নাপিত)/i.test(lower)) {
      extracted.trade = 'Barber';
    } else if (/(?:\b(pest\s*control|termite|exterminator|cockroach\s*control)\b|पेस्ट\s*कंट्रोल|ಪೆಸ್ಟ್\s*ಕಂಟ್ರೋಲ್|பூச்சி\s*கட்டுப்பாடு|పెస్ట్\s*కంట్రోల్|পেস্ট\s*কন্ট্রোল)/i.test(lower)) {
      extracted.trade = 'Pest Control';
    } else if (/(?:\b(deep\s*cleaning|house\s*cleaning|home\s*cleaning|housekeeping)\b|डीप\s*क्लीनिंग|डीप\s*क्लिनिंग|ಡೀಪ್\s*ಕ್ಲೀನಿಂಗ್|டீப்\s*கிளீனிங்|డీప్\s*క్లీనింగ్|ডিপ\s*ক্লিনিং)/i.test(lower)) {
      extracted.trade = 'Deep Cleaning';
    } else if (/(?:\b(roofer|roofing|roof\s*repair|terrace\s*waterproofing)\b|रूफर|छप्पर|ರೂಫರ್|கூரை|రూఫర్|রুফার)/i.test(lower)) {
      extracted.trade = 'Roofer';
    } else if (/(?:\b(flooring\s*expert|flooring|marble\s*polishing|tile\s*laying)\b|फ्लोरिंग|फ्लोअरिंग|ಫ್ಲೋರಿಂಗ್|ஃப்ளோரிங்|ఫ్లోరింగ్|ফ্লোরিং)/i.test(lower)) {
      extracted.trade = 'Flooring Expert';
    } else if (
      /(?:\b(carpenter|carpentry|badhai|badaee|badhaiji|furniture|plywood|woodwork|almirah|wardrobe|door fitting|shutter)\b|बढ़ई|कारपेंटर|सुतार|ಕಾರ್ಪೆಂಟರ್|தச்சர்|కార్పెంటర్|কার্পেন্টার)/i.test(lower)
    ) {
      extracted.trade = 'carpentry';
    } else if (
      /(?:\b(painter|painting|paint|putty|primer|whitewash|texture|rangai)\b|रंगाई|पेंटर|ಪೇಂಟರ್|பெயிண்டர்|పెయింటర్|পেইন্টার)/i.test(lower)
    ) {
      extracted.trade = 'painting';
    } else if (
      /(?:\b(plumber|plumbing|leak|leakage|pipe|tap|faucet|water tank|flush|drain|bathroom fitting)\b|नल|प्लंबर|ಪ್ಲಂಬರ್|பிளம்பர்|ప్లంబర్|প্লাম্বার)/i.test(lower)
    ) {
      extracted.trade = 'plumbing';
    } else if (
      /(?:\b(electrician|electrical|electric|wiring|switch|socket|mcb|fan fitting|inverter|geyser wiring)\b|बिजली|इलेक्ट्रीशियन|इलेक्ट्रिशियन|ಎಲೆಕ್ಟ್ರಿಷಿಯನ್|எலக்ட்ரீஷியன்|ఎలక్ట్రీషియన్|ইলেকট্রিশিয়ান)/i.test(lower)
    ) {
      extracted.trade = 'electrical';
    }
  }

  // 3. Experience years extraction
  const expMatch =
    input.match(/(\d{1,2})\s*(?:\+?\s*)?(?:years?|yrs?|saal|साल|varsh|वर्ष|baras)\b/i) ||
    input.match(/(?:experience|exp|anubhav|tajurba)\s*(?:of|is|:)?\s*(\d{1,2})/i);
  if (expMatch && expMatch[1]) {
    const yrs = parseInt(expMatch[1], 10);
    if (!Number.isNaN(yrs) && yrs >= 0 && yrs <= 60) {
      extracted.experience_years = yrs;
    }
  }

  // 4. Locality & City extraction
  // Check known cities first so we can avoid capturing city name as locality
  for (const city of KNOWN_INDIAN_CITIES) {
    const cityRegex = new RegExp(`\\b${city.replace(/\s+/g, '\\s+')}\\b`, 'i');
    if (cityRegex.test(input)) {
      extracted.city = city === 'Bengaluru' ? 'Bangalore' : city;
      break;
    }
  }

  // Check known Bangalore localities
  for (const loc of KNOWN_BANGALORE_LOCALITIES) {
    const locRegex = new RegExp(`\\b${loc.replace(/\s+/g, '\\s+')}\\b`, 'i');
    if (locRegex.test(input)) {
      extracted.locality = loc;
      if (!extracted.city) extracted.city = 'Bangalore';
      break;
    }
  }

  // If no known locality was found, look for patterns like "in [Location]", "at [Location]", "[Location] se"
  if (!extracted.locality) {
    const locationPatterns = [
      /(?:in|at|from|near|around|area|locality)\s+([A-Za-z]{3,20}(?:\s+[A-Za-z]{3,20})?)/i,
      /([A-Za-z]{3,20}(?:\s+[A-Za-z]{3,20})?)\s+(?:se|mein|me|ilake|area|rehta|ka)\b/i
    ];
    const ignoreLocWords = new Set([
      'carpenter', 'carpentry', 'painter', 'painting', 'plumber', 'plumbing',
      'electrician', 'electrical', 'welder', 'welding', 'mason', 'masonry',
      'gardener', 'gardening', 'barber', 'roofer', 'roofing', 'flooring',
      'technician', 'cleaner', 'cleaning', 'pest', 'control', 'years', 'yrs',
      'saal', 'varsh', 'phone', 'mobile', 'number', 'call', 'today', 'work',
      'working', 'experience', 'india', 'the', 'and', 'hai', 'hoon', 'hu'
    ]);
    for (const pat of locationPatterns) {
      const locMatch = input.match(pat);
      if (locMatch && locMatch[1]) {
        let candidate = locMatch[1].trim();
        // Strip trailing noise or known city from two-word candidate
        const words = candidate.split(/\s+/).filter((w) => {
          const wl = w.toLowerCase();
          return !ignoreLocWords.has(wl) && !KNOWN_INDIAN_CITIES.some((c) => c.toLowerCase() === wl);
        });
        candidate = words.join(' ').trim();
        if (candidate.length >= 3) {
          extracted.locality = candidate;
          if (!extracted.city) extracted.city = 'Bangalore';
          break;
        }
      }
    }
  }

  // 5. Pincode extraction (6-digit)
  const pinMatch = input.match(/\b([1-9]\d{5})\b/);
  if (pinMatch && pinMatch[1]) {
    extracted.pincode = pinMatch[1];
  }

  // 6. Name extraction
  if (!extracted.full_name) {
    const stopAndNoiseWords = new Set([
      'hai', 'hain', 'hoon', 'hu', 'ji', 'and', 'aur', 'or', 'from', 'se',
      'in', 'at', 'is', 'am', 'main', 'mein', 'me', 'i', 'my', 'the', 'a', 'an',
      'carpenter', 'carpentry', 'painter', 'painting', 'plumber', 'plumbing',
      'electrician', 'electrical', 'welder', 'welding', 'mason', 'masonry',
      'gardener', 'gardening', 'barber', 'roofer', 'roofing', 'flooring',
      'technician', 'cleaner', 'badhai', 'mistri', 'here', 'available',
      'work', 'working', 'live', 'living', 'years', 'yrs', 'saal', 'varsh',
      'mobile', 'phone', 'number', 'contact', 'experience'
    ]);

    const cleanNameCandidate = (raw) => {
      const parts = String(raw || '')
        .replace(/[,.;:!?]/g, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean);
      const cleaned = [];
      for (const word of parts) {
        if (stopAndNoiseWords.has(word.toLowerCase())) break;
        cleaned.push(word);
      }
      const joined = cleaned.join(' ').trim();
      return joined.length >= 2 ? joined : '';
    };

    const namePatterns = [
      /(?:mera naam|my name is|name is|this is|naam hai|naam|माझे नाव|আমার নাম|ನನ್ನ ಹೆಸರು|என் பெயர்|నా పేరు)\s+([A-Za-z\u0900-\u0D7F]{2,25}(?:\s+[A-Za-z\u0900-\u0D7F]{1,25}){0,2})/i,
      /(?:myself|call me|i am|i'm)\s+([A-Za-z\u0900-\u0D7F]{2,25}(?:\s+[A-Za-z\u0900-\u0D7F]{1,25}){0,2})/i
    ];
    for (const pat of namePatterns) {
      const nmMatch = input.match(pat);
      if (nmMatch && nmMatch[1]) {
        const candidate = cleanNameCandidate(nmMatch[1]);
        if (candidate && !KNOWN_BANGALORE_LOCALITIES.some((l) => l.toLowerCase() === candidate.toLowerCase())) {
          extracted.full_name = candidate;
          break;
        }
      }
    }

    // Fallback if user entered a short clean name or comma-first intro (e.g. "Ramesh Kumar" or "Ramesh Kumar, carpenter...")
    const firstChunk = input.split(',')[0].trim();
    if (!extracted.full_name && /^[A-Za-z\u0900-\u0D7F]{2,20}(?:\s+[A-Za-z\u0900-\u0D7F]{2,20}){0,2}$/.test(firstChunk)) {
      const candidate = cleanNameCandidate(firstChunk);
      const matchesLocality = KNOWN_BANGALORE_LOCALITIES.some((l) => l.toLowerCase() === candidate.toLowerCase());
      const matchesCity = KNOWN_INDIAN_CITIES.some((c) => c.toLowerCase() === candidate.toLowerCase());
      if (candidate && !matchesLocality && !matchesCity) {
        extracted.full_name = candidate;
      }
    }
  }

  // 7. Email extraction
  if (!extracted.email) {
    const emailMatch = input.match(/\b([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/);
    if (emailMatch && emailMatch[1]) {
      extracted.email = emailMatch[1].trim().toLowerCase();
    }
  }

  return extracted;
}

const LANGUAGE_PROMPT_NAMES = {
  en: 'English / Indian English',
  hi: 'Hindi / Hinglish',
  kn: 'Kannada (natural spoken Kannada)',
  ta: 'Tamil (natural spoken Tamil)',
  te: 'Telugu (natural spoken Telugu)',
  mr: 'Marathi (natural spoken Marathi)',
  bn: 'Bengali (natural spoken Bengali)'
};

function normalizeChatLang(lang) {
  const code = String(lang || 'en').toLowerCase().trim().split('-')[0];
  return LANGUAGE_PROMPT_NAMES[code] ? code : 'en';
}

/**
 * Calls Gemini API if available to extract entities and generate natural response
 */
async function callGeminiExtractor(messages, currentData, userLang) {
  const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!geminiKey) return null;

  const langCode = normalizeChatLang(userLang);
  const langLabel = LANGUAGE_PROMPT_NAMES[langCode];

  try {
    const prompt = `You are the Carpenterwala Pro Onboarding Voice Assistant for Indian home service technicians across all trades (Carpenter, Painter, Electrician, Plumber, AC Technician, Mason, Welder, Gardener, Barber, Pest Control, Deep Cleaning, Roofer, Flooring Expert, Tank & Sump Cleaner, or any custom trade up to 30 characters).
Carpenterwala provides 0% commission direct customer calls in India (primarily Bengaluru).
Your goal: Conversationally extract these 7 details from the technician:
1. full_name (e.g. "Ramesh Kumar")
2. email (valid email address for website login, e.g. "ramesh@example.com")
3. trade (one of: "Carpenter", "Painter", "Electrician", "Plumber", "AC Technician", "Mason", "Welder", "Gardener", "Barber", "Pest Control", "Deep Cleaning", "Roofer", "Flooring Expert", "Tank & Sump Cleaner", or any custom trade name up to 30 characters)
4. city (default "Bangalore" if in India)
5. locality (e.g. "Whitefield", "Koramangala", "HSR Layout")
6. phone_number (10-digit Indian mobile number)
7. experience_years (integer number of years, e.g. 5)

Current known data: ${JSON.stringify(currentData)}
User preferred language: ${langLabel}

Conversation history:
${messages.map((m) => `${m.role === 'user' ? 'Technician' : 'Assistant'}: ${m.content}`).join('\n')}

Output STRICT JSON only:
{
  "extracted": {
    "full_name": string or null,
    "email": string or null,
    "trade": string (standard website trade or custom trade up to 30 chars) or null,
    "city": string or null,
    "locality": string or null,
    "phone_number": string (10 digits) or null,
    "experience_years": number or null
  },
  "reply": string (Friendly, short, conversational response strictly in ${langLabel}. If all required details [full_name, email, trade, locality, phone_number] are present, celebrate that their link is ready! If any are missing, warmly ask for the missing ones in 1 short sentence).
}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(6000),
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            maxOutputTokens: 300,
            temperature: 0.2,
            responseMimeType: 'application/json'
          }
        })
      }
    );

    if (!res.ok) return null;

    const data = await res.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;

    const parsed = JSON.parse(rawText.trim());
    return parsed;
  } catch (err) {
    console.warn('[Gemini Extractor] Fallback to heuristic:', err.message);
    return null;
  }
}

const LOCALIZED_REPLIES = {
  en: {
    done: (n) => `Awesome${n ? ` ${n}` : ''}! Your details have been captured. Open the link below to upload your Aadhaar card and start receiving direct customer calls with 0% commission.`,
    phone: (n) => `Great${n ? ` ${n}` : ''}! Please share your 10-digit mobile number so we can activate your profile.`,
    tradeAndLocality: (n) => `Welcome${n ? ` ${n}` : ''}! What is your trade (e.g. Carpenter, Painter, Plumber, Electrician, Welder, AC Technician, or any custom trade) and which locality do you work in?`,
    trade: (n) => `Great${n ? ` ${n}` : ''}! What is your main trade? (e.g. Carpenter, Painter, Plumber, Electrician, Welder, AC Technician, Mason, or any custom trade)`,
    locality: (n) => `Thanks${n ? ` ${n}` : ''}! Which locality or city do you work in? (e.g. Whitefield, Koramangala, Bangalore)`,
    email: (n) => `Thanks${n ? ` ${n}` : ''}! Please share your email address so you can securely log in to Carpenterwala.`,
    name: () => 'Hello! Please tell us your full name.',
    fallback: () => 'Please speak or type your name, email, trade, locality, and 10-digit mobile number.',
    invalidPhone: () => 'Please provide a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9 (e.g. 9876543210).'
  },
  hi: {
    done: (n) => `शानदार${n ? ` ${n} जी` : ''}! आपकी जानकारी दर्ज हो गई है। नीचे दिए गए बटन पर टैप करके अपने आधार कार्ड की फ़ोटो अपलोड करें और 0% कमीशन पर सीधे कस्टमर कॉल पाना शुरू करें।`,
    phone: (n) => `बहुत बढ़िया${n ? ` ${n} जी` : ''}! कृपया अपना 10 अंकों का मोबाइल नंबर बताएं ताकि हम आपकी प्रोफ़ाइल एक्टिवेट कर सकें।`,
    tradeAndLocality: (n) => `नमस्ते${n ? ` ${n} जी` : ''}! आप किस काम में एक्सपर्ट हैं (जैसे कारपेंटर, पेंटर, प्लंबर, इलेक्ट्रीशियन, वेल्डर, एसी तकनीशियन आदि) और किस इलाके में काम करते हैं?`,
    trade: (n) => `बहुत अच्छा${n ? ` ${n} जी` : ''}! आपका मुख्य काम क्या है? (जैसे कारपेंटर, पेंटर, प्लंबर, इलेक्ट्रीशियन, वेल्डर, एसी तकनीशियन, राजमिस्त्री आदि)`,
    locality: (n) => `धन्यवाद${n ? ` ${n} जी` : ''}! आप किस शहर या इलाके में काम करते हैं? (जैसे: व्हाइटफ़ील्ड, कोरमंगला, बैंगलोर)`,
    email: (n) => `धन्यवाद${n ? ` ${n} जी` : ''}! कृपया अपना ईमेल पता (Email ID) बताएं, जिससे आप कारपेंटरवाला वेबसाइट पर लॉगिन कर सकें।`,
    name: () => 'नमस्ते! कृपया अपना पूरा नाम बताएं।',
    fallback: () => 'कृपया अपना नाम, ईमेल, काम, इलाका और 10 अंकों का मोबाइल नंबर बोलकर या लिखकर बताएं।',
    invalidPhone: () => 'कृपया सही 10 अंकों का भारतीय मोबाइल नंबर बताएं जो 6, 7, 8 या 9 से शुरू होता हो (जैसे: 9876543210)।'
  },
  kn: {
    done: (n) => `ಅದ್ಭುತ${n ? ` ${n} ಅವರೇ` : ''}! ನಿಮ್ಮ ವಿವರಗಳು ದಾಖಲಾಗಿವೆ. ಕೆಳಗಿನ ಲಿಂಕ್ ತೆರೆದು ನಿಮ್ಮ ಆಧಾರ್ ಕಾರ್ಡ್ ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ ಮತ್ತು 0% ಕಮಿಷನ್‌ನಲ್ಲಿ ನೇರ ಗ್ರಾಹಕರ ಕರೆಗಳನ್ನು ಪಡೆಯಿರಿ.`,
    phone: (n) => `ಧನ್ಯವಾದಗಳು${n ? ` ${n} ಅವರೇ` : ''}! ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಆಕ್ಟಿವೇಟ್ ಮಾಡಲು ದಯವಿಟ್ಟು ನಿಮ್ಮ 10 ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ತಿಳಿಸಿ.`,
    tradeAndLocality: (n) => `ನಮಸ್ಕಾರ${n ? ` ${n} ಅವರೇ` : ''}! ನಿಮ್ಮ ಮುಖ್ಯ ಕೆಲಸ ಯಾವುದು (ಉದಾ: ಕಾರ್ಪೆಂಟರ್, ಪೇಂಟರ್, ಪ್ಲಂಬರ್, ಎಲೆಕ್ಟ್ರಿಷಿಯನ್, ವೆಲ್ಡರ್, ಎಸಿ ಟೆಕ್ನಿಷಿಯನ್) ಮತ್ತು ನೀವು ಯಾವ ಪ್ರದೇಶದಲ್ಲಿ ಕೆಲಸ ಮಾಡುತ್ತೀರಿ?`,
    trade: (n) => `ತುಂಬಾ ಒಳ್ಳೆಯದು${n ? ` ${n} ಅವರೇ` : ''}! ನಿಮ್ಮ ಮುಖ್ಯ ಕೆಲಸ ಯಾವುದು? (ಉದಾ: ಕಾರ್ಪೆಂಟರ್, ಪೇಂಟರ್, ಪ್ಲಂಬರ್, ಎಲೆಕ್ಟ್ರಿಷಿಯನ್, ವೆಲ್ಡರ್, ಮೇಸ್ತ್ರಿ)`,
    locality: (n) => `ಧನ್ಯವಾದಗಳು${n ? ` ${n} ಅವರೇ` : ''}! ನೀವು ಯಾವ ಪ್ರದೇಶ ಅಥವಾ ನಗರದಲ್ಲಿ ಕೆಲಸ ಮಾಡುತ್ತೀರಿ? (ಉದಾ: Whitefield, Koramangala, Bangalore)`,
    email: (n) => `ಧನ್ಯವಾದಗಳು${n ? ` ${n} ಅವರೇ` : ''}! ಕಾರ್ಪೆಂಟರ್‌ವಾಲಾ ವೆಬ್‌ಸೈಟ್‌ನಲ್ಲಿ ಸುರಕ್ಷಿತವಾಗಿ ಲಾಗಿನ್ ಆಗಲು ದಯವಿಟ್ಟು ನಿಮ್ಮ ಇಮೇಲ್ ವಿಳಾಸವನ್ನು ತಿಳಿಸಿ.`,
    name: () => 'ನಮಸ್ಕಾರ! ದಯವಿಟ್ಟು ನಿಮ್ಮ ಪೂರ್ಣ ಹೆಸರನ್ನು ತಿಳಿಸಿ.',
    fallback: () => 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಹೆಸರು, ಇಮೇಲ್, ಕೆಲಸ, ಪ್ರದೇಶ ಮತ್ತು 10 ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ಹೇಳಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.',
    invalidPhone: () => 'ದಯವಿಟ್ಟು 6, 7, 8 ಅಥವಾ 9 ರಿಂದ ಪ್ರಾರಂಭವಾಗುವ ಸರಿಯಾದ 10 ಅಂಕಿಯ ಭಾರತೀಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ನೀಡಿ (ಉದಾ: 9876543210).'
  },
  ta: {
    done: (n) => `அருமை${n ? ` ${n}` : ''}! உங்கள் விவரங்கள் பதிவு செய்யப்பட்டுவிட்டன. கீழே உள்ள இணைப்பைத் திறந்து ஆதார் அட்டையைப் பதிவேற்றி 0% கமிஷனில் நேரடி வாடிக்கையாளர் அழைப்புகளைப் பெறுங்கள்.`,
    phone: (n) => `நன்றி${n ? ` ${n}` : ''}! உங்கள் சுயவிவரத்தை இயக்க 10 இலக்க மொபைல் எண்ணைப் பகிரவும்.`,
    tradeAndLocality: (n) => `வணக்கம்${n ? ` ${n}` : ''}! உங்கள் முக்கிய வேலை என்ன (தச்சர், பெயிண்டர், பிளம்பர், எலக்ட்ரீஷியன், வெல்டர், ஏசி டெக்னீஷியன்) மற்றும் எந்தப் பகுதியில் வேலை செய்கிறீர்கள்?`,
    trade: (n) => `நல்லது${n ? ` ${n}` : ''}! உங்கள் முக்கிய வேலை என்ன? (தச்சர், பெயிண்டர், பிளம்பர், எலக்ட்ரீஷியன், வெல்டர், மேஸ்திரி)`,
    locality: (n) => `நன்றி${n ? ` ${n}` : ''}! நீங்கள் எந்தப் பகுதி அல்லது நகரத்தில் வேலை செய்கிறீர்கள்? (எ.கா: Whitefield, Koramangala, Bangalore)`,
    email: (n) => `நன்றி${n ? ` ${n}` : ''}! கார்பென்டர்வாலாவில் பாதுகாப்பாக உள்நுழைய உங்கள் மின்னஞ்சல் முகவரியைப் பகிரவும்.`,
    name: () => 'வணக்கம்! தயவுசெய்து உங்கள் முழுப் பெயரைச் சொல்லுங்கள்.',
    fallback: () => 'உங்கள் பெயர், மின்னஞ்சல், வேலை, பகுதி மற்றும் 10 இலக்க மொபைல் எண்ணைச் சொல்லுங்கள் அல்லது தட்டச்சு செய்யுங்கள்.',
    invalidPhone: () => 'தயவுசெய்து 6, 7, 8 அல்லது 9 இல் தொடங்கும் சரியான 10 இலக்க இந்திய மொபைல் எண்ணை உள்ளிடவும் (எ.கா: 9876543210).'
  },
  te: {
    done: (n) => `అద్భుతం${n ? ` ${n} గారు` : ''}! మీ వివరాలు నమోదయ్యాయి. కింది లింక్ తెరిచి మీ ఆధార్ కార్డ్ ఫోటో అప్‌లోడ్ చేసి 0% కమిషన్‌తో నేరుగా కస్టమర్ కాల్స్ పొందండి.`,
    phone: (n) => `ధన్యవాదాలు${n ? ` ${n} గారు` : ''}! మీ ప్రొఫైల్ యాక్టివేట్ చేయడానికి దయచేసి మీ 10 అంకెల మొబైల్ నంబర్ చెప్పండి.`,
    tradeAndLocality: (n) => `నమస్కారం${n ? ` ${n} గారు` : ''}! మీ ప్రధాన పని ఏమిటి (కార్పెంటర్, పెయింటర్, ప్లంబర్, ఎలక్ట్రీషియన్, వెల్డర్, ఏసీ టెక్నీషియన్) మరియు మీరు ఏ ప్రాంతంలో పని చేస్తారు?`,
    trade: (n) => `చాలా బాగుంది${n ? ` ${n} గారు` : ''}! మీ ప్రధాన పని ఏమిటి? (కార్పెంటర్, పెయింటర్, ప్లంబర్, ఎలక్ట్రీషియన్, వెల్డర్, మేస్త్రీ)`,
    locality: (n) => `ధన్యవాదాలు${n ? ` ${n} గారు` : ''}! మీరు ఏ ప్రాంతం లేదా నగరంలో పని చేస్తారు? (ఉదా: Whitefield, Koramangala, Bangalore)`,
    email: (n) => `ధన్యవాదాలు${n ? ` ${n} గారు` : ''}! కార్పెంటర్‌వాలాలో లాగిన్ అవ్వడానికి దయచేసి మీ ఇమెయిల్ చిరునామాను చెప్పండి.`,
    name: () => 'నమస్కారం! దయచేసి మీ పూర్తి పేరు చెప్పండి.',
    fallback: () => 'దయచేసి మీ పేరు, ఇమెయిల్, పని, ప్రాంతం మరియు 10 అంకెల మొబైల్ నంబర్ చెప్పండి లేదా టైప్ చేయండి.',
    invalidPhone: () => 'దయచేసి 6, 7, 8 లేదా 9 తో మొదలయ్యే సరైన 10 అంకెల భారతీయ మొబైల్ నంబర్ ఇవ్వండి (ఉదా: 9876543210).'
  },
  mr: {
    done: (n) => `उत्तम${n ? ` ${n} जी` : ''}! तुमची माहिती नोंदवली गेली आहे. खालील लिंक उघडून आधार कार्डचा फोटो अपलोड करा आणि 0% कमिशनवर थेट ग्राहकांचे कॉल मिळवा.`,
    phone: (n) => `छान${n ? ` ${n} जी` : ''}! तुमचे प्रोफाइल सुरू करण्यासाठी कृपया तुमचा 10 अंकी मोबाईल नंबर सांगा.`,
    tradeAndLocality: (n) => `नमस्कार${n ? ` ${n} जी` : ''}! तुमचे मुख्य काम कोणते (सुतार, पेंटर, प्लंबर, इलेक्ट्रिशियन, वेल्डर, एसी तंत्रज्ञ) आणि तुम्ही कोणत्या परिसरात काम करता?`,
    trade: (n) => `खूप छान${n ? ` ${n} जी` : ''}! तुमचे मुख्य काम कोणते आहे? (सुतार, पेंटर, प्लंबर, इलेक्ट्रिशियन, वेल्डर, गवंडी)`,
    locality: (n) => `धन्यवाद${n ? ` ${n} जी` : ''}! तुम्ही कोणत्या शहरात किंवा परिसरात काम करता? (उदा. Whitefield, Koramangala, Bangalore)`,
    email: (n) => `धन्यवाद${n ? ` ${n} जी` : ''}! कारपेंटरवालावर सुरक्षित लॉगिनसाठी कृपया तुमचा ईमेल पत्ता सांगा.`,
    name: () => 'नमस्कार! कृपया तुमचे पूर्ण नाव सांगा.',
    fallback: () => 'कृपया तुमचे नाव, ईमेल, काम, परिसर आणि 10 अंकी मोबाईल नंबर बोला किंवा टाइप करा.',
    invalidPhone: () => 'कृपया 6, 7, 8 किंवा 9 ने सुरू होणारा योग्य 10 अंकी भारतीय मोबाईल नंबर द्या (उदा. 9876543210).'
  },
  bn: {
    done: (n) => `দারুণ${n ? ` ${n}` : ''}! আপনার তথ্য নথিভুক্ত হয়েছে। নিচের লিঙ্কে ক্লিক করে আপনার আধার কার্ডের ছবি আপলোড করুন এবং ০% কমিশনে সরাসরি গ্রাহকদের কল পান।`,
    phone: (n) => `ধন্যবাদ${n ? ` ${n}` : ''}! আপনার প্রোফাইল চালু করতে অনুগ্রহ করে আপনার ১০ সংখ্যার মোবাইল নম্বর দিন।`,
    tradeAndLocality: (n) => `নমস্কার${n ? ` ${n}` : ''}! আপনি কোন কাজ করেন (কার্পেন্টার, পেইন্টার, প্লাম্বার, ইলেকট্রিশিয়ান, ওয়েল্ডার, এসি টেকনিশিয়ান) এবং কোন এলাকায় কাজ করেন?`,
    trade: (n) => `খুব ভালো${n ? ` ${n}` : ''}! আপনার মূল কাজ কী? (কার্পেন্টার, পেইন্টার, প্লাম্বার, ইলেকট্রিশিয়ান, ওয়েল্ডার, রাজমিস্ত্রি)`,
    locality: (n) => `ধন্যবাদ${n ? ` ${n}` : ''}! আপনি কোন এলাকা বা শহরে কাজ করেন? (যেমন: Whitefield, Koramangala, Bangalore)`,
    email: (n) => `ধন্যবাদ${n ? ` ${n}` : ''}! কার্পেন্টারওয়ালায় নিরাপদে লগইন করার জন্য অনুগ্রহ করে আপনার ইমেল ঠিকানা জানান।`,
    name: () => 'নমস্কার! অনুগ্রহ করে আপনার পুরো নাম বলুন।',
    fallback: () => 'অনুগ্রহ করে আপনার নাম, ইমেল, কাজ, এলাকা এবং ১০ সংখ্যার মোবাইল নম্বর বলুন বা টাইপ করুন।',
    invalidPhone: () => 'অনুগ্রহ করে ৬, ৭, ৮ বা ৯ দিয়ে শুরু হওয়া সঠিক ১০ সংখ্যার ভারতীয় মোবাইল নম্বর দিন (যেমন: 9876543210)।'
  }
};

/**
 * Builds friendly, conversational response based on missing fields
 */
function buildConversationalReply(extracted, missing, lang) {
  const langCode = normalizeChatLang(lang);
  const copy = LOCALIZED_REPLIES[langCode] || LOCALIZED_REPLIES.en;
  const name = extracted.full_name ? String(extracted.full_name).trim() : '';

  if (missing.length === 0) return copy.done(name);
  if (missing.includes('phone_number') && missing.length === 1) return copy.phone(name);
  if (missing.includes('trade') && missing.includes('locality')) return copy.tradeAndLocality(name);
  if (missing.includes('trade')) return copy.trade(name);
  if (missing.includes('locality')) return copy.locality(name);
  if (missing.includes('email')) return copy.email(name);
  if (missing.includes('full_name')) return copy.name();
  return copy.fallback();
}

export async function POST(request) {
  try {
    const ip = getClientIp(request);

    // 1. IP-based rate limit: Max 45 chat turns per hour per IP
    const ipWindowCheck = checkWindowRateLimit({
      key: `ai-onboard-chat-ip:${ip}`,
      maxAttempts: 45,
      windowMs: 60 * 60 * 1000
    });

    if (!ipWindowCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          code: 'RATE_LIMIT_EXCEEDED',
          error: 'Too many chat requests from this network. Please wait a few minutes and try again.'
        },
        {
          status: 429,
          headers: buildRateLimitHeaders(ipWindowCheck, 45)
        }
      );
    }

    const body = await request.json();
    const { message = '', messages = [], current_data = {}, lang = 'en' } = body;
    const normalizedLang = normalizeChatLang(lang);

    // Detect if user entered an invalid mobile number (e.g. 10 digits starting with 0-5, or 8-9/11+ digits)
    const rawNumericTokens = String(message || '').match(/\b\d{7,14}\b/g) || [];
    let invalidPhoneProvided = false;
    for (const numTok of rawNumericTokens) {
      // Ignore 6-digit pincodes
      if (numTok.length === 6) continue;
      if (!normalizeIndianPhone(numTok)) {
        invalidPhoneProvided = true;
      }
    }

    // 2. Heuristic Entity Extraction
    const heuristicExtracted = extractEntitiesHeuristically(message, current_data);

    // 3. Try Gemini LLM for enhanced natural understanding if available
    const geminiResult = await callGeminiExtractor(
      [...messages, { role: 'user', content: message }],
      heuristicExtracted,
      normalizedLang
    );

    let mergedData = { ...heuristicExtracted };
    let aiReply = null;

    if (geminiResult?.extracted) {
      for (const [key, val] of Object.entries(geminiResult.extracted)) {
        if (val !== null && val !== undefined && val !== '') {
          mergedData[key] = val;
        }
      }
      if (geminiResult.reply) {
        aiReply = geminiResult.reply;
      }
    }

    // Strict Normalizations
    if (mergedData.phone_number) {
      const validPhone = normalizeIndianPhone(mergedData.phone_number);
      if (!validPhone) {
        invalidPhoneProvided = true;
        mergedData.phone_number = '';
      } else {
        mergedData.phone_number = validPhone;
        invalidPhoneProvided = false;
      }
    }
    if (mergedData.trade) {
      mergedData.trade = normalizeTrade(mergedData.trade);
    }
    if (mergedData.pincode) {
      mergedData.pincode = normalizePincode(mergedData.pincode);
    }
    if (!mergedData.city && mergedData.locality) {
      mergedData.city = 'Bangalore';
    }
    if (mergedData.experience_years !== undefined && mergedData.experience_years !== null) {
      const parsedExp = parseInt(String(mergedData.experience_years), 10);
      mergedData.experience_years = !Number.isNaN(parsedExp) ? parsedExp : 1;
    }

    // Check missing mandatory fields: full_name, email, trade, locality, phone_number
    const missing = [];
    if (!mergedData.full_name || String(mergedData.full_name).trim().length < 2) {
      missing.push('full_name');
    }
    if (!mergedData.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(mergedData.email).trim())) {
      missing.push('email');
    }
    if (!mergedData.trade) {
      missing.push('trade');
    }
    if (!mergedData.locality) {
      missing.push('locality');
    }
    if (!mergedData.phone_number || !/^[6-9]\d{9}$/.test(mergedData.phone_number)) {
      missing.push('phone_number');
    }

    const isComplete = missing.length === 0;

    let onboardingResult = null;
    let initErrorMessage = null;
    let initErrorStatus = 500;

    // 4. When all required details are extracted, enforce phone+IP rate limit & trigger onboarding init
    if (isComplete) {
      const phoneRateCheck = checkRateLimit({
        phone: mergedData.phone_number,
        ip,
        maxAttempts: 5,
        ipMaxAttempts: 25
      });

      if (!phoneRateCheck.allowed) {
        return NextResponse.json(
          {
            success: false,
            code: 'RATE_LIMIT_EXCEEDED',
            error: phoneRateCheck.reason,
            extracted_data: mergedData,
            is_complete: false,
            missing_fields: missing
          },
          {
            status: 429,
            headers: buildRateLimitHeaders(phoneRateCheck, 5)
          }
        );
      }

      const origin = resolveOrigin(request);
      try {
        const initData = {
          phone_number: mergedData.phone_number,
          full_name: mergedData.full_name,
          trade: mergedData.trade,
          city: mergedData.city || 'Bangalore',
          locality: mergedData.locality || mergedData.city || 'Bangalore',
          pincode: mergedData.pincode || null,
          experience_years: mergedData.experience_years || 1,
          email: mergedData.email || null
        };

        const initRes = await initOnboardingSession(initData, origin);
        const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=10&data=${encodeURIComponent(initRes.verify_url)}`;

        onboardingResult = {
          session_token: initRes.session_token,
          verify_url: initRes.verify_url,
          qr_code_url: qrCodeUrl,
          expires_at: initRes.expires_at,
          status: initRes.status,
          session: initRes.session
        };
      } catch (initErr) {
        console.error('[AI Onboard Chat] initOnboardingSession error:', initErr);
        initErrorMessage = initErr.message || 'Could not initialize onboarding session.';
        initErrorStatus = initErr.status || 500;
      }
    }

    if (initErrorMessage) {
      return NextResponse.json(
        {
          success: false,
          error: initErrorMessage,
          extracted_data: mergedData,
          is_complete: false,
          missing_fields: missing
        },
        { status: initErrorStatus }
      );
    }

    let finalReply;
    if (isComplete && onboardingResult) {
      finalReply = buildConversationalReply(mergedData, [], normalizedLang);
    } else if (invalidPhoneProvided && missing.includes('phone_number')) {
      finalReply = (LOCALIZED_REPLIES[normalizedLang] || LOCALIZED_REPLIES.en).invalidPhone();
    } else {
      finalReply = aiReply || buildConversationalReply(mergedData, missing, normalizedLang);
    }

    return NextResponse.json(
      {
        success: true,
        reply: finalReply,
        invalid_phone: invalidPhoneProvided && missing.includes('phone_number'),
        extracted_data: mergedData,
        is_complete: isComplete && Boolean(onboardingResult),
        missing_fields: missing,
        onboarding: onboardingResult
      },
      {
        headers: buildRateLimitHeaders(ipWindowCheck, 45)
      }
    );
  } catch (err) {
    console.error('[POST /api/ai-onboard-chat] Error:', err);
    return NextResponse.json(
      {
        success: false,
        error: err.message || 'Failed to process AI onboarding chat message.'
      },
      { status: 500 }
    );
  }
}
