import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { Resend } from 'resend';

// Service-role client — never exposed client-side
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const resend = new Resend(process.env.RESEND_API_KEY!);

function generateOTP(): string {
  // Cryptographically random 6-digit code
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return String(100000 + (array[0] % 900000));
}

export async function POST(request: NextRequest) {
  try {
    const { userId, email } = await request.json();

    if (!userId || !email) {
      return NextResponse.json({ error: 'Missing userId or email' }, { status: 400 });
    }

    const code = generateOTP();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString(); // 5 min

    // Invalidate previous codes for this user
    await supabaseAdmin
      .from('two_factor_codes')
      .update({ consumed: true })
      .eq('user_id', userId)
      .eq('consumed', false);

    // Insert new code
    const { error: insertError } = await supabaseAdmin
      .from('two_factor_codes')
      .insert({ user_id: userId, code, expires_at: expiresAt });

    if (insertError) {
      console.error('[send-otp] insert error:', insertError);
      return NextResponse.json({ error: 'Failed to store OTP' }, { status: 500 });
    }

    // Send email via Resend
    const resendKey = process.env.RESEND_API_KEY;
    if (!resendKey || resendKey === 'your_resend_api_key') {
      console.log('\n=============================================');
      console.log(`[DEVELOPMENT] Dummy Resend API Key detected.`);
      console.log(`[DEVELOPMENT] Would have sent OTP to: ${email}`);
      console.log(`[DEVELOPMENT] YOUR OTP CODE IS: ${code}`);
      console.log('=============================================\n');
    } else {
      const fromEmail = process.env.RESEND_FROM_EMAIL || 'SyncCanvas <onboarding@resend.dev>';
      const { error: emailError } = await resend.emails.send({
        from: fromEmail,
        to: [email],
        subject: 'Your SyncCanvas verification code',
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
          </head>
          <body style="margin:0;padding:0;background:#f5f3ff;font-family:system-ui,-apple-system,sans-serif;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f3ff;padding:40px 0;">
              <tr>
                <td align="center">
                  <table width="480" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(105,101,219,0.12);">
                    <tr>
                      <td style="background:#6965db;padding:32px 40px;text-align:center;">
                        <h1 style="margin:0;color:#fff;font-size:28px;font-weight:700;letter-spacing:-0.5px;">SyncCanvas</h1>
                        <p style="margin:8px 0 0;color:rgba(255,255,255,0.8);font-size:14px;">Collaborative Whiteboard</p>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:40px;">
                        <h2 style="margin:0 0 16px;color:#1e1e1e;font-size:22px;font-weight:600;">Your verification code</h2>
                        <p style="margin:0 0 32px;color:#555;font-size:15px;line-height:1.6;">
                          Enter this code to complete signing in. It expires in <strong>5 minutes</strong>.
                        </p>
                        <div style="background:#f5f3ff;border:2px dashed #6965db;border-radius:12px;padding:24px;text-align:center;margin:0 0 32px;">
                          <span style="font-size:42px;font-weight:700;letter-spacing:12px;color:#6965db;font-family:monospace;">${code}</span>
                        </div>
                        <p style="margin:0;color:#999;font-size:13px;line-height:1.6;">
                          If you didn't sign in to SyncCanvas, you can safely ignore this email. 
                          Someone may have typed your email address by mistake.
                        </p>
                      </td>
                    </tr>
                    <tr>
                      <td style="background:#f9f9f9;padding:20px 40px;text-align:center;border-top:1px solid #eee;">
                        <p style="margin:0;color:#bbb;font-size:12px;">© 2024 SyncCanvas. Built with ❤️</p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </body>
          </html>
        `,
      });

      if (emailError) {
        console.error('[send-otp] email error:', emailError);
        return NextResponse.json({ error: 'Failed to send email' }, { status: 500 });
      }
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[send-otp]', err);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
