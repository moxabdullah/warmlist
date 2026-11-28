#!/usr/bin/env node
// Generates a FAKE LinkedIn data export (invented people only) for screenshots and testing.
// Deterministic: seeded RNG, same output every run. No dependencies.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'sample', 'Sample_LinkedInDataExport')
const zipPath = join(root, 'sample', 'Sample_LinkedInDataExport.zip')

// ---------- seeded RNG ----------
let seed = 20261127
function rnd() {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1))
const pick = (arr) => arr[Math.floor(rnd() * arr.length)]
const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
const hex = (n) => Array.from({ length: n }, () => '0123456789abcdef'[int(0, 15)]).join('')

// ---------- csv helpers ----------
const q = (v) => { v = String(v ?? ''); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v }
const qa = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"' // always quoted (messages.csv)
const line = (cells, quoter = q) => cells.map(quoter).join(',')

// ---------- dates ----------
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const p2 = (n) => String(n).padStart(2, '0')
const ms = (y, m, d, h = 0, mi = 0, s = 0) => Date.UTC(y, m - 1, d, h, mi, s)
const DAY = 86400000
const randTime = (from, to) => from + Math.floor(rnd() * (to - from))
const fmtConn = (t) => { const d = new Date(t); return `${p2(d.getUTCDate())} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}` }
const fmtMsg = (t) => { const d = new Date(t); return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}:${p2(d.getUTCSeconds())} UTC` }
const fmtEnd = (t) => fmtMsg(t).replace(/^(\d+)-(\d+)-(\d+)/, '$1/$2/$3')
const fmtInv = (t) => { const d = new Date(t); const h = d.getUTCHours(); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}/${String(d.getUTCFullYear()).slice(2)}, ${h % 12 || 12}:${p2(d.getUTCMinutes())} ${h < 12 ? 'AM' : 'PM'}` }

// ---------- name pools (all invented) ----------
const EN_FIRST = ['Daniel', 'Laura', 'Marcus', 'Priya', 'Tom', 'Elena', 'Chris', 'Hannah', 'Oliver', 'Sofia', 'Ethan', 'Grace', 'Lucas', 'Maya', 'Noah', 'Chloe', 'Ryan', 'Isla', 'Adam', 'Nina', 'Victor', 'Clara', 'Felix', 'Rosa', 'Jonas', 'Tessa', 'Hugo', 'Leila', 'Owen', 'Alice', 'Peter', 'Ingrid', 'Kevin', 'Julia', 'Simon', 'Wendy', 'Arjun', 'Megan', 'Dylan', 'Zoe']
const EN_LAST = ['Whitmore', 'Castellan', 'Brightwell', 'Okafor', 'Lindqvist', 'Marlowe', 'Hargrove', 'Tennyson', 'Vance', 'Ashby', 'Delacroix', 'Fenwick', 'Galloway', 'Holloway', 'Ingram', 'Jessop', 'Kingsley', 'Larkin', 'Mercer', 'Northcott', 'Overton', 'Pembroke', 'Quill', 'Radcliffe', 'Sterling', 'Thorne', 'Underhill', 'Voss', 'Wexford', 'Yardley', 'Ziegler', 'Abernathy', 'Beaumont', 'Calloway', 'Dunmore']
// [arabic, latin]
const AR_FIRST = [['أحمد', 'Ahmad'], ['محمد', 'Mohammad'], ['خالد', 'Khaled'], ['عمر', 'Omar'], ['يوسف', 'Yousef'], ['سارة', 'Sara'], ['ليلى', 'Layla'], ['هدى', 'Huda'], ['رنا', 'Rana'], ['طارق', 'Tareq'], ['ناصر', 'Nasser'], ['لينا', 'Lina'], ['زياد', 'Ziad'], ['دانا', 'Dana'], ['فادي', 'Fadi'], ['منى', 'Mona'], ['باسل', 'Basel'], ['ديما', 'Dima'], ['كريم', 'Karim'], ['هالة', 'Hala'], ['سامر', 'Samer'], ['نور', 'Noor'], ['وليد', 'Waleed'], ['ريم', 'Reem']]
const AR_LAST = [['الخطيب', 'Khatib'], ['النجار', 'Najjar'], ['الحداد', 'Haddadin'], ['العلي', 'Ali'], ['المصري', 'Masri'], ['الشامي', 'Shami'], ['القاسم', 'Qasem'], ['البكري', 'Bakri'], ['الزعبي', 'Zoubi'], ['الربضي', 'Rabadi'], ['السعدي', 'Saadi'], ['الفاخوري', 'Fakhouri'], ['العمري', 'Omari'], ['المومني', 'Momani'], ['الطراونة', 'Tarawneh'], ['الدباس', 'Dabbas']]
const CREDS = [', MBA', ', PMP', ', MBA, PMP', ', PhD', ', CPA', ', MSc', ', PMP, CSM']

