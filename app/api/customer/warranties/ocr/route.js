import { NextResponse } from 'next/server.js';
import { parseWarrantyDocument } from '../../../../../lib/warranty-ocr.js';

export async function POST(request) {
  try {
    const body = await request.json();
    const imageBase64 = body.imageBase64 || body.image;
    const mimeType = body.mimeType || body.fileType || 'image/jpeg';

    if (!imageBase64) {
      return NextResponse.json(
        { error: 'Image data (base64 string) is required for OCR extraction.' },
        { status: 400 }
      );
    }

    const result = await parseWarrantyDocument({ imageBase64, mimeType });
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error in OCR extraction endpoint:', error);
    return NextResponse.json(
      { error: 'Failed to process document OCR: ' + error.message },
      { status: 500 }
    );
  }
}
