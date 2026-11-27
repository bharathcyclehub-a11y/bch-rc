"use client";

import { useState, useTransition } from "react";
import { Loader2, Save } from "lucide-react";
import { saveOrderNote, type ActionResult } from "./actions";

type Props = {
  orderId: string;
  initialNotes: string | null;
};

export default function OrderActions({
  orderId,
  initialNotes,
}: Props) {
  const [notes, setNotes] = useState(initialNotes ?? "");
  const [savedNotes, setSavedNotes] = useState(initialNotes ?? "");
  const [notesPending, startNotesTransition] = useTransition();
  const [notesMsg, setNotesMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const noteDirty = notes !== savedNotes;

  function show(
    setter: typeof setNotesMsg,
    res: ActionResult,
    okFallback: string,
  ) {
    if (res.ok) {
      setter({ kind: "ok", text: res.message ?? okFallback });
    } else {
      setter({ kind: "err", text: res.error });
    }
  }

  function handleSaveNotes() {
    setNotesMsg(null);
    startNotesTransition(async () => {
      const res = await saveOrderNote(orderId, notes);
      show(setNotesMsg, res, "Saved.");
      if (res.ok) setSavedNotes(notes);
    });
  }

  return (
    <section className="rounded-xl border border-admin-line bg-white p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[15px] font-semibold leading-5 text-brand-ink">
          Operator Notes
        </h2>
        <span className="font-mono text-[10px] text-admin-muted tabular-nums">
          {notes.length}/2000
        </span>
      </div>

      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value.slice(0, 2000))}
        placeholder="Add internal note for staff…"
        rows={3}
        className="w-full rounded-xl border border-admin-line bg-admin-subtle/60 px-3 py-2 text-xs sm:text-sm text-brand-ink placeholder:text-admin-muted focus:outline-none focus:border-brand-ink transition-colors resize-none"
      />

      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          {notesMsg && (
            <p
              className={`text-xs truncate ${notesMsg.kind === "ok" ? "text-tone-pos" : "text-tone-neg"}`}
            >
              {notesMsg.text}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={handleSaveNotes}
          disabled={!noteDirty || notesPending}
          className="inline-flex items-center gap-1.5 rounded-lg bg-admin-subtle hover:bg-admin-line/80 border border-admin-line text-brand-ink px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
        >
          {notesPending ? (
            <Loader2 size={13} className="animate-spin" />
          ) : (
            <Save size={13} />
          )}
          Save
        </button>
      </div>
    </section>
  );
}