// ---------- companies & titles ----------
const CO_A = ['Northwind', 'Bluepeak', 'Lumora', 'Cedarline', 'Quanta', 'Olivetree', 'Zenith', 'Marlin', 'Petra', 'Sandstone', 'Brightpath', 'Ironleaf', 'Kestrel', 'Tidewater', 'Amberly', 'Hexa', 'Nimbus', 'Redwood', 'Silverline', 'Falcon', 'Desertrose', 'Skybridge', 'Orbitly', 'Mosaic']
const CO_B = ['Labs', 'Consulting', 'Systems', 'Group', 'Ventures', 'Digital', 'Logistics', 'Analytics', 'Partners', 'Studio', 'Technologies', 'Foods', 'Health', 'Capital', 'Energy', 'Learning']
const T_SENIOR = ['CEO', 'Founder & CEO', 'Co-Founder', 'Managing Director', 'VP of Engineering', 'VP Product', 'Chief Technology Officer', 'Chief Operating Officer', 'Director of Operations', 'Head of Product', 'Head of Growth', 'Director of Engineering', 'General Manager', 'Owner', 'Partner', 'Head of Learning & Development', 'Chief Marketing Officer']
const T_MID = ['Senior Product Manager', 'Product Owner', 'Engineering Manager', 'Marketing Manager', 'Operations Manager', 'Senior Business Analyst', 'Program Manager', 'UX Lead', 'HR Business Partner', 'Project Manager', 'Data Analyst', 'Account Manager', 'Customer Success Manager']
const T_JUNIOR = ['Software Engineer', 'Product Analyst', 'Associate Consultant', 'Junior Designer', 'Marketing Specialist', 'Business Development Representative', 'QA Engineer', 'Recruiter', 'Content Strategist', 'Data Scientist']

