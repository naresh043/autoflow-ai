const express = require('express');
const { getStore } = require('../data/store');

const router = express.Router();

function buildSeries(range, processedTotal) {
  const scale = Math.max(1, Math.round(processedTotal / 20));
  if (range === '30d') {
    const labels = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7'];
    const base = [180, 240, 215, 290, 275, 330, 360];
    return {
      total: base.reduce((acc, n) => acc + n, 0) + processedTotal * 12,
      subtitle: 'Emails processed over the last 30 days',
      points: labels.map((label, i) => ({
        label,
        emails: base[i] + scale * (i + 1) * 4,
        interviews: Math.round((base[i] + i * 20) * 0.08),
        tasks: Math.round((base[i] + i * 15) * 0.22),
      })),
    };
  }
  if (range === '90d') {
    const labels = ['Oct W1', 'Oct W3', 'Nov W1', 'Nov W3', 'Dec W1', 'Dec W2', 'Now'];
    const base = [520, 610, 580, 740, 810, 880, 960];
    return {
      total: base.reduce((acc, n) => acc + n, 0) + processedTotal * 25,
      subtitle: 'Emails processed over the last 90 days',
      points: labels.map((label, i) => ({
        label,
        emails: base[i] + scale * (i + 1) * 8,
        interviews: Math.round((base[i] + i * 40) * 0.07),
        tasks: Math.round((base[i] + i * 35) * 0.21),
      })),
    };
  }
  const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const base = [1650, 2120, 1890, 2560, 2380, 2790, 2847];
  return {
    total: base.reduce((acc, n) => acc + n, 0) + Math.max(0, storeDelta(processedTotal)),
    subtitle: 'Emails processed over the last 7 days',
    points: labels.map((label, i) => ({
      label,
      emails: i === labels.length - 1 ? base[i] + Math.max(0, processedTotal - 6) : base[i],
      interviews: Math.round(base[i] * 0.015) + (i === labels.length - 1 ? 2 : 0),
      tasks: Math.round(base[i] * 0.06),
    })),
  };
}

function storeDelta(processedTotal) {
  return processedTotal > 6 ? processedTotal - 6 : 0;
}

router.get('/metrics', (req, res) => {
  const store = getStore();
  const range = ['7d', '30d', '90d'].includes(req.query.range) ? req.query.range : '7d';

  const emailsProcessedToday = (store.meta.totalProcessedAllTime || store.emails.length);
  const activeWorkflows = store.workflows.filter((w) => w.active).length;
  // Per spec: Human Time Saved calculated at 2.5 minutes per automated item
  const timeSavedHours = Number(((emailsProcessedToday * 2.5) / 60).toFixed(1));
  const resolvedLogs = store.logs.filter((l) => l.status !== 'Pending');
  const successLogs = resolvedLogs.filter((l) => l.status === 'Success').length;
  const successRate =
    resolvedLogs.length > 0 ? Number(((successLogs / resolvedLogs.length) * 100).toFixed(1)) : 100;

  const series = buildSeries(range, store.emails.length);
  const upcomingInterviews = [...store.calendarEvents]
    .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
    .slice(0, 4);
  const pendingTasks = store.tasks.filter((t) => !t.completed).slice(0, 5);

  return res.json({
    range,
    kpis: {
      emailsProcessedToday,
      emailsDelta: '+14.2%',
      activeWorkflows,
      totalWorkflows: store.workflows.length,
      workflowsDelta: `+${Math.min(activeWorkflows, 3)} live`,
      timeSavedHours,
      timeSavedDelta: '+18.6%',
      successRate,
      successRateDelta: '+0.3%',
    },
    counts: {
      interviewsScheduled: store.calendarEvents.length,
      pendingTasks: store.tasks.filter((t) => !t.completed).length,
      completedTasks: store.tasks.filter((t) => t.completed).length,
      connectedAccounts: store.connectedAccounts.filter((a) => a.status === 'connected').length,
      unreadEmails: store.emails.filter((e) => !e.isRead).length,
    },
    activity: {
      total: series.total,
      subtitle: `${series.total.toLocaleString()} ${series.subtitle.toLowerCase()}`,
      points: series.points,
    },
    upcomingInterviews,
    pendingTasks,
    lastSyncAt: store.meta.lastSyncAt,
  });
});

module.exports = router;
