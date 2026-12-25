const { getStore, saveStore, generateId } = require('../data/store');
const { getPrimaryGoogleAccount } = require('./oauthService');
const { fetchNewMessages, createGmailDraft } = require('./gmailService');
const { analyzeEmail } = require('./aiEngine');
const { createCalendarEventWithReminders } = require('./calendarService');
const { createTodoTask } = require('./tasksService');

let syncTimer = null;
let isSyncRunning = false;

function findMatchingWorkflow(workflows, email, analysis) {
  const haystack = `${email.subject} ${email.body} ${email.fromEmail}`.toLowerCase();
  const activeWorkflows = workflows.filter((w) => w.active);

  if (analysis.category === 'interview') {
    const wf = activeWorkflows.find((w) => w.id === 'wf_interview_scheduler' || w.actions?.includes('calendar_event'));
    if (wf) return wf;
  }
  if (analysis.category === 'action_task') {
    const wf = activeWorkflows.find((w) => w.id === 'wf_action_todo' || w.actions?.includes('create_task'));
    if (wf) return wf;
  }

  for (const wf of activeWorkflows) {
    const keywords = String(wf.triggerValue || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (keywords.some((kw) => haystack.includes(kw))) {
      return wf;
    }
  }

  return activeWorkflows[0] || null;
}

async function runInboxSync(accountId = null) {
  if (isSyncRunning) {
    return { skipped: true, reason: 'Sync already in progress', processed: [] };
  }

  isSyncRunning = true;
  try {
    const store = getStore();
    const account = accountId
      ? store.connectedAccounts.find((a) => a.id === accountId)
      : getPrimaryGoogleAccount();

    const mode = account?.mode === 'live' ? 'live' : 'sandbox';
    const incoming = await fetchNewMessages(account, 8);
    const processed = [];
    let eventsCreated = 0;
    let tasksCreated = 0;
    let draftsCreated = 0;

    for (const raw of incoming) {
      const exists = store.emails.find((e) => e.sourceMessageId === raw.sourceMessageId);
      if (exists) continue;

      const emailId = generateId('msg');
      const analysis = await analyzeEmail(raw, store.settings);
      const matchedWorkflow = findMatchingWorkflow(store.workflows, raw, analysis);

      let linkedEventId = null;
      let linkedTaskId = null;
      const actionParts = [];

      if (analysis.interview && store.settings.autoScheduleInterviews) {
        const evt = await createCalendarEventWithReminders(account, {
          ...analysis.interview,
          sourceEmailId: emailId,
          organizer: raw.fromEmail,
          category: 'interview',
        });
        linkedEventId = evt.id;
        eventsCreated += 1;
        actionParts.push('Scheduled Calendar + Reminders');
      }

      if (analysis.task && store.settings.autoExtractTasks) {
        const task = await createTodoTask(account, {
          ...analysis.task,
          sourceEmailId: emailId,
        });
        linkedTaskId = task.id;
        tasksCreated += 1;
        actionParts.push('Added to To-Do');
      }

      if (analysis.draftReply && account?.mode === 'live') {
        const draftRes = await createGmailDraft(account, {
          to: raw.fromEmail,
          subject: raw.subject,
          body: analysis.draftReply,
        });
        if (draftRes.syncedToGoogle) {
          draftsCreated += 1;
          actionParts.push('Gmail Draft Saved');
        }
      } else if (analysis.draftReply) {
        draftsCreated += 1;
        if (!actionParts.length) actionParts.push('Draft Created');
      }

      const emailRecord = {
        id: emailId,
        sourceMessageId: raw.sourceMessageId,
        accountEmail: account?.email || 'alex@autoflow.ai',
        fromName: raw.fromName,
        fromEmail: raw.fromEmail,
        subject: raw.subject,
        snippet: raw.snippet,
        body: raw.body,
        receivedAt: raw.receivedAt,
        processedAt: new Date().toISOString(),
        category: analysis.category,
        urgency: analysis.urgency,
        confidence: analysis.confidence,
        summary: analysis.summary,
        labels: analysis.labels,
        actionTaken: actionParts.join(' · ') || 'Summarized & Labeled',
        draftReply: analysis.draftReply,
        linkedEventId,
        linkedTaskId,
        workflowId: matchedWorkflow?.id || null,
        isRead: false,
      };

      store.emails.unshift(emailRecord);
      store.meta.totalProcessedAllTime = (store.meta.totalProcessedAllTime || 0) + 1;

      if (matchedWorkflow) {
        matchedWorkflow.executionCount = (matchedWorkflow.executionCount || 0) + 1;
        matchedWorkflow.lastRunAt = new Date().toISOString();
      }

      store.logs.unshift({
        id: generateId('log'),
        timestamp: new Date().toISOString(),
        workflowId: matchedWorkflow?.id || 'wf_auto_triage',
        workflowName: matchedWorkflow?.name || 'AutoFlow AI Pipeline',
        sourceSender: raw.fromEmail,
        subject: raw.subject,
        actionOutput: `${emailRecord.actionTaken} (${analysis.engine})`,
        confidence: analysis.confidence,
        status: 'Success',
        error: null,
      });

      processed.push(emailRecord);
    }

    const now = new Date().toISOString();
    store.meta.lastSyncAt = now;
    if (account) account.lastSyncAt = now;
    saveStore();

    return {
      skipped: false,
      mode,
      processedCount: processed.length,
      eventsCreated,
      tasksCreated,
      draftsCreated,
      syncedAt: now,
      processed,
    };
  } catch (err) {
    const store = getStore();
    store.logs.unshift({
      id: generateId('log'),
      timestamp: new Date().toISOString(),
      workflowId: 'system_sync',
      workflowName: 'Inbox Sync Worker',
      sourceSender: 'system',
      subject: 'Automated Gmail sync failed',
      actionOutput: 'Sync aborted with error',
      confidence: 0,
      status: 'Failed',
      error: err.message,
    });
    saveStore();
    throw err;
  } finally {
    isSyncRunning = false;
  }
}

function restartAutoSyncScheduler() {
  if (syncTimer) {
    clearInterval(syncTimer);
    syncTimer = null;
  }
  const store = getStore();
  if (!store.settings.autoSyncEnabled) return;
  const intervalMinutes = Math.max(1, Number(store.settings.autoSyncIntervalMinutes) || 5);
  syncTimer = setInterval(() => {
    runInboxSync().catch((err) => {
      console.warn('[AutoFlow Worker] Scheduled sync failed:', err.message);
    });
  }, intervalMinutes * 60 * 1000);
  if (typeof syncTimer.unref === 'function') syncTimer.unref();
}

module.exports = {
  runInboxSync,
  restartAutoSyncScheduler,
};