// ---------- connections ----------
const usedNames = new Set()
const usedSlugs = new Set()
function makePerson(kind) {
  for (;;) {
    let first, last, latin
    if (kind === 'ar') { const f = pick(AR_FIRST), l = pick(AR_LAST); first = f[0]; last = l[0]; latin = `${f[1]} ${l[1]}` }
    else if (kind === 'mixed') { const f = pick(AR_FIRST), l = pick(AR_LAST); first = `${f[0]} ${f[1]}`; last = `${l[0]} ${l[1]}`; latin = `${f[1]} ${l[1]}` }
    else if (kind === 'enar') { const f = pick(AR_FIRST), l = pick(AR_LAST); first = f[1]; last = l[1]; latin = `${f[1]} ${l[1]}` }
    else { first = pick(EN_FIRST); last = pick(EN_LAST); latin = `${first} ${last}` }
    if (kind === 'cred') last += pick(CREDS)
    const key = `${first} ${last}`
    if (usedNames.has(key) || usedNames.has(latin)) continue
    usedNames.add(key); usedNames.add(latin)
    let slug = latin.toLowerCase().replace(/[^a-z ]/g, '').trim().replace(/ +/g, '-')
    slug += '-wlx' + hex(4)
    if (usedSlugs.has(slug)) continue
    usedSlugs.add(slug)
    return { first, last, latin, slug, url: `https://www.linkedin.com/in/${slug}` }
  }
}
const kinds = [...Array(80).fill('en'), ...Array(35).fill('ar'), ...Array(28).fill('mixed'), ...Array(22).fill('cred'), ...Array(15).fill('enar')]
const conns = shuffle(kinds).map((k) => {
  const p = makePerson(k)
  const r = rnd()
  const title = r < 0.28 ? pick(T_SENIOR) : r < 0.68 ? pick(T_MID) : pick(T_JUNIOR)
  const company = rnd() < 0.06 ? '' : `${pick(CO_A)} ${pick(CO_B)}`
  const connectedAt = randTime(ms(2019, 1, 15), ms(2026, 11, 20))
  return { ...p, title, company, connectedAt, email: '' }
})
// a few connections share their email on LinkedIn
for (const c of conns.filter((c) => c.company).slice(0, 14)) c.email = `${c.latin.toLowerCase().replace(/[^a-z ]/g, '').replace(/ +/g, '.')}@example.com`
// a few have no profile URL (private profiles); keep them out of conversations
const privateIdx = new Set([11, 47, 88, 120, 151, 173])
conns.forEach((c, i) => { c.hasUrl = !privateIdx.has(i) })
conns.sort((a, b) => b.connectedAt - a.connectedAt)

// ---------- owner ----------
const ME = { first: 'Sam', last: 'Haddad', name: 'Sam Haddad', slug: 'samhaddad-wlx', url: 'https://www.linkedin.com/in/samhaddad-wlx', email: 'sam.haddad@example.com', phone: '+962 79 555 0100' }

