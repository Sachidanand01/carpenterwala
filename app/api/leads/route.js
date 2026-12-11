import { NextResponse } from 'next/server';
import { supabase, supabaseAdmin } from '@/lib/supabase';
import { Resend } from 'resend';
import { verifyTurnstileToken } from '@/lib/verify-turnstile';
import { decryptToken } from '@/lib/crypto';
import {
  TEST_CUSTOMER,
  isTestCustomerIdentity,
  isTestProIdentity,
  getTestProProfile
} from '@/lib/test-accounts';

const resend = new Resend(process.env.RESEND_API_KEY || 're_placeholder_key_for_build');

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getCustomerSessionFromRequest(request) {
  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim() ||
                request.headers.get('x-customer-auth') || '';
  if (!token) return null;
  const decrypted = decryptToken(token);
  if (!decrypted) return null;
  if (decrypted.expiresAt && decrypted.expiresAt < Date.now()) return null;
  return decrypted;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { proId, name, phone, email, task, turnstileToken } = body;

    const session = getCustomerSessionFromRequest(request);
    const hasAuthenticatedSession = Boolean(
      session && (session.type === 'customer_session' || session.type === 'oauth_access_token')
    );

    if (!hasAuthenticatedSession) {
      const clientIp = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
      const turnstile = await verifyTurnstileToken(turnstileToken, clientIp);
      if (!turnstile.success) {
        return NextResponse.json(
          { success: false, error: 'Bot security verification failed. Please try again.' },
          { status: 403 }
        );
      }
    }
    const isTestCustomer = Boolean(
      session?.isTest ||
      isTestCustomerIdentity({
        email: session?.email || email,
        phone: session?.phone || phone
      })
    );

    const client = supabaseAdmin || supabase;

    // SANDBOX ISOLATION: Test customer can NEVER book or alert a live technician.
    // All bookings from test.customer@carpenterwala.com / 9800000001 are routed strictly to TEST001.
    if (isTestCustomer) {
      const testPro = await getTestProProfile(client);
      if (!testPro) {
        return NextResponse.json(
          { success: false, error: 'Demo sandbox professional (TEST001) is not configured.' },
          { status: 500 }
        );
      }

      const rawTask = String(task || '').trim();
      const sandboxTask = rawTask.startsWith('[TEST')
        ? rawTask
        : `[TEST SANDBOX BOOKING] ${rawTask}`;

      const { data: inserted, error: insertError } = await client
        .from('leads')
        .insert([{
          pro_id: testPro.id,
          name: (name || TEST_CUSTOMER.name).trim(),
          phone: TEST_CUSTOMER.phone,
          email: TEST_CUSTOMER.email,
          task: sandboxTask,
          status: 'pending',
          is_test: true
        }])
        .select('id')
        .single();

      if (insertError) {
        console.error('Supabase Sandbox Lead Error:', insertError);
        throw insertError;
      }

      return NextResponse.json(
        {
          success: true,
          isSandbox: true,
          leadId: inserted?.id || null,
          assignedPro: {
            id: testPro.id,
            name: testPro.name,
            pro_code: testPro.pro_code
          },
          message: `Sandbox Mode: Booking routed exclusively to Demo Professional ${testPro.name} (${testPro.pro_code}). No live technicians were contacted.`
        },
        { status: 200 }
      );
    }

    // LIVE CUSTOMER GUARD: Prevent live customers from accidentally booking the dummy test pro (TEST001)
    if (proId) {
      const { data: targetPro } = await client
        .from('profiles')
        .select('id, name, pro_code, email, phone, is_test')
        .eq('id', proId)
        .maybeSingle();

      if (
        targetPro &&
        (targetPro.is_test || isTestProIdentity({ email: targetPro.email, phone: targetPro.phone, proCode: targetPro.pro_code }))
      ) {
        return NextResponse.json(
          { success: false, error: 'This demo test profile cannot accept live customer bookings.' },
          { status: 400 }
        );
      }
    }

    // 1. Save live lead to Supabase database
    const { error } = await supabase.from('leads').insert([{
      pro_id: proId,
      name,
      phone,
      email: email ? String(email).trim().toLowerCase() : null,
      task,
      is_test: false
    }]);

    if (error) {
      console.error("Supabase Error:", error);
      throw error;
    }

    // 2. Fetch the Pro's details to include their name in the email
    const { data: pro } = await supabase.from('profiles').select('name').eq('id', proId).single();
    const proName = pro?.name || 'Unknown Professional';

    const safeName = escapeHtml(name);
    const safePhone = escapeHtml(phone);
    const safeTask = escapeHtml(task);
    const safeProName = escapeHtml(proName);

    // 3. Trigger an email via Resend
    await resend.emails.send({
      from: 'Carpenterwala Leads <onboarding@resend.dev>',
      to: 'contact@carpenterwala.com',
      subject: `New Lead for ${safeProName}`,
      html: `
        <h2>New Lead Received!</h2>
        <p>A homeowner has requested a quote for <strong>${safeProName}</strong>.</p>
        <ul>
          <li><strong>Customer Name:</strong> ${safeName}</li>
          <li><strong>Phone Number:</strong> ${safePhone}</li>
          <li><strong>Task Description:</strong> ${safeTask}</li>
        </ul>
        <p>Log in to your Admin Dashboard to view more details.</p>
      `
    });

    console.log(`[LEAD CAPTURED & EMAILED] To Pro ${proId} - From ${name} (${phone})`);

    return NextResponse.json({ success: true, message: 'Lead routed and emailed successfully' }, { status: 200 });
  } catch (error) {
    console.error("Lead Routing Error:", error);
    return NextResponse.json({ success: false, error: 'Failed to route lead' }, { status: 500 });
  }
}
