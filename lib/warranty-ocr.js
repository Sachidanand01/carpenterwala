/**
 * Shared OCR Parser for appliance invoices, receipts, and warranty cards.
 * Uses Gemini Flash Vision API with offline heuristic fallback.
 */

export const CANONICAL_CATEGORIES = [
  'Air Conditioner',
  'Refrigerator',
  'Washing Machine',
  'Television',
  'Water Purifier',
  'Microwave',
  'Geyser',
  'Carpentry & Furniture',
  'Electrical',
  'Other'
];

export function normalizeCategory(raw) {
  if (!raw) return 'Other';
  const clean = String(raw).toLowerCase();
  if (clean.includes('ac') || clean.includes('air cond') || clean.includes('conditioner')) return 'Air Conditioner';
  if (clean.includes('fridge') || clean.includes('refrigerat')) return 'Refrigerator';
  if (clean.includes('wash') || clean.includes('laundry')) return 'Washing Machine';
  if (clean.includes('tv') || clean.includes('televis') || clean.includes('led') || clean.includes('oled')) return 'Television';
  if (clean.includes('ro') || clean.includes('purifi') || clean.includes('water')) return 'Water Purifier';
  if (clean.includes('micro') || clean.includes('oven')) return 'Microwave';
  if (clean.includes('geyser') || clean.includes('heater') || clean.includes('water heater')) return 'Geyser';
  if (clean.includes('chair') || clean.includes('table') || clean.includes('sofa') || clean.includes('wardrobe') || clean.includes('bed') || clean.includes('furniture') || clean.includes('carpent')) return 'Carpentry & Furniture';
  if (clean.includes('fan') || clean.includes('mcb') || clean.includes('wire') || clean.includes('switch') || clean.includes('electric') || clean.includes('iron')) return 'Electrical';
  return 'Other';
}

export function heuristicFallback(text = '') {
  let category = 'Other';
  let applianceName = 'Home Appliance';
  let purchaseDate = new Date().toISOString().split('T')[0];
  let warrantyDurationMonths = 12;

  const dateMatch = text.match(/\b(202[0-9])[-/.](0[1-9]|1[0-2])[-/.](0[1-9]|[12][0-9]|3[01])\b/) ||
                    text.match(/\b(0[1-9]|[12][0-9]|3[01])[-/.](0[1-9]|1[0-2])[-/.](202[0-9])\b/);
  if (dateMatch) {
    if (dateMatch[1].length === 4) {
      purchaseDate = `${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}`;
    } else {
      purchaseDate = `${dateMatch[3]}-${dateMatch[2]}-${dateMatch[1]}`;
    }
  }

  const durationMatch = text.match(/([1-5])\s*(?:year|yr)s?\s*warranty/i) || text.match(/warranty\s*:\s*([1-5])\s*year/i);
  if (durationMatch) {
    warrantyDurationMonths = parseInt(durationMatch[1], 10) * 12;
  }

  return {
    appliance_name: applianceName,
    applianceName,
    category,
    purchase_date: purchaseDate,
    purchaseDate,
    warranty_start_date: purchaseDate,
    warrantyStartDate: purchaseDate,
    warranty_duration_months: warrantyDurationMonths,
    warrantyDurationMonths,
    brand: '',
    model_number: '',
    modelNumber: '',
    serial_number: '',
    retailer_name: '',
    sellerName: '',
    invoice_number: '',
    invoiceNumber: '',
    notes: text ? 'Extracted via heuristic analysis' : 'Pre-filled with defaults. Review recommended.',
    confidence: 'partial'
  };
}

/**
 * Extracts appliance and warranty details from an image (base64).
 */