// ---------- messages ----------
const SMALL_EN_THEM = ['Hi Sam, great to connect!', 'Thanks for accepting my request.', 'Hope you are doing well.', 'Saw your post last week, really insightful.', 'Sounds good, let me check my calendar.', 'Happy to jump on a quick call this week.', 'Congrats on the new engagement!', 'Let me know what works for you.', 'Thanks for the intro, much appreciated.', 'Are you in Amman next month? Coffee?', 'That makes sense, thank you.', 'Will do, speak soon.']
const SMALL_EN_ME = ['Hi, thanks for reaching out. Good to be connected.', 'Doing well, thanks. How is everything at your end?', 'Happy to chat. Does Thursday afternoon work?', 'Thanks for the kind words.', 'I will send over a short summary tomorrow.', 'Great, talk then.', 'Appreciate it, let us keep in touch.', 'Sure, I will share the article with you.', 'Noted, thank you for the update.']
const SMALL_AR_THEM = ['مرحبا سام، سعيد بالتواصل معك', 'شكرا لقبول الإضافة', 'كيف حالك؟ أتمنى أن تكون بخير', 'ممتاز، سأراجع جدولي وأخبرك', 'يسعدني اللقاء في عمان قريبا', 'شكرا جزيلا على المساعدة']
const SMALL_AR_ME = ['أهلا وسهلا، سعيد بالتعرف عليك', 'الحمد لله، بخير. وأنت؟', 'تمام، نتحدث الأسبوع القادم', 'شكرا لك، بالتوفيق']
const LEAD_EN = [
  'We are planning a training programme for our product team. Could you share what a workshop would look like?',
  'Do you have pricing for a two-day workshop? Our budget is limited this quarter.',
  'Could you send a quote for a discovery sprint? We have a new project kicking off in January.',
  'Our team needs a workshop on roadmapping. What is your rate for onsite sessions in Amman?',
  'We have a budget approved for a product strategy project. Are you available to talk next week?',
  'Would you be open to running a training for our managers? Please share the cost and agenda.',
  'I would like a quote for a three-month engagement to help us structure the product organisation.',
  'What are your prices for a half-day workshop? We would need about 25 seats.',
]
const LEAD_AR = ['مرحبا سام، نبحث عن تدريب لفريق المنتج لدينا. هل يمكنك إرسال التفاصيل؟', 'نريد ورشة عمل عن تخطيط المنتجات، ما هو السعر؟', 'هل يمكنك تزويدنا بتكلفة المشروع الجديد؟', 'عندنا مشروع جديد ونحتاج إلى عرض سعر وتدريب للفريق']
const REPLY_NEEDED = ['Hi Sam, just following up on my last message. Any update?', 'Could you get back to me when you have a moment?', 'Checking in again, are you still available?', 'Thanks! One more question about timing, when can we start?']
const REPLY_NEEDED_AR = ['مرحبا سام، هل وصلتك رسالتي السابقة؟', 'أرجو الرد عند توفر الوقت، شكرا لك']
const LONG = `Hi Sam,

Thank you for taking the time to speak with us last week. I wanted to write down where we landed so everyone is aligned.

First, the scope. We would like help structuring our discovery process across three squads, starting with the payments team. The goal is to move from ad-hoc requests to a lightweight, repeatable cadence that the squads own themselves.

Second, the timeline. Ideally we kick off in the first week of March, with a workshop for the leads and then fortnightly coaching sessions through the end of Q2. We are flexible on the exact dates.

Third, the budget. We have an envelope for the project and would appreciate a quote that separates the workshop from the coaching so we can phase the spend.

Let me know if I missed anything and whether you would like a short call to go through it.

Best regards,
Omar`
const HTML_INMAIL = (brand) => `<p class="spinmail-quill-editor__spin-break">Introducing the ${brand} card, earn real cashback on every purchase.</p><p class="spinmail-quill-editor__spin-break"><br></p><p class="spinmail-quill-editor__spin-break">Apply in minutes and get your first month of rewards on us. Offer ends soon.</p><p class="spinmail-quill-editor__spin-break"><a href="https://example.com/offer">Learn more</a></p>`
const attachUrl = () => `https://media.licdn.com/dms/prv/image/v2/${hex(12).toUpperCase()}/messaging-attachmentFileUpload/B4D${hex(8)}/0/${int(1.7e9, 1.79e9)}?m=${hex(10)}&ne=1&v=beta&t=${hex(10)}`
const convId = () => '2-' + Buffer.from(`${hex(8)}-${hex(4)}-${hex(4)}-${hex(4)}-${hex(12)}_200`).toString('base64')

const rows = [] // message rows (arrays in header order)
const HEADER_MSG = ['CONVERSATION ID', 'CONVERSATION TITLE', 'FROM', 'SENDER PROFILE URL', 'TO', 'RECIPIENT PROFILE URLS', 'DATE', 'SUBJECT', 'CONTENT', 'FOLDER', 'ATTACHMENTS']
const fullName = (c) => (c.name ? c.name : `${c.first} ${c.last}`.trim())
function addMsg({ id, title = '', from, to, t, body = '', folder = 'INBOX', attachments = '' }) {
  rows.push({ t, cells: [id, title, from.name, from.url, to.map((x) => x.name).join(','), to.map((x) => x.url).join(','), fmtMsg(t), '', body, folder, attachments] })
}
const meP = { name: ME.name, url: ME.url }
const asP = (c) => ({ name: fullName(c), url: c.url })

