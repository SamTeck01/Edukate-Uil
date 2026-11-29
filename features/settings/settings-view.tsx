"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ArrowRight01Icon, ChatFeedback01Icon, Key01Icon, Logout03Icon, UserIcon, ShieldUserIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { logOut } from "@/features/profile/actions";
import { cancelDeletion, requestDeletion, saveSetting } from "./actions";
import type { NOTIFICATION_KEYS } from "./schemas";

export type Prefs = Record<(typeof NOTIFICATION_KEYS)[number], boolean>;
type Props = { prefs: Prefs; account: { name: string; email: string; academic: string }; deletionRequested: boolean };

const ROWS: { key: keyof Prefs; title: string; sub: string; soon?: boolean }[] = [
  { key: "notify_upload_updates", title: "Upload updates", sub: "When a moderator reviews something you uploaded" },
  { key: "notify_new_materials", title: "New materials", sub: "In your selected courses" },
  { key: "notify_exam", title: "Exam reminders", sub: "14, 7 and 1 day before", soon: true },
  { key: "notify_flashcards", title: "Flashcards due", sub: "When 10 or more are waiting", soon: true },
  { key: "notify_daily", title: "Daily study reminder", sub: "A nudge to study each day", soon: true },
];

const card = "rounded-[22px] border border-white/90 bg-white px-4 py-1 shadow-card";

