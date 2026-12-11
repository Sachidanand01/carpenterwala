import { NextResponse } from 'next/server';
import { getBusinessReviews, getLiveReviewStats, maskAuthorName } from '@/lib/reviews';
import { supabase, supabaseAdmin } from '@/lib/supabase';
import { decryptToken } from '@/lib/crypto';
import { isTestCustomerIdentity, isTestProIdentity } from '@/lib/test-accounts';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const filter = url.searchParams.get('filter') || '4plus';
    const page = parseInt(url.searchParams.get('page') || '1', 10);
    const pageSize = parseInt(url.searchParams.get('pageSize') || '9', 10);

    const [reviewsData, stats] = await Promise.all([
      getBusinessReviews({ filter, page, pageSize }),
      getLiveReviewStats()
    ]);

    return NextResponse.json({
      success: true,
      data: reviewsData.reviews,
      pagination: {
        total: reviewsData.total,
        page: reviewsData.page,
        pageSize: reviewsData.pageSize,
        totalPages: reviewsData.totalPages
      },
      stats
    });
  } catch (err) {
    console.error('Error fetching reviews:', err);
    return NextResponse.json(
      { error: 'Failed to retrieve reviews' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { pro_id, author, rating, text, customerEmail, customerPhone } = body;
    const numericProId = Number(pro_id);
    const numericRating = Math.round(Number(rating));

    if (!numericProId || Number.isNaN(numericProId)) {
      return NextResponse.json({ error: 'Valid professional ID is required.' }, { status: 400 });
    }
    if (!numericRating || numericRating < 1 || numericRating > 5) {
      return NextResponse.json({ error: 'Rating must be an integer between 1 and 5.' }, { status: 400 });
    }
    if (!text || typeof text !== 'string' || !text.trim()) {
      return NextResponse.json({ error: 'Review text is required.' }, { status: 400 });
    }

    const client = supabaseAdmin || supabase;

    // Sandbox Isolation: test customer can only review TEST001; live customers cannot review TEST001
    const authHeader = request.headers.get('authorization') || '';
    const token = authHeader.replace(/^Bearer\s+/i, '').trim() || request.headers.get('x-customer-auth') || '';
    const decrypted = token ? decryptToken(token) : null;
    const isTestCustomer = Boolean(
      decrypted?.isTest ||
      isTestCustomerIdentity({
        email: decrypted?.email || customerEmail,
        phone: decrypted?.phone || customerPhone
      })
    );

    const { data: targetPro } = await client
      .from('profiles')
      .select('id, pro_code, email, phone, is_test')
      .eq('id', numericProId)
      .maybeSingle();

    const isTargetTestPro = Boolean(
      targetPro?.is_test ||
      isTestProIdentity({
        email: targetPro?.email,
        phone: targetPro?.phone,
        proCode: targetPro?.pro_code
      })
    );

    if (isTestCustomer && !isTargetTestPro) {
      return NextResponse.json(
        { error: 'Sandbox test account can only submit reviews for Demo Professional Vikram Sharma (TEST001).' },
        { status: 403 }
      );
    }

    if (!isTestCustomer && isTargetTestPro) {
      return NextResponse.json(
        { error: 'Demo test profiles cannot accept live customer reviews.' },
        { status: 400 }
      );
    }

    const authorDisplayName = maskAuthorName(author || 'Verified Customer');

    const { data: newReview, error: revError } = await client
      .from('reviews')
      .insert([{
        pro_id: numericProId,
        author: authorDisplayName,
        rating: numericRating,
        text: text.trim()
      }])
      .select()
      .single();

    if (revError) {
      console.error('Error inserting review:', revError);
      return NextResponse.json({ error: 'Failed to submit review.' }, { status: 500 });
    }

    // Recalculate profile aggregate rating and review count
    const { data: allReviews } = await client
      .from('reviews')
      .select('rating')
      .eq('pro_id', numericProId);

    if (allReviews && allReviews.length > 0) {
      const totalRating = allReviews.reduce((sum, r) => sum + r.rating, 0);
      const avgRating = (totalRating / allReviews.length).toFixed(2);

      await client
        .from('profiles')
        .update({
          rating: parseFloat(avgRating),
          reviews_count: allReviews.length,
          updated_at: new Date().toISOString()
        })
        .eq('id', numericProId);
    }

    return NextResponse.json({ success: true, review: newReview }, { status: 201 });
  } catch (err) {
    console.error('POST /api/reviews error:', err);
    return NextResponse.json({ error: 'Internal server error while submitting review' }, { status: 500 });
  }
}