// Build one 1:1 conversation. opts: {lead: 'en'|'ar'|null, n, start, end, lastFromThem, contact, contactInfo}
function oneToOne(c, o) {
  const id = convId()
  const n = o.n
  const arabic = o.ar ?? /[؀-ۿ]/.test(c.first)
  const lastSender = o.lastFromThem ? 'them' : 'me'
  let sender = (n % 2 === 1) ? lastSender : (lastSender === 'them' ? 'me' : 'them')
  // when 1 message from them only is requested, n=1 and lastSender=them
  const times = []
  let t = o.start
  const span = Math.max(1, o.end - o.start)
  for (let i = 0; i < n; i++) { times.push(t); t += Math.floor((span / Math.max(1, n)) * (0.4 + rnd() * 0.6)) }
  times[n - 1] = Math.max(times[n - 1], o.end - int(0, 3) * DAY)
  let infoDone = false
  const leadAt = o.lead ? (sender === 'them' ? Math.min(2, n - 1) - (Math.min(2, n - 1) % 2 === 0 ? 0 : 1) : 1) : -1
  for (let i = 0; i < n; i++) {
    const them = sender === 'them'
    let body
    if (i === leadAt && them && o.lead) body = pick(o.lead === 'ar' ? LEAD_AR : LEAD_EN)
    else if (them) body = arabic ? pick(SMALL_AR_THEM) : pick(SMALL_EN_THEM)
    else body = arabic && rnd() < 0.6 ? pick(SMALL_AR_ME) : pick(SMALL_EN_ME)
    if (o.lead && i === n - 1 && them && n > 1) body = pick(arabic ? REPLY_NEEDED_AR : REPLY_NEEDED)
    if (o.lead && n === 1) body = pick(o.lead === 'ar' ? LEAD_AR : LEAD_EN)
    if (o.contactInfo && them && !infoDone) { body += ' ' + o.contactInfo; infoDone = true }
    if (o.long && them && i === o.longAt) body = LONG
    if (o.attach && them && i === o.attachAt) { body = ''; addMsg({ id, from: asP(c), to: [meP], t: times[i], body, attachments: attachUrl() }); sender = them ? 'me' : 'them'; continue }
    if (o.needsMeContact && !them && i === 1) body += ` You can also reach me at ${ME.email} or ${ME.phone}.`
    addMsg({ id, title: '', from: them ? asP(c) : meP, to: [them ? meP : asP(c)], t: times[i], body, folder: o.folder ?? 'INBOX' })
    sender = them ? 'me' : 'them'
  }
}

const withUrl = conns.filter((c) => c.hasUrl)
const seniors = withUrl.filter((c) => T_SENIOR.includes(c.title))
const others = withUrl.filter((c) => !T_SENIOR.includes(c.title))
const pool = [...shuffle(seniors).slice(0, 14), ...shuffle(others)] // seniors first so leads are decision makers
let cursor = 0
const next = () => pool[cursor++]
const NOW = ms(2026, 11, 27)

