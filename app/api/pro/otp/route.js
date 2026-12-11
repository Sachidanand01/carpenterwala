import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { supabase, supabaseAdmin } from '@/lib/supabase';
import { Resend } from 'resend';
import { encryptToken, decryptToken } from '@/lib/crypto';
import { generateProCode, toUrlSlug } from '@/lib/pro-slug';
import { verifyTurnstileToken } from '@/lib/verify-turnstile';
import { checkWindowRateLimit, getClientIp } from '@/lib/rate-limiter';
import { escapeHtml } from '@/lib/sanitize';
import { FIXED_TEST_OTP, isTestProIdentity } from '@/lib/test-accounts';

const resend = new Resend(process.env.RESEND_API_KEY || 're_placeholder_key_for_build');

export async function POST(request) {
  try {
    const body = await request.json();
    const { action, email, otp, otpToken, turnstileToken } = body;

    const cleanEmail = email?.trim().toLowerCase();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const isTestPro = isTestProIdentity({ email: cleanEmail });

    // 1. LOOKUP PROFESSIONAL PROFILE BY EMAIL (use admin client so test/unverified profiles resolve reliably)
    const dbClient = supabaseAdmin || supabase;
    const { data: profile, error: dbError } = await dbClient
      .from('profiles')
      .select('id, pro_code, name, email, phone, slug, trade, location, verified, is_test')
      .eq('email', cleanEmail)
      .maybeSingle();

    if (dbError) {
      console.error('DB Lookup error:', dbError);
      return NextResponse.json({ error: 'Database lookup failed.' }, { status: 500 });
    }

    // --- ACTION: SEND REGISTER OTP ---
    if (action === 'register_send') {
      const clientIp = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
      const turnstile = await verifyTurnstileToken(turnstileToken, clientIp);
      if (!turnstile.success) {
        return NextResponse.json({ error: 'Bot security verification failed. Please try again.' }, { status: 403 });
      }

      const { name, phone, trade, location } = body;
      
      if (!name || name.trim().length < 2) {
        return NextResponse.json({ error: 'Please enter a valid name (min 2 characters).' }, { status: 400 });
      }
      
      const cleanPhone = phone ? phone.trim().replace(/\D/g, '').slice(-10) : '';
      if (!cleanPhone || !/^[6-9]\d{9}$/.test(cleanPhone)) {
        return NextResponse.json({ error: 'Please enter a valid 10-digit mobile number starting with 6-9.' }, { status: 400 });
      }
      if (!trade || typeof trade !== 'string' || trade.trim() === '') {
        return NextResponse.json({ error: 'Please select or specify a valid trade.' }, { status: 400 });
      }
      if (trade.trim().length > 30) {
        return NextResponse.json({ error: 'Trade name cannot exceed 30 characters.' }, { status: 400 });
      }
      if (!location || location.trim().length < 3) {
        return NextResponse.json({ error: 'Please enter a valid location.' }, { status: 400 });
      }

      // 1. Check if email is already registered
      if (profile) {
        return NextResponse.json({
          error: 'This email address is already registered. Please sign in instead.',
          code: 'EMAIL_EXISTS',
          email: cleanEmail
        }, { status: 400 });
      }

      // 2. Check if mobile number is already registered across any profile
      const { data: phoneProfile } = await supabase
        .from('profiles')
        .select('id, name')
        .eq('phone', cleanPhone)
        .maybeSingle();

      if (phoneProfile) {
        return NextResponse.json({
          error: 'This mobile number is already registered with another account. Please sign in with your registered email or use a different phone number.',
          code: 'PHONE_EXISTS'
        }, { status: 400 });
      }

      const generatedCode = crypto.randomInt(100000, 1000000).toString();
      const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes validity

      // Generate a secure, stateless verification token
      const tokenPayload = {
        type: 'pro_register',
        email: cleanEmail,
        code: generatedCode,
        expiresAt,
        name: name.trim(),
        phone: cleanPhone,
        trade: trade,
        location: location.trim()
      };
      const otpTokenStr = encryptToken(tokenPayload);

      let sentRealEmail = false;
      let emailError = null;

      // Try sending with Resend if API Key is configured
      if (process.env.RESEND_API_KEY) {
        try {
          console.log(`[Resend Pro Register] Attempting to send pro registration OTP email using verified custom domain from: onboarding@carpenterwala.com`);
          let emailResponse = await resend.emails.send({
            from: 'Carpenterwala Pro <onboarding@carpenterwala.com>',
            to: cleanEmail,
            subject: 'Your Carpenterwala Pro Verification Code',
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 12px; background-color: #ffffff; color: #333333;">
                <div style="text-align: center; margin-bottom: 20px;">
                  <span style="font-size: 40px;">🔧</span>
                  <h1 style="color: #2563eb; margin: 10px 0 0 0; font-size: 24px;">Welcome to Carpenterwala Pro!</h1>
                </div>
                <p>Hello <strong>${escapeHtml(name.trim())}</strong>,</p>
                <p>Thank you for signing up as a Service Professional. To complete your registration and start your onboarding, please use the verification code below:</p>
                <div style="text-align: center; margin: 30px 0; padding: 15px; background-color: #f3f4f6; border-radius: 8px;">
                  <span style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #1e3a8a;">${generatedCode}</span>
                </div>
                <p style="font-size: 0.9rem; color: #666666;">This code is valid for 10 minutes. If you did not request this code, you can safely ignore this email.</p>
                
                <div style="margin-top: 25px; padding: 12px; background-color: #fffbeb; border: 1px solid #fef3c7; border-radius: 6px; color: #b45309; font-size: 0.85rem;">
                  <strong>⚠️ Important Notice:</strong> This is an automated notification. Please do not reply directly to this email address as replies are sent to an unmonitored mailbox and will not be received.
                </div>

                <hr style="border: 0; border-top: 1px solid #eeeeee; margin: 20px 0;" />
                <p style="font-size: 0.8rem; color: #999999; text-align: center;">Carpenterwala.com · Bangalore, India</p>
              </div>
            `
          });

          // Check if custom domain email failed
          if (emailResponse.error) {
            console.warn(`[Resend Pro Register] Custom domain sending failed: ${emailResponse.error.message}. Falling back to default sandbox domain onboarding@resend.dev...`);
            
            emailResponse = await resend.emails.send({
              from: 'Carpenterwala Pro <onboarding@resend.dev>',
              to: cleanEmail,
              subject: 'Your Carpenterwala Pro Verification Code',
              html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 12px; background-color: #ffffff; color: #333333;">
                  <div style="text-align: center; margin-bottom: 20px;">
                    <span style="font-size: 40px;">🔧</span>
                    <h1 style="color: #2563eb; margin: 10px 0 0 0; font-size: 24px;">Welcome to Carpenterwala Pro!</h1>
                  </div>
                  <p>Hello <strong>${escapeHtml(name.trim())}</strong>,</p>
                  <p>Thank you for signing up as a Service Professional. To complete your registration and start your onboarding, please use the verification code below:</p>
                  <div style="text-align: center; margin: 30px 0; padding: 15px; background-color: #f3f4f6; border-radius: 8px;">
                    <span style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #1e3a8a;">${generatedCode}</span>
                  </div>
                  <p style="font-size: 0.9rem; color: #666666;">This code is valid for 10 minutes. If you did not request this code, you can safely ignore this email.</p>
                  
                  <div style="margin-top: 25px; padding: 12px; background-color: #fffbeb; border: 1px solid #fef3c7; border-radius: 6px; color: #b45309; font-size: 0.85rem;">
                    <strong>⚠️ Important Notice:</strong> This is an automated notification. Please do not reply directly to this email address as replies are sent to an unmonitored mailbox and will not be received.
                  </div>

                  <hr style="border: 0; border-top: 1px solid #eeeeee; margin: 20px 0;" />
                  <p style="font-size: 0.8rem; color: #999999; text-align: center;">Carpenterwala.com · Bangalore, India</p>
                </div>
              `
            });
          }

          if (emailResponse.error) {
            throw new Error(emailResponse.error.message || 'Resend API returned an error');
          }

          sentRealEmail = true;
        } catch (e) {
          emailError = e.message || 'Resend delivery failed';
        }
      }

      if (process.env.NODE_ENV === 'production' && !sentRealEmail) {
        return NextResponse.json({
          error: 'Unable to deliver verification email. Please check your email address or try again shortly.'
        }, { status: 502 });
      }

      return NextResponse.json({
        success: true,
        simulated: !sentRealEmail,
        otp: (process.env.NODE_ENV !== 'production' && !sentRealEmail) ? generatedCode : null,
        otpToken: otpTokenStr,
        message: sentRealEmail 
          ? 'OTP sent to your registered email address.' 
          : 'OTP generated (Simulated Gateway due to sandbox mode).'
      });
    }

    // --- ACTION: VERIFY REGISTER OTP ---
    if (action === 'register_verify') {
      const clientIp = getClientIp(request);
      const verifyCheck = checkWindowRateLimit({
        key: `pro-reg-verify:${clientIp}:${cleanEmail}`,
        maxAttempts: 5,
        windowMs: 15 * 60 * 1000
      });
      if (!verifyCheck.allowed) {
        return NextResponse.json(
          { error: 'Too many verification attempts. Please wait 15 minutes before trying again.' },
          { status: 429 }
        );
      }

      if (!otp || otp.length !== 6) {
        return NextResponse.json({ error: 'Please enter a 6-digit OTP.' }, { status: 400 });
      }

      if (!otpToken) {
        return NextResponse.json({ error: 'Verification session has expired. Please request a new OTP.' }, { status: 400 });
      }

      const decrypted = decryptToken(otpToken);

      if (!decrypted || decrypted.type !== 'pro_register' || decrypted.email !== cleanEmail) {
        return NextResponse.json({ error: 'Invalid verification session. Please try registering again.' }, { status: 400 });
      }

      if (Date.now() > decrypted.expiresAt) {
        return NextResponse.json({ error: 'OTP has expired. Please register again.' }, { status: 400 });
      }

      if (decrypted.code !== otp.trim()) {
        return NextResponse.json({ error: 'Invalid OTP. Please try again.' }, { status: 400 });
      }

      // Atomically check email and phone uniqueness again before inserting
      const { data: existingEmail } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', cleanEmail)
        .maybeSingle();

      if (existingEmail) {
        return NextResponse.json({
          error: 'This email address is already registered. Please sign in instead.',
          code: 'EMAIL_EXISTS'
        }, { status: 400 });
      }

      const cleanDecryptedPhone = decrypted.phone ? decrypted.phone.trim().replace(/\D/g, '').slice(-10) : '';
      if (cleanDecryptedPhone) {
        const { data: existingPhone } = await supabase
          .from('profiles')
          .select('id')
          .eq('phone', cleanDecryptedPhone)
          .maybeSingle();

        if (existingPhone) {
          return NextResponse.json({
            error: 'This mobile number is already registered with another account.',
            code: 'PHONE_EXISTS'
          }, { status: 400 });
        }
      }

      // Generate unique Pro Code & slug
      let proCode = generateProCode();
      for (let attempt = 0; attempt < 5; attempt++) {
        const { data: existingCode } = await supabase.from('profiles').select('id').eq('pro_code', proCode).maybeSingle();
        if (!existingCode) break;
        proCode = generateProCode();
      }

      const slug = toUrlSlug(decrypted.name);

      // Insert profile (with fallback if pro_code column not yet migrated)
      const profilePayload = {
        pro_code: proCode,
        slug,
        name: decrypted.name,
        email: cleanEmail,
        phone: cleanDecryptedPhone || decrypted.phone,
        trade: decrypted.trade,
        location: decrypted.location,
        verified: false,
        onboarding_completed: false,
        onboarding_step: 1
      };

      const client = supabaseAdmin || supabase;
      let { data: newProfile, error: insertError } = await client
        .from('profiles')
        .insert(profilePayload)
        .select()
        .single();

      if (insertError && (insertError.message?.includes('pro_code') || insertError.code === '42703')) {
        delete profilePayload.pro_code;
        const retry = await client
          .from('profiles')
          .insert(profilePayload)
          .select()
          .single();
        newProfile = retry.data;
        insertError = retry.error;
      }

      if (insertError) {
        console.error('Failed to create profile:', insertError);
        return NextResponse.json({ error: 'Failed to create professional profile. Please try again.' }, { status: 500 });
      }

      const sessionToken = encryptToken({
        type: 'pro_session',
        proId: newProfile.id,
        email: newProfile.email,
        expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000 // 30 days
      });

      return NextResponse.json({
        success: true,
        profiles: [newProfile],
        proToken: sessionToken
      });
    }

    // --- CHECK FOR LOGIN DISPATCH ---
    if (!profile) {
      return NextResponse.json({
        error: 'No professional profile found matching this email. Please click the Sign Up tab to register.'
      }, { status: 404 });
    }

    // --- ACTION: SEND EMAIL OTP ---
    if (action === 'send') {
      const clientIp = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
      const turnstile = await verifyTurnstileToken(turnstileToken, clientIp);
      if (!turnstile.success) {
        return NextResponse.json({ error: 'Bot security verification failed. Please try again.' }, { status: 403 });
      }

      const generatedCode = isTestPro ? FIXED_TEST_OTP : crypto.randomInt(100000, 1000000).toString();
      const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes validity

      // Generate a secure, stateless verification token for login
      const tokenPayload = {
        type: 'pro_login',
        email: cleanEmail,
        code: generatedCode,
        expiresAt,
        profileId: profile.id,
        isTest: Boolean(isTestPro || profile.is_test)
      };
      const otpTokenStr = encryptToken(tokenPayload);

      // Sandbox test pro uses fixed OTP 999999 without dispatching a real email
      if (isTestPro) {
        return NextResponse.json({
          success: true,
          simulated: false,
          isTestAccount: true,
          otp: null,
          otpToken: otpTokenStr,
          message: 'Sandbox test pro account detected. Enter OTP 999999 to sign in.'
        });
      }

      let sentRealEmail = false;
      let emailError = null;

      // Try sending with Resend if API Key is configured
      if (process.env.RESEND_API_KEY) {
        try {
          console.log(`[Resend Pro] Attempting to send pro OTP email using verified custom domain from: onboarding@carpenterwala.com`);
          let emailResponse = await resend.emails.send({
            from: 'Carpenterwala Pro <onboarding@carpenterwala.com>',
            to: cleanEmail,
            subject: 'Your Carpenterwala Pro Verification Code',
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 12px; background-color: #ffffff; color: #333333;">
                <div style="text-align: center; margin-bottom: 20px;">
                  <span style="font-size: 40px;">🔧</span>
                  <h1 style="color: #2563eb; margin: 10px 0 0 0; font-size: 24px;">Carpenterwala Pro Portal</h1>
                </div>
                <p>Hello <strong>${profile.name}</strong>,</p>
                <p>You requested a One-Time Password (OTP) to log in to your Pro Portal. Please use the verification code below:</p>
                <div style="text-align: center; margin: 30px 0; padding: 15px; background-color: #f3f4f6; border-radius: 8px;">
                  <span style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #1e3a8a;">${generatedCode}</span>
                </div>
                <p style="font-size: 0.9rem; color: #666666;">This code is valid for 10 minutes. If you did not request this login, you can safely ignore this email.</p>
                
                <div style="margin-top: 25px; padding: 12px; background-color: #fffbeb; border: 1px solid #fef3c7; border-radius: 6px; color: #b45309; font-size: 0.85rem;">
                  <strong>⚠️ Important Notice:</strong> This is an automated notification. Please do not reply directly to this email address as replies are sent to an unmonitored mailbox and will not be received.
                </div>

                <hr style="border: 0; border-top: 1px solid #eeeeee; margin: 20px 0;" />
                <p style="font-size: 0.8rem; color: #999999; text-align: center;">Carpenterwala.com · Bangalore, India</p>
              </div>
            `
          });

          // Check if custom domain email failed
          if (emailResponse.error) {
            console.warn(`[Resend Pro] Custom domain sending failed: ${emailResponse.error.message}. Falling back to default sandbox domain onboarding@resend.dev...`);
            
            emailResponse = await resend.emails.send({
              from: 'Carpenterwala Pro <onboarding@resend.dev>',
              to: cleanEmail,
              subject: 'Your Carpenterwala Pro Verification Code',
              html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 12px; background-color: #ffffff; color: #333333;">
                  <div style="text-align: center; margin-bottom: 20px;">
                    <span style="font-size: 40px;">🔧</span>
                    <h1 style="color: #2563eb; margin: 10px 0 0 0; font-size: 24px;">Carpenterwala Pro Portal</h1>
                  </div>
                  <p>Hello <strong>${escapeHtml(profile.name)}</strong>,</p>
                  <p>You requested a One-Time Password (OTP) to log in to your Pro Portal. Please use the verification code below:</p>
                  <div style="text-align: center; margin: 30px 0; padding: 15px; background-color: #f3f4f6; border-radius: 8px;">
                    <span style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #1e3a8a;">${generatedCode}</span>
                  </div>
                  <p style="font-size: 0.9rem; color: #666666;">This code is valid for 10 minutes. If you did not request this login, you can safely ignore this email.</p>
                  
                  <div style="margin-top: 25px; padding: 12px; background-color: #fffbeb; border: 1px solid #fef3c7; border-radius: 6px; color: #b45309; font-size: 0.85rem;">
                    <strong>⚠️ Important Notice:</strong> This is an automated notification. Please do not reply directly to this email address as replies are sent to an unmonitored mailbox and will not be received.
                  </div>

                  <hr style="border: 0; border-top: 1px solid #eeeeee; margin: 20px 0;" />
                  <p style="font-size: 0.8rem; color: #999999; text-align: center;">Carpenterwala.com · Bangalore, India</p>
                </div>
              `
            });
          }

          if (emailResponse.error) {
            throw new Error(emailResponse.error.message || 'Resend API returned an error');
          }

          sentRealEmail = true;
        } catch (e) {
          emailError = e.message || 'Resend delivery failed';
        }
      }

      if (process.env.NODE_ENV === 'production' && !sentRealEmail) {
        return NextResponse.json({
          error: 'Unable to deliver verification email. Please check your email address or try again shortly.'
        }, { status: 502 });
      }

      return NextResponse.json({
        success: true,
        simulated: !sentRealEmail,
        otp: (process.env.NODE_ENV !== 'production' && !sentRealEmail) ? generatedCode : null,
        otpToken: otpTokenStr,
        message: sentRealEmail 
          ? 'OTP sent to your registered email address.' 
          : 'OTP generated (Simulated Gateway due to sandbox mode).'
      });
    }

    // --- ACTION: VERIFY EMAIL OTP ---
    if (action === 'verify') {
      if (!isTestPro) {
        const clientIp = getClientIp(request);
        const verifyCheck = checkWindowRateLimit({
          key: `pro-login-verify:${clientIp}:${cleanEmail}`,
          maxAttempts: 5,
          windowMs: 15 * 60 * 1000
        });
        if (!verifyCheck.allowed) {
          return NextResponse.json(
            { error: 'Too many verification attempts. Please wait 15 minutes before trying again.' },
            { status: 429 }
          );
        }
      }

      const cleanOtp = String(otp || '').trim();
      if (cleanOtp.length !== 6) {
        return NextResponse.json({ error: 'Please enter a 6-digit OTP.' }, { status: 400 });
      }

      if (isTestPro && cleanOtp === FIXED_TEST_OTP) {
        // Test pro account verified via fixed sandbox OTP 999999
      } else {
        if (!otpToken) {
          return NextResponse.json({ error: 'Verification session has expired. Please request a new OTP.' }, { status: 400 });
        }

        const decrypted = decryptToken(otpToken);

        if (!decrypted || decrypted.type !== 'pro_login' || decrypted.email !== cleanEmail) {
          return NextResponse.json({ error: 'Invalid verification session. Please request a new OTP.' }, { status: 400 });
        }

        if (Date.now() > decrypted.expiresAt) {
          return NextResponse.json({ error: 'OTP has expired. Please request a new one.' }, { status: 400 });
        }

        if (decrypted.code !== cleanOtp) {
          return NextResponse.json({ error: 'Invalid OTP. Please try again.' }, { status: 400 });
        }
      }

      const sessionToken = encryptToken({
        type: 'pro_session',
        proId: profile.id,
        email: profile.email,
        proCode: profile.pro_code || null,
        isTest: Boolean(isTestPro || profile.is_test),
        expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000 // 30 days
      });

      return NextResponse.json({
        success: true,
        isTestAccount: Boolean(isTestPro || profile.is_test),
        profiles: [profile],
        proToken: sessionToken
      });
    }

    return NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
  } catch (err) {
    console.error('OTP Route error:', err);
    return NextResponse.json({ error: 'An unexpected error occurred.' }, { status: 500 });
  }
}
