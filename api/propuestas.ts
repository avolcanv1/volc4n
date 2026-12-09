import nodemailer from 'nodemailer'

declare const process: { env: Record<string, string | undefined> }

// Receives client comments from /propuestas/<proyecto> and emails them to Andrea.
// Uses the same SMTP settings as /api/intake.

const TO_EMAIL = 'andrea@volc4n.com'
const DEFAULT_SMTP_HOST = 'smtp.gmail.com'
const DEFAULT_SMTP_PORT = 465

type Pieza = {
  entrega?: string
  fecha?: string
  pieza?: string
  titulo?: string
  voto?: string
  nota?: string
}

type Body = {
  proyecto?: string
  titulo?: string
  nombre?: string
  general?: string
  piezas?: Pieza[]
  website?: string
  url?: string
}

const clip = (v: unknown, max: number) =>
  typeof v === 'string' ? v.trim().slice(0, max) : ''

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string)

function smtpConfig() {
  const user = process.env.SMTP_USER?.trim()
  const pass = process.env.SMTP_PASS
  if (!user || !pass) return null
  const port = Number(process.env.SMTP_PORT) || DEFAULT_SMTP_PORT
  const secureEnv = process.env.SMTP_SECURE?.trim().toLowerCase()
  const secure =
    secureEnv === 'true' || secureEnv === '1'
      ? true
      : secureEnv === 'false' || secureEnv === '0'
        ? false
        : port === 465
  return { host: process.env.SMTP_HOST?.trim() || DEFAULT_SMTP_HOST, port, secure, user, pass }
}

export default async function handler(
  req: { method?: string; body?: Body | string },
  res: { status: (code: number) => { json: (body: unknown) => void } },
) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  let body: Body
  try {
    const raw = req.body ?? {}
    body = typeof raw === 'string' ? (JSON.parse(raw) as Body) : raw
  } catch {
    res.status(400).json({ error: 'Invalid JSON' })
    return
  }

  // Honeypot: bots fill the hidden field. Pretend it worked.
  if (clip(body.website, 200)) {
    res.status(200).json({ ok: true })
    return
  }

  const proyecto = clip(body.proyecto, 80)
  const titulo = clip(body.titulo, 120) || proyecto
  const nombre = clip(body.nombre, 120)
  const general = clip(body.general, 5000)
  const piezas = (Array.isArray(body.piezas) ? body.piezas : []).slice(0, 200).map((p) => ({
    fecha: clip(p.fecha, 20),
    entrega: clip(p.entrega, 120),
    pieza: clip(p.pieza, 20),
    titulo: clip(p.titulo, 200),
    voto: clip(p.voto, 20),
    nota: clip(p.nota, 3000),
  }))

  if (!proyecto || !nombre || (!piezas.length && !general)) {
    res.status(400).json({ error: 'Missing required fields' })
    return
  }

  const smtp = smtpConfig()
  if (!smtp) {
    res.status(500).json({ error: 'Server misconfigured' })
    return
  }

  const link = `https://volc4n.com/propuestas/${encodeURIComponent(proyecto)}`
  const lines = piezas.map(
    (p) =>
      `[${p.fecha} · ${p.pieza}] ${p.titulo}${p.voto ? ` — ${p.voto}` : ''}${p.nota ? `\n${p.nota}` : ''}`,
  )
  const text = [
    `Comentarios de ${nombre} sobre ${titulo}`,
    link,
    '',
    ...lines.flatMap((l) => [l, '']),
    general ? `General:\n${general}` : '',
  ].join('\n')

  const font = 'font-family: Georgia, "Times New Roman", serif; font-size: 15px; line-height: 1.45; color: #000;'
  const rows = piezas
    .map(
      (p) => `<tr><td style="padding:10px 16px 10px 0;vertical-align:top;font-family:monospace;font-size:12px;white-space:nowrap">${esc(p.fecha)} · ${esc(p.pieza)}</td><td style="padding:10px 0;${font}">${esc(p.titulo)}${p.voto ? ` — <em>${esc(p.voto)}</em>` : ''}${p.nota ? `<br>${esc(p.nota).replace(/\n/g, '<br>')}` : ''}</td></tr>`,
    )
    .join('')
  const html = `<!doctype html><html><body style="margin:0;background:#fff"><table role="presentation" width="100%" style="max-width:640px;margin:0 auto;padding:24px 16px;${font}">
<tr><td colspan="2" style="padding-bottom:16px;${font}">Comentarios de <strong>${esc(nombre)}</strong> sobre <a href="${link}">${esc(titulo)}</a></td></tr>
${rows}
${general ? `<tr><td colspan="2" style="padding-top:16px;border-top:1px solid #ddd;${font}"><strong>General</strong><br>${esc(general).replace(/\n/g, '<br>')}</td></tr>` : ''}
</table></body></html>`

  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: { user: smtp.user, pass: smtp.pass },
    })
    await transporter.sendMail({
      from: process.env.INTAKE_FROM_EMAIL?.trim() || smtp.user,
      to: process.env.PROPUESTAS_TO_EMAIL?.trim() || process.env.INTAKE_TO_EMAIL?.trim() || TO_EMAIL,
      subject: `Comentarios · ${titulo} · ${nombre}`,
      text,
      html,
    })
    res.status(200).json({ ok: true })
  } catch (err) {
    console.error('propuestas email failed', err)
    res.status(500).json({ error: 'Failed to send' })
  }
}