export function SettingsView({ prefs: initial, account, deletionRequested: delInitial }: Props) {
  const [prefs, setPrefs] = useState(initial);
  const [saving, setSaving] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"logout" | "delete" | null>(null);
  const [typed, setTyped] = useState("");
  const [deletion, setDeletion] = useState(delInitial);
  const [delError, setDelError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function change(key: keyof Prefs, value: boolean) {
    const before = prefs[key];
    setPrefs((p) => ({ ...p, [key]: value })); setSaving(key);
    start(async () => {
      const r = await saveSetting({ key, value });
      setSaving(null);
      if (r.ok) toast.success("Preference saved");
      else { setPrefs((p) => ({ ...p, [key]: before })); toast.error(r.error); }
    });
  }
  function submitDelete(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const r = await requestDeletion(typed);
      if (!r.ok) return setDelError(r.error);
      setDeletion(true); setConfirm(null); setTyped(""); setDelError(null);
      toast.success("Deletion request sent");
    });
  }
  function cancelReq() {
    start(async () => {
      const r = await cancelDeletion();
      if (r.ok) { setDeletion(false); toast.success("Deletion request cancelled"); } else toast.error(r.error);
    });
  }

  return (
    <>
      <h2 className="mb-1 mt-5 text-base font-semibold text-text-2">Notifications</h2>
      <p className="mb-2.5 text-xs text-text-2">Your choices are saved to your account. Alerts marked “Soon” start once that feature launches.</p>
      <ul className={card}>
        {ROWS.map((r, i) => (
          <li key={r.key} className={`flex items-center gap-3 py-3 ${i < ROWS.length - 1 ? "border-b border-[#EDF1F3]" : ""}`}>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 font-semibold" id={`${r.key}-l`}>{r.title}{r.soon && <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-semibold text-text-2">Soon</span>}</span>
              <span className="block text-xs text-text-2">{r.sub}</span>
            </span>
            <Toggle label={r.title} checked={prefs[r.key]} disabled={saving === r.key} onChange={(v) => change(r.key, v)} />
          </li>
        ))}
      </ul>

      <h2 className="mb-2.5 mt-[22px] text-base font-semibold text-text-2">Account</h2>
      <section aria-label="Account information" className={`${card} py-3`}>
        <p className="font-semibold">{account.name || "No name set"}</p>
        <p className="text-sm text-text-2">{account.email}</p>
        {account.academic && <p className="text-sm text-text-2">{account.academic}</p>}
        <p className="mt-2 text-xs text-text-2">Your email is your login and can’t be changed here. Edit your name, department and level from your profile.</p>
      </section>
      <ul className={`${card} mt-2.5`}>
        <NavRow href="/profile/edit" icon={UserIcon} title="Edit profile" sub="Name, photo, department and level" />
        <NavRow href="/profile/password" icon={Key01Icon} title="Change password" sub="Requires your current password" />
        <NavRow href="/feedback" icon={ChatFeedback01Icon} title="Send feedback" sub="Report a problem or suggest an idea" last />
      </ul>

      <h2 className="mb-2.5 mt-[22px] text-base font-semibold text-text-2">Privacy &amp; data</h2>
      <section aria-label="Privacy information" className={`${card} py-3 text-sm`}>
        <p>Your progress, quiz results and Buhari conversations are private to your account. Uploads are visible only to you and reviewers until approved. Feedback goes to the Edukate team, never to other students.</p>
        <Link href="/privacy" className="mt-2 inline-flex min-h-11 items-center gap-1.5 font-semibold underline"><Icon icon={ShieldUserIcon} size={18} />Read the full privacy policy</Link>
      </section>

      <h2 className="mb-2.5 mt-[22px] text-base font-semibold text-text-2">Session</h2>
      <button type="button" onClick={() => setConfirm("logout")} className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-[#E2C2C0] font-semibold text-[#B4433F]">
        <Icon icon={Logout03Icon} />Log out
      </button>

      <div className="mt-6 rounded-[22px] border border-[#E2C2C0] bg-white p-4">
        <h3 className="font-semibold">Delete my account</h3>
        {deletion ? (
          <>
            <p role="status" className="mt-1 text-sm text-text-2">Deletion requested. The Edukate team will process it; until then your account stays active. You can cancel any time.</p>
            <Button variant="white" size="sm" loading={pending} loadingLabel="Cancelling" onClick={cancelReq} className="mt-3 border border-line">Cancel deletion request</Button>
          </>
        ) : (
          <>
            <p className="mt-1 text-sm text-text-2">This asks the team to permanently delete your account, progress and uploads. Nothing is deleted until the request is processed.</p>
            <button type="button" onClick={() => { setConfirm("delete"); setDelError(null); }} className="mt-3 h-11 rounded-full border-[1.5px] border-[#E2C2C0] px-5 text-sm font-semibold text-[#B4433F]">Request account deletion</button>
          </>
        )}
      </div>

      {confirm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <div aria-hidden="true" onClick={() => setConfirm(null)} className="absolute inset-0 bg-ink/30 backdrop-blur-[2px]" />
          {confirm === "logout" ? (
            <form action={logOut} role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" className="relative w-full max-w-lg rounded-t-[30px] bg-white px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-5 sm:rounded-[30px]">
              <h2 id="confirm-title" className="text-xl font-semibold">Log out?</h2>
              <p className="mt-1 text-sm text-text-2">You’ll need to log in again to see your courses and progress. Nothing is deleted.</p>
              <div className="mt-4 flex gap-2.5">
                <Button type="button" variant="white" onClick={() => setConfirm(null)} className="flex-1 border border-line">Stay logged in</Button>
                <Button type="submit" variant="ink" className="flex-1">Log out</Button>
              </div>
            </form>
          ) : (
            <form onSubmit={submitDelete} role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" className="relative w-full max-w-lg rounded-t-[30px] bg-white px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-5 sm:rounded-[30px]">
              <h2 id="confirm-title" className="text-xl font-semibold">Request account deletion?</h2>
              <p className="mt-1 text-sm text-text-2">Your account, progress and uploads will be permanently deleted once the team processes the request. Type <b>DELETE</b> to confirm.</p>
              <label htmlFor="del-confirm" className="sr-only">Type DELETE to confirm</label>
              <input id="del-confirm" value={typed} onChange={(e) => { setTyped(e.target.value); setDelError(null); }} autoComplete="off" className="field-glow mt-3 h-[54px] w-full rounded-[18px] border-[1.5px] border-line bg-white px-4 text-base outline-none" />
              {delError && <p role="alert" className="msg-in mt-1.5 text-[13px] text-danger">{delError}</p>}
              <div className="mt-4 flex gap-2.5">
                <Button type="button" variant="white" onClick={() => setConfirm(null)} className="flex-1 border border-line">Keep my account</Button>
                <Button type="submit" variant="ink" loading={pending} loadingLabel="Sending" className="flex-1">Request deletion</Button>
              </div>
            </form>
          )}
        </div>
      )}
    </>
  );
}

function NavRow({ href, icon, title, sub, last }: { href: string; icon: typeof UserIcon; title: string; sub: string; last?: boolean }) {
  return (
    <li className={last ? undefined : "border-b border-[#EDF1F3]"}>
      <Link href={href} className="group flex min-h-[56px] items-center gap-3 py-3">
        <span className="flex size-[38px] shrink-0 items-center justify-center rounded-full bg-surface-2 text-text-3"><Icon icon={icon} size={19} /></span>
        <span className="min-w-0 flex-1"><span className="block font-semibold">{title}</span><span className="block truncate text-xs text-text-2">{sub}</span></span>
        <Icon icon={ArrowRight01Icon} size={18} className="nudge text-text-2" />
      </Link>
    </li>
  );
}
