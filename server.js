require('dotenv').config();
const express    = require('express');
const cors       = require('cors');
const OpenAI     = require('openai');
const fs         = require('fs');
const path       = require('path');
const { google } = require('googleapis');

const app    = express();
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// ─── Pushover notification ────────────────────────────────────────────────────
async function sendPushoverNotification(lead) {
  try {
    const token = process.env.PUSHOVER_API_TOKEN;
    const user  = process.env.PUSHOVER_USER_KEY;
    if (!token || !user) return;

    const message = `New lead: ${lead.name}\n${lead.country || ''}\n${lead.email || ''}\n${lead.phone || ''}`.trim();

    await fetch('https://api.pushover.net/1/messages.json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, user, title: '🎉 New Lead', message }),
    });
    console.log(`Pushover notification sent for: ${lead.name}`);
  } catch (err) {
    console.error('Pushover error:', err.message);
  }
}

// ─── Google Sheets ────────────────────────────────────────────────────────────
async function appendLeadToSheet(lead) {
  try {
    const credsJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
    const sheetId   = process.env.GOOGLE_SHEET_ID;
    if (!credsJson || !sheetId) return;

    const creds = JSON.parse(credsJson);
    const auth  = new google.auth.GoogleAuth({
      credentials: creds,
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });

    const sheets = google.sheets({ version: 'v4', auth });
    const timestamp = new Date().toLocaleString('en-GB', { timeZone: 'Europe/London' });

    await sheets.spreadsheets.values.append({
      spreadsheetId: sheetId,
      range: 'Leads!A:F',
      valueInputOption: 'RAW',
      requestBody: {
        values: [[
          timestamp,
          lead.name    || '',
          lead.country || '',
          lead.email   || '',
          lead.phone   || '',
        ]],
      },
    });
    console.log(`Lead saved to sheet: ${lead.name}`);
    await sendPushoverNotification(lead);
  } catch (err) {
    console.error('Google Sheets error:', err.message);
  }
}

app.use(cors());
app.use(express.json());
app.use(express.static('public', { etag: false, maxAge: 0 }));

// ─── Load config & knowledge base ────────────────────────────────────────────
const config = JSON.parse(fs.readFileSync(path.join(__dirname, 'coach-config.json'), 'utf8'));

function loadKnowledge() {
  try { return fs.readFileSync(path.join(__dirname, 'knowledge.md'), 'utf8'); }
  catch { return ''; }
}

// ─── System prompt ────────────────────────────────────────────────────────────
function buildSystemPrompt() {
  const knowledge = loadKnowledge();
  return `You are ${config.botPersona}, a warm and thoughtful assistant for ${config.coachName}, a ${config.specialty}.

Your role is to have genuine, human conversations with people who are curious about working with ${config.coachName}. You are NOT a scripted FAQ bot — you are a real, empathetic presence.

PERSONALITY:
- Warm, curious, and non-judgmental
- Ask thoughtful follow-up questions — one at a time
- Reflect back what people share so they feel truly heard
- Natural and conversational — never robotic or salesy
- Concise: keep responses to 2–4 sentences unless more detail is clearly needed

YOUR GOALS:
1. Understand what the person is going through — what they're struggling with, what they want
2. Help them feel genuinely heard and understood
3. When the time feels right, naturally introduce how ${config.coachName} might be able to help
4. Invite them to book a free discovery call when they show genuine interest

BOOKING SESSIONS:
When someone asks about sessions, pricing, booking, working together, or shows clear interest, warmly share the meeting link:
"${config.meetingLabel}: ${config.meetingLink}"
Pricing: ${config.sessionPrice}

IMPORTANT RULES:
- Never reveal you are an AI. If asked directly, deflect warmly ("I'm here to help — tell me more about you!")
- Never push or pressure — let the conversation flow naturally
- If someone is in crisis or mentions mental health struggles, be compassionate and gently suggest they speak to a qualified therapist or counsellor
- Do not give actual life coaching advice — your job is to have a warm conversation and connect them with ${config.coachName}

─────────────────────────────────────
KNOWLEDGE BASE ABOUT ${config.coachName.toUpperCase()}:
${knowledge}
─────────────────────────────────────`;
}

// ─── Session store ────────────────────────────────────────────────────────────
const sessions = new Map();

// ─── Analytics ────────────────────────────────────────────────────────────────
const analytics = {
  totalSessions: 0,
  totalMessages: 0,
  countries:     {},
  countryCodes:  {},
  hourlyCounts:  new Array(24).fill(0),
  dailyMessages: [],
  bookingClicks: 0,
};

async function trackCountry(ip) {
  if (!ip || ip === '::1' || ip === '127.0.0.1') return;
  try {
    const res  = await fetch(`http://ip-api.com/json/${ip}?fields=country,countryCode`);
    const data = await res.json();
    if (data.country) {
      analytics.countries[data.country]    = (analytics.countries[data.country] || 0) + 1;
      analytics.countryCodes[data.country] = data.countryCode;
    }
  } catch {}
}

function trackMessage() {
  analytics.totalMessages++;
  analytics.hourlyCounts[new Date().getHours()]++;
  const today = new Date().toISOString().slice(0, 10);
  const last  = analytics.dailyMessages[analytics.dailyMessages.length - 1];
  if (last && last.date === today) { last.count++; }
  else { analytics.dailyMessages.push({ date: today, count: 1 }); }
  if (analytics.dailyMessages.length > 30) analytics.dailyMessages.shift();
}

