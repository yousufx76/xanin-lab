import { useEffect, useState } from 'react';
import {
  collection,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import { db } from '../../firebase';
import {
  FileText,
  FileDown,
  FolderOpen,
  Clock,
} from 'lucide-react';
import { NOTIF_LABELS } from '../../utils/sendNotification';

function formatDate(ts) {
  if (!ts) return '';
  const date = ts.toDate ? ts.toDate() : new Date(ts);
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function getTypeStyle(type) {
  const map = {
    project_approved:  { color: 'text-green-600 dark:text-green-400',  bg: 'bg-green-50 dark:bg-green-950/30',   border: 'border-green-200 dark:border-green-900/40'  },
    progress_updated:  { color: 'text-blue-600 dark:text-blue-400',    bg: 'bg-blue-50 dark:bg-blue-950/30',     border: 'border-blue-200 dark:border-blue-900/40'    },
    project_complete:  { color: 'text-purple-600 dark:text-purple-400',bg: 'bg-purple-50 dark:bg-purple-950/30', border: 'border-purple-200 dark:border-purple-900/40' },
    project_delivered: { color: 'text-indigo-600 dark:text-indigo-400',bg: 'bg-indigo-50 dark:bg-indigo-950/30', border: 'border-indigo-200 dark:border-indigo-900/40' },
    project_cancelled: { color: 'text-red-600 dark:text-red-400',      bg: 'bg-red-50 dark:bg-red-950/30',       border: 'border-red-200 dark:border-red-900/40'      },
    review_requested:  { color: 'text-yellow-600 dark:text-yellow-400',bg: 'bg-yellow-50 dark:bg-yellow-950/30', border: 'border-yellow-200 dark:border-yellow-900/40' },
    guard_activated:   { color: 'text-emerald-600 dark:text-emerald-400',bg:'bg-emerald-50 dark:bg-emerald-950/30',border:'border-emerald-200 dark:border-emerald-900/40'},
    custom:            { color: 'text-lab-accent',                      bg: 'bg-indigo-50 dark:bg-indigo-950/30', border: 'border-indigo-200 dark:border-indigo-900/40' },
  };
  return map[type] || {
    color: 'text-lab-muted',
    bg: 'bg-lab-bg dark:bg-lab-dark-bg',
    border: 'border-lab-border dark:border-lab-dark-border',
  };
}

export default function DocumentsSection({ clientId }) {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (!clientId) return;
    const q = query(
      collection(db, 'clients', clientId, 'documents'),
      orderBy('createdAt', 'desc')
    );
    const unsub = onSnapshot(q, (snap) => {
      setDocuments(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, [clientId]);

  // Unique types for filter tabs
  const types = ['all', ...new Set(documents.map((d) => d.type))];

  const filtered =
    filter === 'all'
      ? documents
      : documents.filter((d) => d.type === filter);

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-5">
        <FolderOpen size={18} className="text-lab-accent" />
        <h2 className="text-base font-semibold text-lab-text dark:text-lab-dark-text">
          My Documents
        </h2>
        <span className="ml-auto text-xs text-lab-muted">
          {documents.length} {documents.length === 1 ? 'file' : 'files'}
        </span>
      </div>

      {/* Filter tabs */}
      {documents.length > 0 && (
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          {types.map((type) => (
            <button
              key={type}
              onClick={() => setFilter(type)}
              className={`text-xs px-3 py-1.5 rounded-lg border transition capitalize ${
                filter === type
                  ? 'bg-lab-accent text-white border-lab-accent'
                  : 'border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text'
              }`}
            >
              {type === 'all'
                ? 'All'
                : NOTIF_LABELS[type]?.replace(/^.+? /, '') || type.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-16">
          <div className="w-5 h-5 border-2 border-lab-accent border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {/* Empty */}
      {!loading && documents.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <FolderOpen size={36} className="text-lab-border dark:text-lab-dark-border" />
          <p className="text-sm text-lab-muted">No documents yet</p>
          <p className="text-xs text-lab-muted max-w-xs text-center">
            Documents shared with you will appear here for easy access anytime.
          </p>
        </div>
      )}

      {/* Document Grid */}
      {!loading && filtered.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filtered.map((docItem) => {
            const style = getTypeStyle(docItem.type);
            return (
              <div
                key={docItem.id}
                className={`rounded-xl border p-4 flex flex-col gap-3 ${style.bg} ${style.border}`}
              >
                {/* Top row */}
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-lg bg-white dark:bg-lab-dark-card border ${style.border} shrink-0`}>
                    <FileText size={16} className={style.color} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-lab-text dark:text-lab-dark-text truncate">
                      {docItem.title}
                    </p>
                    {docItem.projectTitle && (
                      <p className="text-xs text-lab-muted truncate mt-0.5">
                        {docItem.projectTitle}
                      </p>
                    )}
                  </div>
                </div>

                {/* Type badge */}
                <span
                  className={`self-start text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white dark:bg-lab-dark-card border ${style.border} ${style.color}`}
                >
                  {NOTIF_LABELS[docItem.type] || docItem.type}
                </span>

                {/* Footer */}
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-1.5 text-xs text-lab-muted">
                    <Clock size={11} />
                    {formatDate(docItem.createdAt)}
                  </div>
                  
                  <a
                    href={docItem.docUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-white dark:bg-lab-dark-card border ${style.border} ${style.color} hover:opacity-80 transition`}
                  >
                    <FileDown size={12} />
                    Download
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Filtered empty */}
      {!loading && documents.length > 0 && filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-10 gap-2">
          <p className="text-sm text-lab-muted">No documents in this category</p>
        </div>
      )}
    </div>
  );
}