export async function parseWarrantyDocument({ imageBase64, mimeType = 'image/jpeg' }) {
  if (!imageBase64 || typeof imageBase64 !== 'string') {
    throw new Error('Image data (base64 string) is required for OCR extraction.');
  }

  // Reject excessively large payloads (> 8MB base64) to prevent node memory exhaustion
  if (imageBase64.length > 8 * 1024 * 1024) {
    throw new Error('Image payload exceeds maximum limit of 6MB.');
  }

  const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
  const cleanMimeType = imageBase64.includes(';') ? imageBase64.split(';')[0].replace('data:', '') : mimeType;

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.GOOGLE_AI_API_KEY;

  if (!apiKey) {
    const fallback = heuristicFallback();
    return {
      success: true,
      source: 'heuristic_fallback',
      warning: 'GEMINI_API_KEY not configured. Extracted with default fallbacks.',
      data: fallback,
      extracted: fallback
    };
  }

  const prompt = `You are an expert document OCR and invoice parser for Indian consumer electronics, appliances, and home furniture.
Analyze this receipt, invoice, or warranty card scan and extract the product and warranty details.
Return strictly valid JSON matching this schema:
{
  "applianceName": "Brand and specific model name (e.g. 'Daikin 1.5 Ton 5-Star Inverter Split AC', 'LG 260L Double Door Refrigerator', 'Godrej Nav-Tal Lock')",
  "category": "Must be exactly one of: 'Air Conditioner', 'Refrigerator', 'Washing Machine', 'Television', 'Water Purifier', 'Microwave', 'Geyser', 'Carpentry & Furniture', 'Electrical', 'Other'",
  "purchaseDate": "Purchase or invoice date in YYYY-MM-DD format (e.g. '2024-05-15'). If not found, use ''",
  "warrantyDurationMonths": 12,
  "brand": "Manufacturer brand (e.g. 'Daikin', 'Samsung', 'LG', 'Voltas', 'Havells', 'Godrej', 'Kent')",
  "modelNumber": "Model or serial number if visible, otherwise ''",
  "serialNumber": "Serial number if visible, otherwise ''",
  "sellerName": "Store, dealer, or e-commerce retailer name (e.g. 'Croma', 'Reliance Digital', 'Amazon India', 'Flipkart')",
  "invoiceNumber": "Invoice or bill number if visible, otherwise ''",
  "notes": "Short summary of warranty terms or serial numbers found"
}`;

  try {
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

    const geminiRes = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inline_data: {
                  mime_type: cleanMimeType,
                  data: cleanBase64
                }
              }
            ]
          }
        ],
        generationConfig: {
          response_mime_type: 'application/json',
          temperature: 0.1
        }
      })
    });

    if (!geminiRes.ok) {
      console.warn('Gemini OCR API non-200 response:', await geminiRes.text());
      const fallback = heuristicFallback();
      return {
        success: true,
        source: 'heuristic_fallback',
        warning: 'AI Vision temporarily unavailable. Please verify pre-filled fields.',
        data: fallback,
        extracted: fallback
      };
    }

    const geminiData = await geminiRes.json();
    const rawContent = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;

    let parsed = {};
    try {
      parsed = JSON.parse(rawContent);
    } catch {
      parsed = heuristicFallback(rawContent);
    }

    const finalCategory = CANONICAL_CATEGORIES.includes(parsed.category)
      ? parsed.category
      : normalizeCategory(parsed.category || parsed.applianceName);

    const purchaseDate = parsed.purchaseDate || new Date().toISOString().split('T')[0];
    const duration = parseInt(parsed.warrantyDurationMonths, 10) || 12;

    const extraNotes = [
      parsed.notes,
      parsed.serialNumber ? `Serial No: ${parsed.serialNumber}` : null,
      parsed.modelNumber && !parsed.applianceName?.toLowerCase().includes(parsed.modelNumber.toLowerCase()) ? `Model: ${parsed.modelNumber}` : null,
      parsed.sellerName ? `Store: ${parsed.sellerName}` : null,
      parsed.invoiceNumber ? `Invoice: ${parsed.invoiceNumber}` : null
    ].filter(Boolean).join(' | ');

    const payload = {
      appliance_name: parsed.applianceName || 'Home Appliance',
      applianceName: parsed.applianceName || 'Home Appliance',
      category: finalCategory,
      purchase_date: purchaseDate,
      purchaseDate,
      warranty_start_date: purchaseDate,
      warrantyStartDate: purchaseDate,
      warranty_duration_months: duration,
      warrantyDurationMonths: duration,
      brand: parsed.brand || '',
      model_number: parsed.modelNumber || '',
      modelNumber: parsed.modelNumber || '',
      serial_number: parsed.serialNumber || '',
      serialNumber: parsed.serialNumber || '',
      retailer_name: parsed.sellerName || '',
      sellerName: parsed.sellerName || '',
      invoice_number: parsed.invoiceNumber || '',
      invoiceNumber: parsed.invoiceNumber || '',
      notes: extraNotes,
      confidence: parsed.applianceName && parsed.purchaseDate ? 'high' : 'partial'
    };

    return {
      success: true,
      source: 'gemini_vision',
      data: payload,
      extracted: payload
    };
  } catch (err) {
    console.error('Gemini vision error:', err);
    const fallback = heuristicFallback();
    return {
      success: true,
      source: 'heuristic_fallback',
      warning: err.message,
      data: fallback,
      extracted: fallback
    };
  }
}
