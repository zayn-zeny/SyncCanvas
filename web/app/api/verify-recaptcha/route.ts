import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { token } = await request.json();

    if (!token) {
      return NextResponse.json({ success: false, error: 'Missing token' }, { status: 400 });
    }

    const secretKey = process.env.RECAPTCHA_SECRET_KEY;
    if (!secretKey) {
      return NextResponse.json({ success: false, error: 'Server misconfiguration' }, { status: 500 });
    }

    const verifyUrl = 'https://www.google.com/recaptcha/api/siteverify';
    const res = await fetch(verifyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `secret=${secretKey}&response=${token}`,
    });

    const data = await res.json();

    if (!data.success) {
      return NextResponse.json(
        { success: false, error: 'reCAPTCHA verification failed', codes: data['error-codes'] },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[verify-recaptcha]', err);
    return NextResponse.json({ success: false, error: 'Internal error' }, { status: 500 });
  }
}
