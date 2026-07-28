import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(request: NextRequest) {
  try {
    const { userId, code } = await request.json();

    if (!userId || !code) {
      return NextResponse.json({ error: 'Missing userId or code' }, { status: 400 });
    }

    // Fetch the latest unconsumed code for this user
    const { data: otpRow, error: fetchError } = await supabaseAdmin
      .from('two_factor_codes')
      .select('*')
      .eq('user_id', userId)
      .eq('consumed', false)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (fetchError || !otpRow) {
      return NextResponse.json({ error: 'No valid code found' }, { status: 400 });
    }

    // Check expiry
    if (new Date(otpRow.expires_at) < new Date()) {
      return NextResponse.json({ error: 'Code expired' }, { status: 400 });
    }

    // Check match
    if (otpRow.code !== String(code)) {
      return NextResponse.json({ error: 'Invalid code' }, { status: 400 });
    }

    // Mark consumed
    await supabaseAdmin
      .from('two_factor_codes')
      .update({ consumed: true })
      .eq('id', otpRow.id);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[verify-otp]', err);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
