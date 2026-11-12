// const LOGO_URL = 'https://hotel-staging.horan.tech/images/Theme/logo.png';
const LOGO_URL = 'https://res.cloudinary.com/coumodjw/image/upload/v1785240175/logo_toauoc.png';
const LIME = '#D9F99D';
const LIME_INK = '#365314';

interface EmailContent {
  heading: string;
  greeting: string;
  intro: string;
  button?: { label: string; url: string };
  otp?: string;
  note?: string;
}

export function renderEmail({ heading, greeting, intro, button, otp, note }: EmailContent): string {
  const cta = button
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;">
         <tr><td align="center" bgcolor="${LIME}" style="border-radius:999px;">
           <a href="${button.url}" style="display:inline-block;padding:12px 24px;color:${LIME_INK};text-decoration:none;font-weight:bold;font-size:15px;">${button.label}</a>
         </td></tr>
       </table>`
    : '';

  const code = otp
    ? `<div style="margin:8px 0 24px;padding:18px;border:1px solid #e5e7eb;border-radius:12px;text-align:center;background:#f7fee7;">
         <span style="font-size:30px;font-weight:bold;letter-spacing:8px;color:${LIME_INK};">${otp}</span>
       </div>`
    : '';

  const noteHtml = note
    ? `<p style="margin:0 0 20px;color:#6b7280;font-size:13px; line-height:2;">${note}</p>`
    : '';

  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f3f4f6;font-family:Arial,Helvetica,sans-serif;color:#111827;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:32px 0;">
      <tr><td align="center">
        <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;padding:32px;">
          <tr><td>
            <img src="${LOGO_URL}" alt="Hillside Hotel" height="50" style="display:block;margin-bottom:24px;" />
            <h1 style="margin:0 0 10px;font-size:22px;">${heading}</h1>
            <p style="margin:0px; margin-top: 1rem; margin-bottom: 0.55rem; color:#374151;">${greeting}</p>
            <p style="margin:0 0 22px;color:#6b7280;">${intro}</p>
            ${cta}${code}${noteHtml}
            <p style="margin:0;color:#374151;font-size:13px;line-height:2;">Thank you,<br/>Hillside Hotel</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}
