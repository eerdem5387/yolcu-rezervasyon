import nodemailer from 'nodemailer';

export async function sendDriverInviteEmail(params: {
  to: string;
  driverName: string;
  setupUrl: string;
}): Promise<void> {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM, NODE_ENV } = process.env;

  const subject = 'Yolcu Rezervasyon — Şoför hesabı daveti';

  const text = `Merhaba ${params.driverName},

Yönetici panelinden şoför olarak davet edildiniz. Hesabınızı tamamlamak için aşağıdaki bağlantıyı kullanın (tek kullanımlık, süresi sınırlı):

${params.setupUrl}

Bu e-postayı siz beklemiyorsanız yok sayabilirsiniz.`;

  const html = `
    <p>Merhaba <strong>${escapeHtml(params.driverName)}</strong>,</p>
    <p>Yönetici panelinden <strong>şoför</strong> olarak davet edildiniz. Telefon numaranızı doğrulayıp şifrenizi belirlemek için bağlantıya tıklayın:</p>
    <p><a href="${escapeHtml(params.setupUrl)}">Hesabımı tamamla</a></p>
    <p style="color:#64748b;font-size:12px">Bağlantı tek kullanımlıktır ve süresi dolabilir. Bu daveti siz beklemiyorsanız bu e-postayı yok sayın.</p>
  `;

  if (!SMTP_HOST) {
    if (NODE_ENV === 'development') {
      console.log('\n📧 [DEV] SMTP ayarlı değil — davet e-postası gönderilmedi. Kurulum linki:\n', params.setupUrl, '\n');
    } else {
      console.error('[mail] SMTP_HOST tanımlı değil; davet e-postası gönderilemedi.');
    }
    return;
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT ?? 587),
    secure: Number(SMTP_PORT ?? 587) === 465,
    auth: SMTP_USER && SMTP_PASS ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
  });

  await transporter.sendMail({
    from: SMTP_FROM ?? SMTP_USER ?? 'noreply@localhost',
    to: params.to,
    subject,
    text,
    html,
  });
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
