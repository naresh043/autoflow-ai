const { config } = require('../config/config');

function extractMeetingLink(text) {
  const match = text.match(/https?:\/\/(?:meet\.google\.com|zoom\.us|teams\.microsoft\.com)[^\s)]+/i);
  return match ? match[0] : '';
}

function parseInterviewStartTime(text) {
  const lower = text.toLowerCase();
  const base = new Date();
  let daysOffset = 1;

  if (lower.includes('today')) daysOffset = 0;
  else if (lower.includes('tomorrow')) daysOffset = 1;
  else if (lower.includes('in 2 days')) daysOffset = 2;
  else if (lower.includes('in 3 days')) daysOffset = 3;
  else {
    const inDaysMatch = lower.match(/in\s+(\d+)\s+days?/);
    if (inDaysMatch) daysOffset = Math.min(14, Number(inDaysMatch[1]));
    else {
      const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
      for (let i = 0; i < weekdays.length; i++) {
        if (lower.includes(weekdays[i])) {
          const diff = (i - base.getDay() + 7) % 7 || 7;
          daysOffset = diff;
          break;
        }
      }
    }
  }

  let hour = 11;
  let minute = 0;
  const timeMatch = text.match(/\b(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*(am|pm)\b/i);
  if (timeMatch) {
    hour = Number(timeMatch[1]);
    minute = Number(timeMatch[2] || 0);
    const meridiem = timeMatch[3].toLowerCase();
    if (meridiem === 'pm' && hour !== 12) hour += 12;
    if (meridiem === 'am' && hour === 12) hour = 0;
  }

  const start = new Date(base);
  start.setDate(start.getDate() + daysOffset);
  start.setHours(hour, minute, 0, 0);
  if (start.getTime() < Date.now()) {
    start.setDate(start.getDate() + 1);
  }

  const durationMatch = text.match(/\b(30|45|60|90)\s*(?:min|minute|minutes)\b/i);
  const durationMinutes = durationMatch ? Number(durationMatch[1]) : 60;
  const end = new Date(start.getTime() + durationMinutes * 60 * 1000);

  return { startTime: start.toISOString(), endTime: end.toISOString(), durationMinutes };
}

function buildDraftReply({ fromName, category, tone, subject }) {
  const senderFirst = String(fromName || 'there').split(/[\s·@]/)[0].trim() || 'there';

  const toneClose =
    tone === 'Formal'
      ? 'Kind regards,\nAlex Mercer'
      : tone === 'Friendly'
      ? 'Cheers,\nAlex'
      : 'Best,\nAlex';

  if (category === 'interview') {
    if (tone === 'Formal') {
      return `Dear ${senderFirst},\n\nThank you for your message regarding "${subject}". I would like to confirm my availability for the scheduled interview slot and look forward to our conversation.\n\n${toneClose}`;
    }
    return `Hi ${senderFirst},\n\nThanks for the interview invite! I've added this to my calendar with reminders and confirm my availability. Looking forward to speaking with the team.\n\n${toneClose}`;
  }

  if (category === 'action_task') {
    return `Hi ${senderFirst},\n\nThanks for sending this over. I've reviewed "${subject}" and added it to my task list so I can follow up promptly.\n\n${toneClose}`;
  }

  if (category === 'newsletter') return null;

  return `Hi ${senderFirst},\n\nThank you for reaching out regarding "${subject}". I've received your email and will get back to you shortly.\n\n${toneClose}`;
}

function ruleBasedAnalyze(email, settings) {
  const fullText = `${email.subject || ''}\n${email.body || email.snippet || ''}`;
  const lower = fullText.toLowerCase();

  const isInterview = /\b(interview|technical round|system design|hiring manager|panel round|coding round|screening call)\b/i.test(lower);
  const isNewsletter = /\b(unsubscribe|weekly digest|newsletter|edition #|view in browser)\b/i.test(lower);
  const isActionTask = /\b(action required|please send|please upload|please review|submit by|deadline|due in|approve|complete the assessment|verify your|follow up|reminder to)\b/i.test(lower);
  const isUrgent = /\b(urgent|asap|immediately|critical|payout|certificate rotation|security alert|overdue)\b/i.test(lower);

  let category = 'general';
  let urgency = 'low';
  let confidence = 0.78;
  const labels = [];
  let interview = null;
  let task = null;

  if (isInterview) {
    category = 'interview';
    urgency = 'high';
    confidence = 0.94;
    labels.push('Interview', 'Scheduled');
    const timing = parseInterviewStartTime(fullText);
    const meetingLink = extractMeetingLink(fullText);
    interview = {
      title: `Interview: ${email.subject.replace(/\s+/g, ' ').slice(0, 72)}`,
      startTime: timing.startTime,
      endTime: timing.endTime,
      location: meetingLink || 'See email details',
      description: `Auto-scheduled from email by ${email.fromName || email.fromEmail}.\nSubject: ${email.subject}`,
      reminders: [
        { method: 'email', minutes: settings.defaultEmailReminderMinutes ?? 1440 },
        { method: 'popup', minutes: settings.defaultPopupReminderMinutes ?? 30 },
      ],
    };
    task = {
      title: `Confirm interview & prepare: ${email.subject.slice(0, 60)}`,
      notes: `Reply to ${email.fromEmail} and review interview details.${meetingLink ? ` Link: ${meetingLink}` : ''}`,
      priority: 'high',
      dueDate: new Date(new Date(timing.startTime).getTime() - 4 * 3600 * 1000).toISOString(),
    };
  } else if (isNewsletter) {
    category = 'newsletter';
    urgency = 'low';
    confidence = 0.92;
    labels.push('Digest');
  } else if (isActionTask || isUrgent) {
    category = isUrgent && !isActionTask ? 'urgent' : 'action_task';
    urgency = isUrgent ? 'high' : 'medium';
    confidence = isUrgent ? 0.91 : 0.88;
    labels.push(category === 'urgent' ? 'Urgent' : 'Action Required');
    if (isUrgent && isActionTask) labels.push('Urgent');
    task = {
      title: email.subject.replace(/^(action required:|re:|fwd:)\s*/i, '').trim().slice(0, 80),
      notes: `Extracted from ${email.fromName || email.fromEmail}: ${(email.snippet || email.body || '').slice(0, 180)}`,
      priority: isUrgent ? 'high' : 'medium',
      dueDate: new Date(Date.now() + (isUrgent ? 24 : 48) * 3600 * 1000).toISOString(),
    };
  } else {
    labels.push('Inbox');
  }

  const cleanSnippet = (email.body || email.snippet || '')
    .replace(/\s+/g, ' ')
    .trim();
  const sentences = cleanSnippet.split(/(?<=[.!?])\s+/).filter((s) => s.length > 15);
  const summary = sentences.slice(0, 2).join(' ').slice(0, 220) || email.subject;

  const draftReply = buildDraftReply({
    fromName: email.fromName,
    category,
    tone: settings.aiTone || 'Concise',
    subject: email.subject,
  });

  return {
    category,
    urgency,
    confidence,
    summary,
    labels,
    interview,
    task,
    draftReply,
    engine: 'rule-based-fallback',
  };
}

async function analyzeWithGemini(email, settings) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.ai.model)}:generateContent?key=${encodeURIComponent(config.ai.apiKey)}`;
  const prompt = [
    'You are AutoFlow AI, an enterprise Gmail automation assistant.',
    'Analyze the incoming email and return ONLY valid JSON with these keys:',
    '{',
    '  "category": "interview" | "action_task" | "urgent" | "newsletter" | "general",',
    '  "urgency": "high" | "medium" | "low",',
    '  "confidence": number between 0 and 1,',
    '  "summary": "1-2 sentence concise summary",',
    '  "labels": string[],',
    '  "interview": null | { "title": string, "startTime": ISO8601 string, "endTime": ISO8601 string, "location": string, "description": string },',
    '  "task": null | { "title": string, "notes": string, "priority": "high"|"medium"|"low", "dueDate": ISO8601 string },',
    `  "draftReply": null | string (use tone: ${settings.aiTone || 'Concise'})`,
    '}',
    `Current UTC time: ${new Date().toISOString()}`,
    `From: ${email.fromName || ''} <${email.fromEmail || ''}>`,
    `Subject: ${email.subject || ''}`,
    `Body:\n${(email.body || email.snippet || '').slice(0, 4000)}`,
  ].join('\n');

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini API HTTP ${response.status}`);
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('Empty Gemini response');

  const parsed = JSON.parse(rawText);
  if (parsed.interview && !parsed.interview.reminders) {
    parsed.interview.reminders = [
      { method: 'email', minutes: settings.defaultEmailReminderMinutes ?? 1440 },
      { method: 'popup', minutes: settings.defaultPopupReminderMinutes ?? 30 },
    ];
  }
  return {
    category: parsed.category || 'general',
    urgency: parsed.urgency || 'low',
    confidence: Number(parsed.confidence) || 0.85,
    summary: parsed.summary || email.subject,
    labels: Array.isArray(parsed.labels) ? parsed.labels : ['Inbox'],
    interview: parsed.interview || null,
    task: parsed.task || null,
    draftReply: parsed.draftReply ?? null,
    engine: `gemini:${config.ai.model}`,
  };
}

async function analyzeEmail(email, settings = {}) {
  if (config.ai.isConfigured) {
    try {
      return await analyzeWithGemini(email, settings);
    } catch (err) {
      console.warn('[AutoFlow AI] Gemini call failed, using fallback analyzer:', err.message);
    }
  }
  return ruleBasedAnalyze(email, settings);
}

module.exports = { analyzeEmail };