// 9 lead + needs reply (recent, last from them), 3 in Arabic
for (let i = 0; i < 9; i++) {
  const c = next(); const ar = i < 3
  oneToOne(c, { lead: ar ? 'ar' : 'en', ar, n: int(2, 6) | 1 ? int(3, 7) : 3, start: ms(2026, 8, 20) + i * 3 * DAY, end: NOW - (i * 4 + 1) * DAY, lastFromThem: true,
    contactInfo: i < 4 ? [`Reach me at ${c.latin.toLowerCase().replace(/[^a-z ]/g, '').replace(/ +/g, '.')}@example.com`, `My mobile is +962 79 555 01${10 + i * 7}`, 'Email: ' + c.latin.toLowerCase().split(' ')[0] + '@example.com', 'WhatsApp +962 78 555 02' + (30 + i)][i] : null, contactInfoAt: 0 })
}
// 4 plain needs-reply (no lead wording)
for (let i = 0; i < 4; i++) {
  const c = next()
  oneToOne(c, { n: int(2, 5), start: ms(2026, 9, 10) + i * 5 * DAY, end: NOW - (12 + i * 9) * DAY, lastFromThem: true })
}
// contact info + replied, 4 conversations
const infos = ['My number is 0795550148 if easier.', 'Send the deck to {e}', 'Call me on +962 77 555 0163', 'Email me at {e}']
for (let i = 0; i < 4; i++) {
  const c = next(); const e = c.latin.toLowerCase().replace(/[^a-z ]/g, '').replace(/ +/g, '.') + '@example.com'
  oneToOne(c, { n: int(3, 6), start: ms(2026, 2, 1) + i * 20 * DAY, end: ms(2026, 5, 1) + i * 25 * DAY, lastFromThem: false, contactInfo: infos[i].replace('{e}', e), contactInfoAt: 0, needsMeContact: i === 1 })
}
// 3 lead (replied by me), including a long multi-paragraph message
{
  const c = next(); oneToOne(c, { lead: 'en', n: 4, start: ms(2026, 1, 10), end: ms(2026, 2, 20), lastFromThem: false, long: true, longAt: 0 })
  const c2 = next(); oneToOne(c2, { lead: 'ar', ar: true, n: 4, start: ms(2025, 10, 1), end: ms(2025, 11, 5), lastFromThem: false })
  const c3 = next(); oneToOne(c3, { lead: 'en', n: 6, start: ms(2025, 6, 5), end: ms(2025, 8, 1), lastFromThem: false })
}
// 8 old conversations (reconnect), last from me
for (let i = 0; i < 8; i++) {
  const c = next()
  oneToOne(c, { n: int(1, 4) + (i % 2 === 0 ? 0 : 0), start: ms(2025, 1, 5) + i * 6 * DAY, end: ms(2025, 3, 1) + i * 8 * DAY, lastFromThem: i === 7 ? true : false, ar: /[؀-ۿ]/.test(c.first) })
}
// remaining regular conversations spread across 2025-2026 (one big 12-message thread), 3 with attachment-only messages
for (let i = 0; i < 6; i++) {
  const c = next()
  const s = randTime(ms(2025, 3, 1), ms(2026, 6, 1))
  oneToOne(c, { n: i === 0 ? 12 : int(2, 9), start: s, end: s + int(5, 60) * DAY, lastFromThem: false, attach: i >= 3, attachAt: 1 })
}
// 4 messages from people who are not connections (create contacts from messages)
const NONCONN = [['Rachel', 'Dunford'], ['فراس', 'الجبوري'], ['Anders', 'Holm'], ['Mariam', 'Sabbagh']]
NONCONN.forEach(([f, l], i) => {
  const latin = i === 1 ? 'Firas Jubouri' : `${f} ${l}`
  const slug = latin.toLowerCase().replace(/ /g, '-') + '-wlx' + hex(4)
  const c = { first: f, last: l, url: `https://www.linkedin.com/in/${slug}`, latin }
  oneToOne(c, { n: int(1, 3) | 0 || 1, lead: i === 1 ? 'ar' : i === 0 ? 'en' : null, ar: i === 1, start: ms(2026, 4, 1) + i * 15 * DAY, end: ms(2026, 9, 1) + i * 12 * DAY, lastFromThem: i % 2 === 0 })
})
// group chat with 3 participants (Sam + two connections)
{
  const a = next(), b = next(); const id = convId(); const A = asP(a), B = asP(b)
  const script = [[A, [meP, B], 'Hi both, setting up a group to plan the product meetup in Amman.'], [meP, [A, B], 'Great idea. I can help with the agenda.'], [B, [meP, A], 'I can host at our office on the 14th.'], [A, [meP, B], 'Perfect, I will send an invite.']]
  script.forEach(([f, to, body], i) => addMsg({ id, title: 'Amman Product Meetup', from: f, to, t: ms(2026, 3, 3, 9) + i * 5 * 3600000, body }))
}
// "LinkedIn Member" sender
{
  const id = convId()
  addMsg({ id, title: 'Quick question about your work', from: { name: 'LinkedIn Member', url: '' }, to: [meP], t: ms(2026, 11, 15, 14, 33, 29), body: 'Hello, I came across your profile and would love to ask a couple of questions about consulting in the region.' })
}
// sponsored InMail: brand sender, no profile URL, HTML body
{
  const id = convId()
  addMsg({ id, title: 'Spend, earn and get 100% cashback!', from: { name: 'Lumora Pay', url: '' }, to: [meP], t: ms(2026, 11, 19, 13, 55, 50), body: HTML_INMAIL('Lumora Pay'), folder: 'INBOX' })
  const id2 = convId()
  addMsg({ id: id2, title: 'Upgrade your team workspace, limited offer', from: { name: 'Cedarline Cloud', url: '' }, to: [meP], t: ms(2026, 10, 3, 8, 12, 4), body: HTML_INMAIL('Cedarline'), folder: 'ARCHIVE' })
}
rows.sort((a, b) => b.t - a.t) // newest first

