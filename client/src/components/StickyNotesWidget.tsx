'use client';
import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { StickyNote, Pin, Trash2, Plus, Send, Loader2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';

export type StickyColor = 'rose' | 'amber' | 'violet' | 'emerald' | 'sky';

export interface StickyNoteItem {
  _id: string;
  text: string;
  color: StickyColor;
  pinned?: boolean;
  authorId?: string;
  authorName?: string;
  createdAt?: string;
}

const NOTE_STYLES: Record<
  StickyColor,
  { card: string; dot: string; pin: string; label: string }
> = {
  rose: {
    card: 'bg-rose-500/[0.12] border-rose-400/35 text-rose-50 shadow-[0_8px_24px_rgba(244,63,94,0.12)]',
    dot: 'bg-rose-400',
    pin: 'text-rose-300',
    label: 'Rose',
  },
  amber: {
    card: 'bg-amber-500/[0.12] border-amber-400/35 text-amber-50 shadow-[0_8px_24px_rgba(245,158,11,0.12)]',
    dot: 'bg-amber-400',
    pin: 'text-amber-300',
    label: 'Amber',
  },
  violet: {
    card: 'bg-violet-500/[0.14] border-violet-400/35 text-violet-50 shadow-[0_8px_24px_rgba(139,92,246,0.12)]',
    dot: 'bg-violet-400',
    pin: 'text-violet-300',
    label: 'Violet',
  },
  emerald: {
    card: 'bg-emerald-500/[0.12] border-emerald-400/35 text-emerald-50 shadow-[0_8px_24px_rgba(16,185,129,0.12)]',
    dot: 'bg-emerald-400',
    pin: 'text-emerald-300',
    label: 'Mint',
  },
  sky: {
    card: 'bg-sky-500/[0.12] border-sky-400/35 text-sky-50 shadow-[0_8px_24px_rgba(14,165,233,0.12)]',
    dot: 'bg-sky-400',
    pin: 'text-sky-300',
    label: 'Sky',
  },
};

const COLOR_OPTIONS: StickyColor[] = ['rose', 'amber', 'violet', 'emerald', 'sky'];

function formatShortTime(dateStr?: string) {
  if (!dateStr) return 'just now';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'just now';
  const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

interface StickyNotesWidgetProps {
  roomId?: string | null;
  notes: StickyNoteItem[];
  onNotesChange: (nextNotes: StickyNoteItem[]) => void;
}

export default function StickyNotesWidget({
  roomId,
  notes,
  onNotesChange,
}: StickyNotesWidgetProps) {
  const [composerOpen, setComposerOpen] = useState(false);
  const [text, setText] = useState('');
  const [selectedColor, setSelectedColor] = useState<StickyColor>('rose');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const sortedNotes = useMemo(() => {
    return [...(notes || [])].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) {
        return a.pinned ? -1 : 1;
      }
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });
  }, [notes]);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    if (!roomId) {
      toast.error('Join or create a room first');
      return;
    }

    setSaving(true);
    try {
      const res = await api.post('/rooms/sticky-notes', {
        text: trimmed,
        color: selectedColor,
      });
      onNotesChange(res.data.stickyNotes || []);
      setText('');
      setComposerOpen(false);
      toast.success('Sticky note pinned!');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not add note');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePin = async (note: StickyNoteItem) => {
    setBusyId(note._id);
    try {
      const res = await api.patch(`/rooms/sticky-notes/${note._id}`, {
        pinned: !note.pinned,
      });
      onNotesChange(res.data.stickyNotes || []);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not update note');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    setBusyId(noteId);
    try {
      const res = await api.delete(`/rooms/sticky-notes/${noteId}`);
      onNotesChange(res.data.stickyNotes || []);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not delete note');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="relative p-4 sm:p-5 md:p-6 rounded-[30px] glass-panel border border-white/[0.12] shadow-[0_18px_45px_rgba(0,0,0,0.65),inset_0_1px_1px_rgba(255,255,255,0.12)] overflow-hidden">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-2xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-300 shrink-0">
            <StickyNote size={18} />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-black text-white leading-tight flex items-center gap-2">
              <span>Shared Sticky Notes</span>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-white/[0.06] text-slate-300 border border-white/10">
                {sortedNotes.length}/12
              </span>
            </h3>
            <p className="text-[11px] text-slate-400 font-medium truncate">
              Pin quick notes synced live with your partner
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setComposerOpen((prev) => !prev)}
          disabled={!roomId}
          className="px-3.5 py-2 rounded-xl bg-white/[0.08] hover:bg-pink-500/25 border border-white/15 hover:border-pink-400/40 text-xs font-bold text-white flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
        >
          {composerOpen ? <X size={14} /> : <Plus size={14} />}
          <span>{composerOpen ? 'Close' : 'Add Note'}</span>
        </button>
      </div>

      {/* Inline Composer */}
      <AnimatePresence>
        {composerOpen && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleAddNote}
            className="overflow-hidden mb-4"
          >
            <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-3">
              <textarea
                rows={2}
                maxLength={200}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Write a sweet note, reminder, or inside joke..."
                className="w-full px-3 py-2 rounded-xl bg-black/30 border border-white/10 text-xs sm:text-sm text-white placeholder:text-slate-500 outline-none focus:border-pink-400/50 resize-none"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleAddNote(e);
                  }
                }}
              />
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  {COLOR_OPTIONS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setSelectedColor(c)}
                      title={NOTE_STYLES[c].label}
                      aria-label={`Select ${NOTE_STYLES[c].label} color`}
                      className={`w-6 h-6 rounded-full ${NOTE_STYLES[c].dot} transition-transform cursor-pointer ${
                        selectedColor === c
                          ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#121224]'
                          : 'opacity-65 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono text-slate-400">
                    {text.length}/200
                  </span>
                  <button
                    type="submit"
                    disabled={saving || !text.trim()}
                    className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 text-xs font-bold text-white flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
                  >
                    {saving ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                    <span>Pin Note</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Notes Grid */}
      {!roomId ? (
        <div className="py-5 px-4 rounded-2xl bg-white/[0.03] border border-dashed border-white/10 text-center text-xs text-slate-400">
          Create or join a room to start pinning shared sticky notes.
        </div>
      ) : sortedNotes.length === 0 ? (
        <button
          type="button"
          onClick={() => setComposerOpen(true)}
          className="w-full py-6 px-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.05] border border-dashed border-white/15 hover:border-pink-400/35 text-center transition-all cursor-pointer group"
        >
          <p className="text-xs sm:text-sm font-semibold text-slate-300 group-hover:text-white">
            No sticky notes yet
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Tap here to leave a quick note for your partner
          </p>
        </button>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <AnimatePresence mode="popLayout">
            {sortedNotes.map((note) => {
              const style = NOTE_STYLES[note.color] || NOTE_STYLES.rose;
              const isBusy = busyId === note._id;
              return (
                <motion.div
                  key={note._id}
                  layout
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className={`relative p-3.5 rounded-2xl border flex flex-col justify-between gap-3 transition-all ${style.card}`}
                >
                  <p className="text-xs sm:text-sm font-semibold leading-relaxed whitespace-pre-wrap break-words">
                    {note.text}
                  </p>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold text-white/85 truncate block">
                        {note.authorName || 'Partner'}
                      </span>
                      <span className="text-[9px] text-white/50">
                        {formatShortTime(note.createdAt)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleTogglePin(note)}
                        title={note.pinned ? 'Unpin note' : 'Pin note to top'}
                        aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-40 ${
                          note.pinned
                            ? `bg-white/20 ${style.pin}`
                            : 'bg-black/20 text-white/55 hover:text-white hover:bg-black/35'
                        }`}
                      >
                        <Pin size={12} className={note.pinned ? 'fill-current' : ''} />
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDeleteNote(note._id)}
                        title="Delete note"
                        aria-label="Delete note"
                        className="p-1.5 rounded-lg bg-black/20 text-white/55 hover:text-rose-300 hover:bg-rose-500/20 transition-colors cursor-pointer disabled:opacity-40"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}
