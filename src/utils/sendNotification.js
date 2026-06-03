import { db } from '../firebase';
import {
  collection,
  addDoc,
  doc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';

const NOTIF_WEBHOOK = 'https://discord.com/api/webhooks/1507901640831926373/3oaK7ZqOfcC4374SLMbE9G2noJs6GY6GwaEGjvn3iRLErVGAplLdSUjx9xkdR2vH0z1Z';

// Notification type labels for Discord + client display
export const NOTIF_LABELS = {
  project_approved: '✅ Project Approved',
  progress_updated: '📊 Progress Updated',
  project_complete: '🎉 Project Complete',
  project_delivered: '📦 Project Delivered',
  project_cancelled: '❌ Project Cancelled',
  review_requested: '⭐ Review Requested',
  guard_activated: '🛡️ Guard Activated',
  custom: '💬 Custom Message',
};

// Pre-filled message templates
export const NOTIF_TEMPLATES = {
  project_approved: (projectTitle) =>
    `Great news! Your project "${projectTitle}" has been approved and is now in progress. We'll keep you updated as things move forward.`,
  progress_updated: (projectTitle, progress) =>
    `Your project "${projectTitle}" has been updated. Current progress is now at ${progress}%. Things are coming along nicely!`,
  project_complete: (projectTitle) =>
    `Your project "${projectTitle}" has been marked as complete on our end. Please check your project for the final deliverables.`,
  project_delivered: (projectTitle) =>
    `Your project "${projectTitle}" has been officially delivered! Thank you for trusting XANIN XZ. Download your files from the project page.`,
  project_cancelled: (projectTitle) =>
    `We regret to inform you that the project "${projectTitle}" has been cancelled. Please reach out if you have any questions.`,
  review_requested: (projectTitle) =>
    `We'd love to hear your feedback on "${projectTitle}"! Please take a moment to leave a review. It means a lot to us.`,
  guard_activated: (planName) =>
    `Your XANIN GUARD plan (${planName}) is now active! Your digital assets are protected. Check your dashboard for details.`,
  custom: () => '',
};

/**
 * Creates a pending notification visible to all admin/team members.
 * Called automatically when a status changes.
 */
export async function createPendingNotif({
  clientId,
  clientName,
  projectId,
  projectTitle,
  type,
  extraData = {}, // { progress, planName, etc. }
  createdBy, // sender name who triggered the action
}) {
  const message = NOTIF_TEMPLATES[type]
    ? NOTIF_TEMPLATES[type](projectTitle, extraData.progress || extraData.planName)
    : '';

  await addDoc(collection(db, 'pendingNotifs'), {
    clientId: clientId || "",
    clientName: clientName || "",
    projectId: projectId || "",
    projectTitle: projectTitle || "",
    type: type || "custom",
    message: message || "",
    docUrl: null,
    docTitle: null,
    createdBy: createdBy || "Admin",
    createdAt: serverTimestamp(),
  });
}

/**
 * Sends a notification to the client.
 * Writes to clients/{clientId}/notifications + clients/{clientId}/documents (if doc attached).
 * Deletes the pendingNotif.
 * Fires Discord webhook.
 */
export async function sendNotification({
  pendingNotifId,   // null if custom
  clientId,
  clientName,
  projectId,
  projectTitle,
  type,
  message,
  docUrl,
  docTitle,
  senderName,
}) {
  // Guard: clientId is required
  if (!clientId) {
    console.error('sendNotification: missing clientId');
    return;
  }

  // 1. Write to client notifications
  await addDoc(collection(db, 'clients', clientId, 'notifications'), {
    type,
    projectId,
    projectTitle,
    message,
    senderName,
    docUrl: docUrl || null,
    docTitle: docTitle || null,
    read: false,
    createdAt: serverTimestamp(),
  });

  // 2. If document attached, save to client documents library
  if (docUrl) {
    await addDoc(collection(db, 'clients', clientId, 'documents'), {
      title: docTitle || "Attached Document",
      docUrl,
      type,
      projectId,
      projectTitle,
      createdAt: serverTimestamp(),
    });
  }

  // 3. Delete the pending notif (clears for everyone)
  if (pendingNotifId) {
    try {
      await deleteDoc(doc(db, 'pendingNotifs', pendingNotifId));
    } catch (err) {
      console.error('Failed to delete pending notification:', err);
    }
  }

  // 4. Fire Discord webhook
  await fireNotifWebhook({
    senderName,
    clientName,
    type,
    message,
    projectTitle,
    docTitle,
  });
}

async function fireNotifWebhook({ senderName, clientName, type, message, projectTitle, docTitle }) {
  const label = NOTIF_LABELS[type] || type;
  const shortMessage = message.length > 200 ? message.slice(0, 200) + '...' : message;

  const payload = {
    embeds: [
      {
        title: `📨 Notification Sent — ${label}`,
        color: 0x6366f1,
        fields: [
          { name: 'Sent By', value: senderName, inline: true },
          { name: 'Client', value: clientName, inline: true },
          { name: 'Project', value: projectTitle || '—', inline: true },
          { name: 'Message', value: shortMessage },
          ...(docTitle ? [{ name: 'Document', value: docTitle, inline: true }] : []),
        ],
        timestamp: new Date().toISOString(),
        footer: { text: 'XANIN LAB — Notification System' },
      },
    ],
  };

  try {
    await fetch(NOTIF_WEBHOOK, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    console.error('Discord webhook failed:', err);
  }
}