// ---------- other files ----------
const msgCsv = [line(HEADER_MSG, qa), ...rows.map((r) => line(r.cells, qa))].join('\n') + '\n'

const connNote = `Notes:\n"When exporting your connection data, you may notice that some of the email addresses are missing. You will only see email addresses for connections who have allowed their connections to see or download their email address using this setting https://www.linkedin.com/psettings/privacy/email. You can learn more here https://www.linkedin.com/help/linkedin/answer/261"\n\n`
const connCsv = connNote + [line(['First Name', 'Last Name', 'URL', 'Email Address', 'Company', 'Position', 'Connected On']),
  ...conns.map((c) => line([c.first, c.last, c.hasUrl ? c.url : '', c.email, c.company, c.title, fmtConn(c.connectedAt)]))].join('\n') + '\n'

// invitations (~25)
const invRows = []
const invConns = shuffle(conns.filter((c) => c.hasUrl)).slice(0, 17)
invConns.forEach((c, i) => {
  const incoming = i % 3 === 0
  const t = c.connectedAt - int(1, 4) * DAY
  const msg = i % 4 === 0 ? pick(['Hi Sam, I would love to connect.', 'Saw your talk on product discovery, would like to follow your work.', 'مرحبا سام، أود التواصل معك']) : ''
  const other = fullName(c)
  invRows.push([incoming ? other : ME.name, incoming ? ME.name : other, fmtInv(t), msg, incoming ? 'INCOMING' : 'OUTGOING', incoming ? c.url : ME.url, incoming ? ME.url : c.url])
})
const strangers = [['Victoria Lang', 'victoria-lang-8a1c20'], ['Hamza Obeidat', 'hamza-obeidat-3d90b1'], ['Peter Kosta', 'peterkosta'], ['نادين الحلبي Nadine Halabi', 'nadine-halabi-5e7f12'], ['Tariq Bennett', 'tariq-bennett-b2c4d1'], ['Lara Eriksen', 'lara-eriksen-77a9e0'], ['Jules Moreau', 'jules-moreau-0c4412'], ['Salma Qudah', 'salma-qudah-91ab34']]
strangers.forEach(([name, slug], i) => {
  const incoming = i % 2 === 1
  const t = randTime(ms(2023, 1, 1), ms(2026, 11, 20))
  const url = `https://www.linkedin.com/in/${slug}-wlx`
  invRows.push([incoming ? name : ME.name, incoming ? ME.name : name, fmtInv(t), i % 3 === 0 ? 'Hello Sam, would be great to connect and exchange ideas.' : '', incoming ? 'INCOMING' : 'OUTGOING', incoming ? url : ME.url, incoming ? ME.url : url])
})
const invCsv = [line(['From', 'To', 'Sent At', 'Message', 'Direction', 'inviterProfileUrl', 'inviteeProfileUrl']), ...invRows.map((r) => line(r))].join('\n') + '\n'

const profileCsv = [line(['First Name', 'Last Name', 'Maiden Name', 'Address', 'Birth Date', 'Headline', 'Summary', 'Industry', 'Zip Code', 'Geo Location', 'Twitter Handles', 'Websites', 'Instant Messengers']),
  line([ME.first, ME.last, '', '', 'Mar 14', 'Product consultant helping teams ship what customers actually need | Workshops & coaching', 'Independent product consultant based in Amman. I help startups and established teams build discovery habits, shape roadmaps and run product workshops.', 'Business Consulting and Services', '', 'Amman, Jordan', '', '', ''])].join('\n') + '\n'
