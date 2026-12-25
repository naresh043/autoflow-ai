const { getGoogle } = require('./googleClient');
const { getStore, saveStore } = require('../data/store');
const { getAuthenticatedClient } = require('./oauthService');

const SANDBOX_INCOMING_EMAILS = [
  {
    sourceMessageId: 'sandbox_live_interview_1',
    fromName: 'Ananya Sharma · Google Cloud Recruiting',
    fromEmail: 'ananya.sharma@gcloud-careers.example',
    subject: 'Interview Scheduled: Backend Engineering Technical Round',
    snippet: 'Hi Alex, your 45-minute technical interview is confirmed for tomorrow at 3:00 PM via Google Meet.',
    body: 'Hi Alex,\n\nWe are excited to invite you to the Backend Engineering technical round tomorrow at 3:00 PM.\nDuration: 45 minutes\nMeeting Link: https://meet.google.com/afw-cloud-r1\nPlease prepare to discuss distributed APIs, Node.js, and OAuth security.\n\nBest,\nAnanya Sharma',
  },
  {
    sourceMessageId: 'sandbox_live_task_1',
    fromName: 'DevOps Platform Alerts',
    fromEmail: 'security@acme-cloud.example',
    subject: 'Action required: Rotate staging API key before deadline',
    snippet: 'Please rotate the staging webhook signing key and confirm completion in 2 days.',
    body: 'Hello Alex,\n\nAction required: Your staging webhook signing key expires in 2 days. Please review connected webhooks, generate a new key, and submit confirmation before Friday.\n\nRegards,\nDevOps Security Team',
  },
  {
    sourceMessageId: 'sandbox_live_interview_2',
    fromName: 'Daniel Park · Vercel Talent',
    fromEmail: 'daniel.park@vercel-talent.example',
    subject: 'Panel Interview Invitation — Solutions Architect',
    snippet: 'Would you be available in 2 days at 5:30 PM for a 60-minute panel round on Zoom?',
    body: 'Hi Alex,\n\nThanks for your great take-home submission! We would like to schedule your Panel Interview in 2 days at 5:30 PM for 60 minutes.\nZoom Link: https://zoom.us/j/5544332211\n\nPlease confirm if that slot works.\n\nBest,\nDaniel Park',
  },
  {
    sourceMessageId: 'sandbox_live_task_2',
    fromName: 'Legal Ops · Notion Enterprise',
    fromEmail: 'legal@notion-ops.example',
    subject: 'Please review & sign updated DPA addendum',
    snippet: 'Could you review the attached DPA addendum and return a signed copy by next Monday?',
    body: 'Hi Alex,\n\nPlease review our updated Data Processing Addendum (DPA) and complete your signature within 3 days so we can finalize the annual renewal.\n\nThank you,\nLegal Ops',
  },
];

function decodeBase64Url(data) {
  if (!data) return '';
  const normalized = data.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(normalized, 'base64').toString('utf8');
}

function extractBodyFromPayload(payload) {
  if (!payload) return '';
  if (payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  if (Array.isArray(payload.parts)) {
    const plain = payload.parts.find((p) => p.mimeType === 'text/plain');
    if (plain?.body?.data) return decodeBase64Url(plain.body.data);
    for (const part of payload.parts) {
      const nested = extractBodyFromPayload(part);
      if (nested) return nested;
    }
  }
  return '';
}

function parseFromHeader(fromHeader) {
  const raw = String(fromHeader || 'Unknown Sender');
  const match = raw.match(/^(.*?)\s*<([^>]+)>$/);
  if (match) {
    return {
      fromName: match[1].replace(/^"|"$/g, '').trim() || match[2].trim(),
      fromEmail: match[2].trim(),
    };
  }
  return { fromName: raw.trim(), fromEmail: raw.trim() };
}

function getHeader(headers, name) {
  const found = (headers || []).find((h) => String(h.name).toLowerCase() === name.toLowerCase());
  return found ? found.value : '';
}

async function fetchNewMessages(account, maxResults = 10) {
  const auth = getAuthenticatedClient(account);
  if (auth) {
    const google = getGoogle();
    const gmail = google.gmail({ version: 'v1', auth });
    const listRes = await gmail.users.messages.list({
      userId: 'me',
      q: 'in:inbox is:unread',
      maxResults,
    });
    const messageRefs = listRes.data.messages || [];
    const fetched = [];

    for (const ref of messageRefs) {
      const detail = await gmail.users.messages.get({
        userId: 'me',
        id: ref.id,
        format: 'full',
      });
      const msg = detail.data;
      const headers = msg.payload?.headers || [];
      const { fromName, fromEmail } = parseFromHeader(getHeader(headers, 'From'));
      const subject = getHeader(headers, 'Subject') || '(No Subject)';
      const dateStr = getHeader(headers, 'Date');
      const body = extractBodyFromPayload(msg.payload) || msg.snippet || '';

      fetched.push({
        sourceMessageId: msg.id,
        threadId: msg.threadId,
        fromName,
        fromEmail,
        subject,
        snippet: msg.snippet || body.slice(0, 140),
        body: body.slice(0, 6000),
        receivedAt: dateStr ? new Date(dateStr).toISOString() : new Date().toISOString(),
        mode: 'live',
      });
    }
    return fetched;
  }

  // Sandbox fallback: pull the next unseen simulated inbox email
  const store = getStore();
  const cursor = store.meta.sandboxInboxCursor || 0;
  const candidate = SANDBOX_INCOMING_EMAILS[cursor % SANDBOX_INCOMING_EMAILS.length];
  const uniqueSuffix = Math.floor(cursor / SANDBOX_INCOMING_EMAILS.length);
  store.meta.sandboxInboxCursor = cursor + 1;
  saveStore();

  const sourceMessageId = uniqueSuffix === 0 ? candidate.sourceMessageId : `${candidate.sourceMessageId}_r${uniqueSuffix}`;
  return [
    {
      ...candidate,
      sourceMessageId,
      receivedAt: new Date().toISOString(),
      mode: 'sandbox',
    },
  ];
}

async function createGmailDraft(account, { to, subject, body }) {
  const auth = getAuthenticatedClient(account);
  if (!auth) return { draftId: null, syncedToGoogle: false };

  const google = getGoogle();
  const gmail = google.gmail({ version: 'v1', auth });
  const rawMessage = [
    `To: ${to}`,
    `Subject: Re: ${subject}`,
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    body,
  ].join('\r\n');

  const encoded = Buffer.from(rawMessage)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const res = await gmail.users.drafts.create({
    userId: 'me',
    requestBody: {
      message: { raw: encoded },
    },
  });

  return { draftId: res.data.id || null, syncedToGoogle: true };
}

module.exports = {
  fetchNewMessages,
  createGmailDraft,
};
