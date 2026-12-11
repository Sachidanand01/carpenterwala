import { NextResponse } from 'next/server';
import { supabase, supabaseAdmin } from '@/lib/supabase';
import { decryptToken } from '@/lib/crypto';
import { isValidAdminToken } from '@/lib/admin-auth';
import { isTestProIdentity } from '@/lib/test-accounts';

function isAuthorizedPro(request, targetProId) {
  if (!targetProId) return false;
  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim() || 
                request.headers.get('x-pro-token') || 
                new URL(request.url).searchParams.get('token');

  if (!token) return false;

  // Support Admin token
  if (isValidAdminToken(token)) {
    return true;
  }

  const decrypted = decryptToken(token);
  if (!decrypted) return false;

  // Enforce session expiration
  if (decrypted.expiresAt && decrypted.expiresAt < Date.now()) {
    return false;
  }

  // Support direct pro sessions and OAuth access tokens
  if (
    (decrypted.type === 'pro_session' || decrypted.type === 'oauth_access_token') &&
    (String(decrypted.proId) === String(targetProId) || (decrypted.role === 'pro' && decrypted.scopes?.includes('pro')))
  ) {
    return true;
  }
  if (decrypted.role === 'admin' || decrypted.type === 'admin_session') {
    return true;
  }
  return false;
}

// GET /api/pro/leads?pro_id=1
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const proId = searchParams.get('pro_id');

  if (!proId) return NextResponse.json({ error: 'pro_id required' }, { status: 400 });

  if (!isAuthorizedPro(request, proId)) {
    return NextResponse.json({ error: 'Unauthorized: Valid professional session required to view leads' }, { status: 401 });
  }

  try {
    const client = supabaseAdmin || supabase;

    // Enforce strict sandbox isolation: test pro ONLY sees test leads; live pros NEVER see test leads
    const { data: proProfile } = await client
      .from('profiles')
      .select('id, pro_code, email, phone, is_test')
      .eq('id', proId)
      .maybeSingle();

    const isTestPro = Boolean(
      proProfile?.is_test ||
      isTestProIdentity({
        email: proProfile?.email,
        phone: proProfile?.phone,
        proCode: proProfile?.pro_code
      })
    );

    let query = client
      .from('leads')
      .select('*')
      .eq('pro_id', proId);

    if (isTestPro) {
      query = query.eq('is_test', true);
    } else {
      query = query.or('is_test.is.null,is_test.eq.false');
    }

    const { data: leads, error } = await query.order('created_at', { ascending: false });

    if (error) throw error;
    return NextResponse.json({ leads: leads || [], isSandbox: isTestPro });
  } catch (err) {
    console.error('Failed to fetch leads:', err);
    return NextResponse.json({ error: 'Failed to fetch leads' }, { status: 500 });
  }
}