const emailCsv = [line(['Email Address', 'Confirmed', 'Primary', 'Updated On']), line([ME.email, 'Yes', 'Yes', '3/12/20, 9:41 AM']), line(['sam.haddad.work@example.com', 'Yes', 'No', '8/3/25, 6:05 PM'])].join('\n') + '\n'
const phoneCsv = [line(['Extension', 'Number', 'Type']), line(['', ME.phone, 'Mobile'])].join('\n') + '\n'
const waCsv = [line(['Number', 'Extension', 'Is_WhatsApp_Number']), line([ME.phone, '', 'Yes'])].join('\n') + '\n'

const SKILLS = ['Product Strategy', 'Roadmapping', 'Workshop Facilitation', 'User Research', 'Stakeholder Management', 'Agile Coaching', 'Product Management']
const endC = shuffle(conns.filter((c) => c.hasUrl))
const endRecv = endC.slice(0, 7).map((c, i) => [fmtEnd(randTime(ms(2024, 1, 1), ms(2026, 10, 1))), SKILLS[i % SKILLS.length], c.first, c.last, c.url.replace('https://', ''), 'ACCEPTED'])
const endGiven = endC.slice(7, 13).map((c, i) => [fmtEnd(randTime(ms(2020, 1, 1), ms(2025, 6, 1))), SKILLS[(i + 2) % SKILLS.length], c.first, c.last, c.url.replace('https://', ''), 'ACCEPTED'])
const endRecvCsv = [line(['Endorsement Date', 'Skill Name', 'Endorser First Name', 'Endorser Last Name', 'Endorser Public Url', 'Endorsement Status']), ...endRecv.map((r) => line(r))].join('\n') + '\n'
const endGivenCsv = [line(['Endorsement Date', 'Skill Name', 'Endorsee First Name', 'Endorsee Last Name', 'Endorsee Public Url', 'Endorsement Status']), ...endGiven.map((r) => line(r))].join('\n') + '\n'

const noteC = endC.slice(13, 16)
const noteTexts = ['Met at the product meetup. Interested in a roadmap workshop in Q1.', 'Intro from a mutual friend. Follow up after Eid.', 'Runs a 40-person product org. Good fit for coaching.']
const notesCsv = [line(['Connection First Name', 'Connection Last Name', 'Connection Profile URL', 'Note', 'Created On', 'Edited On']),
  ...noteC.map((c, i) => line([c.first, c.last, c.url, noteTexts[i], fmtMsg(ms(2026, 2 + i, 8 + i, 10, 15, 0)), fmtMsg(ms(2026, 2 + i, 8 + i, 10, 15, 0))]))].join('\n') + '\n'

// ---------- write ----------
rmSync(outDir, { recursive: true, force: true })
rmSync(zipPath, { force: true })
mkdirSync(outDir, { recursive: true })
const files = {
  'Connections.csv': connCsv, 'messages.csv': msgCsv, 'Invitations.csv': invCsv, 'Profile.csv': profileCsv,
  'Email Addresses.csv': emailCsv, 'PhoneNumbers.csv': phoneCsv, 'Whatsapp Phone Numbers.csv': waCsv,
  'Endorsement_Received_Info.csv': endRecvCsv, 'Endorsement_Given_Info.csv': endGivenCsv, 'Notes.csv': notesCsv,
}
for (const [name, text] of Object.entries(files)) writeFileSync(join(outDir, name), text)
execFileSync('zip', ['-qr', zipPath, '.', '-x', '.*'], { cwd: outDir })
const convCount = new Set(rows.map((r) => r.cells[0])).size
console.log(`Wrote ${outDir}\n  ${conns.length} connections, ${convCount} conversations, ${rows.length} messages, ${invRows.length} invitations\nWrote ${zipPath}`)