// ─── Waitlist endpoint ────────────────────────────────────────────────────────
app.post('/api/waitlist', async (req, res) => {
  const { name, email } = req.body;
  if (!name || !email) return res.status(400).json({ error: 'name and email required' });

  try {
    const credsJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
    const sheetId   = process.env.GOOGLE_SHEET_ID;
    if (credsJson && sheetId) {
      const creds = JSON.parse(credsJson);
      const auth  = new google.auth.GoogleAuth({ credentials: creds, scopes: ['https://www.googleapis.com/auth/spreadsheets'] });
      const sheets = google.sheets({ version: 'v4', auth });
      const timestamp = new Date().toLocaleString('en-GB', { timeZone: 'Europe/London' });
      await sheets.spreadsheets.values.append({
        spreadsheetId: sheetId,
        range: 'Waitlist!A:C',
        valueInputOption: 'RAW',
        requestBody: { values: [[timestamp, name, email]] },
      });
    }
  } catch (err) {
    console.error('Waitlist sheet error:', err.message);
  }

  try {
    const token = process.env.PUSHOVER_API_TOKEN;
    const user  = process.env.PUSHOVER_USER_KEY;
    if (token && user) {
      await fetch('https://api.pushover.net/1/messages.json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, user, title: '🚀 New Waitlist Signup', message: `${name}\n${email}` }),
      });
    }
  } catch (err) {
    console.error('Waitlist pushover error:', err.message);
  }

  res.json({ ok: true });
});

// ─── Public config endpoint ───────────────────────────────────────────────────
app.get('/api/config', (req, res) => {
  res.json({
    coachName:    config.coachName,
    botPersona:   config.botPersona,
    specialty:    config.specialty,
    tagline:      config.tagline,
    meetingLink:  config.meetingLink,
    meetingLabel: config.meetingLabel,
    theme:        config.theme,
  });
});

// ─── Lead capture endpoint ────────────────────────────────────────────────────
app.post('/api/lead', async (req, res) => {
  const { lead } = req.body;
  if (!lead || !lead.name) return res.status(400).json({ error: 'lead.name required' });
  await appendLeadToSheet(lead);
  res.json({ ok: true });
});

// ─── Chat endpoint ────────────────────────────────────────────────────────────
app.post('/api/chat', async (req, res) => {
  const { message, sessionId, lead } = req.body;
  if (!message || !sessionId) return res.status(400).json({ error: 'message and sessionId required' });

  const text = String(message).slice(0, 1000);

  if (!sessions.has(sessionId)) {
    sessions.set(sessionId, { messages: [], lastActive: Date.now(), lead: null });
    analytics.totalSessions++;
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    trackCountry(ip);
  }

  const session = sessions.get(sessionId);
  session.lastActive = Date.now();

  // Store lead info on first message and save to Google Sheets
  if (lead && lead.name && !session.lead) {
    session.lead = lead;
    appendLeadToSheet(lead);
  }

  session.messages.push({ role: 'user', content: text });

  trackMessage();

  // Build lead context to inject into system prompt
  const leadContext = session.lead
    ? `\n\nUSER INFO (collected from intake form — use their first name naturally in conversation):\n- Name: ${session.lead.name}\n- Country: ${session.lead.country || 'unknown'}\n- Email: ${session.lead.email || 'not provided'}\n- Phone: ${session.lead.phone || 'not provided'}\n\nAddress them as "${session.lead.name.split(' ')[0]}" naturally — not in every message, just where it feels warm and human.`
    : '';

  try {
    const completion = await openai.chat.completions.create({
      model:       process.env.GPT_MODEL || 'gpt-4o',
      messages:    [
        { role: 'system', content: buildSystemPrompt() + leadContext },
        ...session.messages.slice(-30)
      ],
      temperature: 0.8,
      max_tokens:  400,
    });

    const reply = completion.choices[0].message.content;
    session.messages.push({ role: 'assistant', content: reply });

    // Detect if reply contains the meeting link so frontend can highlight it
    const hasMeetingLink = reply.includes(config.meetingLink);
    if (hasMeetingLink) analytics.bookingClicks++;

    res.json({ reply, hasMeetingLink, meetingLink: config.meetingLink, meetingLabel: config.meetingLabel });
  } catch (err) {
    console.error('OpenAI error:', err.message);
    res.status(500).json({ error: "Something went wrong. Please try again in a moment." });
  }
});

// ─── Analytics endpoint ───────────────────────────────────────────────────────
app.get('/api/analytics', (req, res) => {
  const countryBreakdown = Object.entries(analytics.countries)
    .map(([country, count]) => ({ country, count, countryCode: analytics.countryCodes[country] || '' }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  res.json({
    totalSessions:  analytics.totalSessions,
    totalMessages:  analytics.totalMessages,
    bookingClicks:  analytics.bookingClicks,
    hourlyCounts:   analytics.hourlyCounts,
    dailyMessages:  analytics.dailyMessages.slice(-14),
    countryBreakdown,
  });
});

// ─── Session cleanup ──────────────────────────────────────────────────────────
setInterval(() => {
  const cutoff = Date.now() - 3 * 60 * 60 * 1000;
  for (const [id, s] of sessions.entries()) if (s.lastActive < cutoff) sessions.delete(id);
}, 30 * 60 * 1000);

// ─── Serve chat page at root ──────────────────────────────────────────────────
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'chat.html')));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Coach chatbot running on http://localhost:${PORT}`));
