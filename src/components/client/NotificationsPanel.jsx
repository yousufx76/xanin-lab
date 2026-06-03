import { useEffect, useState } from 'react';
import {
  collection, onSnapshot, orderBy, query, doc, updateDoc, writeBatch,
} from 'firebase/firestore';
import { db } from '../../firebase';
import { Bell, FileDown, CheckCheck, X, ChevronRight } from 'lucide-react';
import { NOTIF_LABELS } from '../../utils/sendNotification';

export default function NotificationsPanel({ clientId, onClose }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!clientId) return;
    const q = query(
      collection(db, 'clients', clientId, 'notifications'),
      orderBy('createdAt', 'desc')
    );
    const unsub = onSnapshot(q, (snap) => {
      setNotifications(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, [clientId]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  async function markRead(notifId) {
    await updateDoc(doc(db, 'clients', clientId, 'notifications', notifId), { read: true });
  }

  async function markAllRead() {
    const batch = writeBatch(db);
    notifications.filter((n) => !n.read).forEach((n) => {
      batch.update(doc(db, 'clients', clientId, 'notifications', n.id), { read: true });
    });
    await batch.commit();
  }

  function getTypeColor(type) {
    const map = {
      project_approved: 'text-green-500 bg-green-50 dark:bg-green-950/30',
      progress_updated: 'text-blue-500 bg-blue-50 dark:bg-blue-950/30',
      project_complete: 'text-purple-500 bg-purple-50 dark:bg-purple-950/30',
      project_delivered: 'text-indigo-500 bg-indigo-50 dark:bg-indigo-950/30',
      project_cancelled: 'text-red-500 bg-red-50 dark:bg-red-950/30',
      review_requested: 'text-yellow-500 bg-yellow-50 dark:bg-yellow-950/30',
      guard_activated: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-950/30',
      custom: 'text-lab-accent bg-indigo-50 dark:bg-indigo-950/30',
    };
    return map[type] || 'text-lab-muted bg-lab-bg dark:bg-lab-dark-bg';
  }

  function formatTime(ts) {
    if (!ts) return '';
    const date = ts.toDate ? ts.toDate() : new Date(ts);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000);
    if (diff < 60) return 'just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-lab-border dark:border-lab-dark-border">
        <div className="relative">
          <Bell size={18} className="text-lab-text dark:text-lab-dark-text" />
          {unreadCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 rounded-full text-white text-[10px] flex items-center justify-center font-bold">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </div>
        <h2 className="text-sm font-semibold text-lab-text dark:text-lab-dark-text flex-1">
          Notifications
        </h2>
        {unreadCount > 0 && (
          <button onClick={markAllRead}
            className="flex items-center gap-1 text-xs text-lab-muted hover:text-lab-accent transition">
            <CheckCheck size={13} />
            Mark all read
          </button>
        )}
        {onClose && (
          <button onClick={onClose}
            className="p-1 rounded-lg hover:bg-lab-border dark:hover:bg-lab-dark-border transition">
            <X size={15} className="text-lab-muted" />
          </button>
        )}
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto divide-y divide-lab-border dark:divide-lab-dark-border">
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="w-5 h-5 border-2 border-lab-accent border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {!loading && notifications.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Bell size={32} className="text-lab-border dark:text-lab-dark-border" />
            <p className="text-sm text-lab-muted">No notifications yet</p>
          </div>
        )}

        {!loading && notifications.map((notif) => (
          <div key={notif.id}
            onClick={() => !notif.read && markRead(notif.id)}
            className={`px-5 py-4 transition cursor-pointer hover:bg-lab-bg dark:hover:bg-lab-dark-bg ${
              !notif.read ? 'bg-indigo-50/40 dark:bg-indigo-950/10' : ''
            }`}>
            <div className="flex items-start gap-3">
              <div className="mt-1.5 shrink-0">
                {!notif.read
                  ? <span className="w-2 h-2 rounded-full bg-lab-accent block" />
                  : <span className="w-2 h-2 rounded-full bg-transparent block" />
                }
              </div>
              <div className="flex-1 min-w-0">
                <span className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full mb-1.5 ${getTypeColor(notif.type)}`}>
                  {NOTIF_LABELS[notif.type] || notif.type}
                </span>
                <p className="text-sm text-lab-text dark:text-lab-dark-text leading-relaxed">
                  {notif.message}
                </p>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="text-xs text-lab-muted">Sent by {notif.senderName}</span>
                  <span className="text-xs text-lab-muted">· {formatTime(notif.createdAt)}</span>
                </div>
                {notif.docUrl && (
                  <a href={notif.docUrl} target="_blank" rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 mt-2.5 text-xs font-medium text-lab-accent hover:opacity-80 transition border border-lab-accent/30 rounded-lg px-3 py-1.5">
                    <FileDown size={13} />
                    {notif.docTitle || 'Download Document'}
                  </a>
                )}
              </div>
              <ChevronRight size={14} className="text-lab-border dark:text-lab-dark-border shrink-0 mt-1" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}