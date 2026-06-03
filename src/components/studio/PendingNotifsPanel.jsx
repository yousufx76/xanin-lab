import { useEffect, useState } from 'react';
import {
  collection,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import { db } from '../../firebase';
import { sendNotification, NOTIF_LABELS } from '../../utils/sendNotification';
import {
  Bell,
  Send,
  Pencil,
  X,
  FileText,
  Upload,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export default function PendingNotifsPanel({ currentUserName, isAdmin, onClose }) {
  const [pending, setPending] = useState([]);
  const [expanded, setExpanded] = useState(null);
  const [editing, setEditing] = useState({}); // { [id]: boolean }
  const [messages, setMessages] = useState({}); // { [id]: string }
  const [docUrls, setDocUrls] = useState({}); // { [id]: string }
  const [docTitles, setDocTitles] = useState({}); // { [id]: string }
  const [sending, setSending] = useState({}); // { [id]: boolean }
  const [customOpen, setCustomOpen] = useState(false);
  const [customForm, setCustomForm] = useState({
    clientId: '',
    clientName: '',
    projectId: '',
    projectTitle: '',
    message: '',
    docUrl: '',
    docTitle: '',
  });
  const [clients, setClients] = useState([]);
  const [sendingCustom, setSendingCustom] = useState(false);

  // Listen to pendingNotifs
  useEffect(() => {
    const q = query(collection(db, 'pendingNotifs'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setPending(data);
      // Init messages state
      const msgs = {};
      const urls = {};
      const titles = {};
      data.forEach((n) => {
        msgs[n.id] = n.message;
        urls[n.id] = n.docUrl || '';
        titles[n.id] = n.docTitle || '';
      });
      setMessages((prev) => ({ ...msgs, ...prev }));
      setDocUrls((prev) => ({ ...urls, ...prev }));
      setDocTitles((prev) => ({ ...titles, ...prev }));
    });
    return () => unsub();
  }, []);

  // Load clients for custom notif dropdown (admin only)
  useEffect(() => {
    if (!isAdmin) return;
    const unsub = onSnapshot(collection(db, 'clients'), (snap) => {
      setClients(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, [isAdmin]);

  async function handleSend(notif) {
    setSending((prev) => ({ ...prev, [notif.id]: true }));
    try {
      await sendNotification({
        pendingNotifId: notif.id,
        clientId: notif.clientId,
        clientName: notif.clientName,
        projectId: notif.projectId,
        projectTitle: notif.projectTitle,
        type: notif.type,
        message: messages[notif.id] || notif.message,
        docUrl: docUrls[notif.id] || null,
        docTitle: docTitles[notif.id] || null,
        senderName: currentUserName,
      });
    } catch (err) {
      console.error('Send failed:', err);
    }
    setSending((prev) => ({ ...prev, [notif.id]: false }));
  }

  async function handleSendCustom() {
    if (!customForm.clientId || !customForm.message) return;
    setSendingCustom(true);
    try {
      await sendNotification({
        pendingNotifId: null,
        clientId: customForm.clientId,
        clientName: customForm.clientName,
        projectId: customForm.projectId || null,
        projectTitle: customForm.projectTitle || null,
        type: 'custom',
        message: customForm.message,
        docUrl: customForm.docUrl || null,
        docTitle: customForm.docTitle || null,
        senderName: currentUserName,
      });
      setCustomForm({
        clientId: '', clientName: '', projectId: '',
        projectTitle: '', message: '', docUrl: '', docTitle: '',
      });
      setCustomOpen(false);
    } catch (err) {
      console.error('Custom send failed:', err);
    }
    setSendingCustom(false);
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-4 border-b border-lab-border dark:border-lab-dark-border">
        <div className="relative">
          <Bell size={18} className="text-lab-text dark:text-lab-dark-text" />
          {pending.length > 0 && (
            <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 rounded-full text-white text-[10px] flex items-center justify-center font-bold">
              {pending.length}
            </span>
          )}
        </div>
        <h2 className="text-sm font-semibold text-lab-text dark:text-lab-dark-text flex-1">
          Pending Notifications
        </h2>
        {isAdmin && (
          <button
            onClick={() => setCustomOpen(!customOpen)}
            className="text-xs px-3 py-1 rounded-lg bg-lab-accent text-white hover:opacity-90 transition"
          >
            + Custom
          </button>
        )}
        {onClose && (
          <button onClick={onClose}
            className="p-1 rounded-lg hover:bg-lab-border dark:hover:bg-lab-dark-border transition">
            <X size={15} className="text-lab-muted" />
          </button>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {/* Custom Notification Form (admin only) */}
        {isAdmin && customOpen && (
          <div className="mb-4 p-4 rounded-xl border border-lab-border dark:border-lab-dark-border bg-white dark:bg-lab-dark-card">
            <p className="text-xs font-semibold text-lab-muted mb-3 uppercase tracking-wide">
              Custom Notification
            </p>
            <div className="space-y-2">
              {/* Client select */}
              <select
                className="w-full text-sm px-3 py-2 rounded-lg border border-lab-border dark:border-lab-dark-border bg-lab-bg dark:bg-lab-dark-bg text-lab-text dark:text-lab-dark-text"
                value={customForm.clientId}
                onChange={(e) => {
                  const client = clients.find((c) => c.id === e.target.value);
                  setCustomForm((prev) => ({
                    ...prev,
                    clientId: e.target.value,
                    clientName: client?.clientName || client?.name || client?.displayName || '',
                  }));
                }}
              >
                <option value="">Select Client</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.clientName || c.name || c.email}
                  </option>
                ))}
              </select>

              <textarea
                rows={3}
                placeholder="Write your message..."
                className="w-full text-sm px-3 py-2 rounded-lg border border-lab-border dark:border-lab-dark-border bg-lab-bg dark:bg-lab-dark-bg text-lab-text dark:text-lab-dark-text resize-none"
                value={customForm.message}
                onChange={(e) => setCustomForm((prev) => ({ ...prev, message: e.target.value }))}
              />

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Document title (optional)"
                  className="text-sm px-3 py-2 rounded-lg border border-lab-border dark:border-lab-dark-border bg-lab-bg dark:bg-lab-dark-bg text-lab-text dark:text-lab-dark-text"
                  value={customForm.docTitle}
                  onChange={(e) => setCustomForm((prev) => ({ ...prev, docTitle: e.target.value }))}
                />
                <input
                  type="text"
                  placeholder="Document URL (optional)"
                  className="text-sm px-3 py-2 rounded-lg border border-lab-border dark:border-lab-dark-border bg-lab-bg dark:bg-lab-dark-bg text-lab-text dark:text-lab-dark-text"
                  value={customForm.docUrl}
                  onChange={(e) => setCustomForm((prev) => ({ ...prev, docUrl: e.target.value }))}
                />
              </div>

              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => setCustomOpen(false)}
                  className="text-xs px-3 py-1.5 rounded-lg border border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSendCustom}
                  disabled={sendingCustom || !customForm.clientId || !customForm.message}
                  className="text-xs px-4 py-1.5 rounded-lg bg-lab-accent text-white hover:opacity-90 disabled:opacity-50 transition flex items-center gap-1.5"
                >
                  <Send size={12} />
                  {sendingCustom ? 'Sending...' : 'Send'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Pending Cards */}
        {pending.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Bell size={32} className="text-lab-border dark:text-lab-dark-border" />
            <p className="text-sm text-lab-muted">No pending notifications</p>
            <p className="text-xs text-lab-muted text-center max-w-xs">
              When team members trigger actions, they'll appear here for review before sending to clients.
            </p>
          </div>
        )}

        <div className="space-y-2">
          {pending.map((notif) => {
            const isExpanded = expanded === notif.id;
            const isEditMode = editing[notif.id];
            const label = NOTIF_LABELS[notif.type] || notif.type;

            return (
              <div
                key={notif.id}
                className="rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-950/20"
              >
                {/* Card Header */}
                <div
                  className="flex items-center gap-3 px-4 py-3 cursor-pointer"
                  onClick={() => setExpanded(isExpanded ? null : notif.id)}
                >
                  <span className="w-2 h-2 rounded-full bg-red-500 shrink-0 animate-pulse" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-lab-text dark:text-lab-dark-text truncate">
                      {label}
                    </p>
                    <p className="text-xs text-lab-muted truncate">
                      {notif.clientName} {notif.projectTitle ? `— ${notif.projectTitle}` : ''}
                    </p>
                  </div>
                  <span className="text-xs text-lab-muted shrink-0">
                    by {notif.createdBy}
                  </span>
                  {isExpanded ? (
                    <ChevronUp size={14} className="text-lab-muted shrink-0" />
                  ) : (
                    <ChevronDown size={14} className="text-lab-muted shrink-0" />
                  )}
                </div>

                {/* Expanded Body */}
                {isExpanded && (
                  <div className="px-4 pb-4 border-t border-red-200 dark:border-red-900/40 pt-3 space-y-3">
                    {/* Message */}
                    {isEditMode ? (
                      <textarea
                        rows={4}
                        className="w-full text-sm px-3 py-2 rounded-lg border border-lab-border dark:border-lab-dark-border bg-white dark:bg-lab-dark-bg text-lab-text dark:text-lab-dark-text resize-none"
                        value={messages[notif.id] || ''}
                        onChange={(e) =>
                          setMessages((prev) => ({ ...prev, [notif.id]: e.target.value }))
                        }
                      />
                    ) : (
                      <p className="text-sm text-lab-text dark:text-lab-dark-text leading-relaxed">
                        {messages[notif.id] || notif.message}
                      </p>
                    )}

                    {/* Document fields */}
                    {isEditMode && (
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Document title"
                          className="text-sm px-3 py-2 rounded-lg border border-lab-border dark:border-lab-dark-border bg-white dark:bg-lab-dark-bg text-lab-text dark:text-lab-dark-text"
                          value={docTitles[notif.id] || ''}
                          onChange={(e) =>
                            setDocTitles((prev) => ({ ...prev, [notif.id]: e.target.value }))
                          }
                        />
                        <input
                          type="text"
                          placeholder="Document URL"
                          className="text-sm px-3 py-2 rounded-lg border border-lab-border dark:border-lab-dark-border bg-white dark:bg-lab-dark-bg text-lab-text dark:text-lab-dark-text"
                          value={docUrls[notif.id] || ''}
                          onChange={(e) =>
                            setDocUrls((prev) => ({ ...prev, [notif.id]: e.target.value }))
                          }
                        />
                      </div>
                    )}

                    {/* Attached doc display (view mode) */}
                    {!isEditMode && docUrls[notif.id] && (
                      <div className="flex items-center gap-2 text-xs text-lab-muted">
                        <FileText size={13} />
                        <span>{docTitles[notif.id] || 'Attached Document'}</span>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-2 justify-end pt-1">
                      <button
                        onClick={() =>
                          setEditing((prev) => ({ ...prev, [notif.id]: !isEditMode }))
                        }
                        className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text transition"
                      >
                        <Pencil size={12} />
                        {isEditMode ? 'Done' : 'Edit'}
                      </button>
                      <button
                        onClick={() => handleSend(notif)}
                        disabled={sending[notif.id]}
                        className="flex items-center gap-1.5 text-xs px-4 py-1.5 rounded-lg bg-lab-accent text-white hover:opacity-90 disabled:opacity-50 transition"
                      >
                        <Send size={12} />
                        {sending[notif.id] ? 'Sending...' : 'Send to Client'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}