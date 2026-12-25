"use client";
import Link from "@/components/link";
import { useActionState } from "react";
import { drafts } from "@/lib/drafts";
import { initials, whyAccount } from "@/lib/format";
import * as actions from "./actions";

type State = actions.FormState;
type Input = React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string };

function Field({ label, hint, ...input }: Input) {
  const id = `f-${input.name}`;
  return <div><label htmlFor={id} className="font-semibold">{label}</label><input id={id} className="field mt-1 min-h-11" aria-describedby={hint ? `${id}-hint` : undefined} {...input} />{hint && <p id={`${id}-hint`} className="mt-1 text-sm text-muted">{hint}</p>}</div>;
}
const Email = ({ value }: { value?: string }) => <Field label="Email address" name="email" type="email" autoComplete="email" required defaultValue={value} key={value} />;
const NewPassword = ({ label }: { label: string }) => <Field label={label} name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} hint="At least 8 characters." />;
const Message = ({ s }: { s: State }) => <>{s.error && <p role="alert" className="rounded-lg border border-warn px-3 py-2 text-warn">{s.error}</p>}{s.note && <p role="status" className="rounded-lg bg-sunk px-3 py-2">{s.note}</p>}</>;
const Submit = ({ busy, children }: { busy: boolean; children: React.ReactNode }) => <button className="btn btn-main min-h-11 w-full" disabled={busy}>{busy ? "One moment" : children}</button>;
const Shell = ({ title, why, children }: { title: string; /** What the reader wanted to open. */ why?: string; children: React.ReactNode }) => <div className="mx-auto w-full max-w-sm py-12"><h1 className="font-display text-3xl font-semibold">{title}</h1>{why && <p className="mt-2 text-soft">{why}</p>}<div className="mt-5 space-y-4">{children}</div></div>;
const other = (path: string, to: string) => (to === "/" ? path : `${path}?redirect_url=${encodeURIComponent(to)}`);

function Google({ to }: { to: string }) {
  return <><form action={actions.signInWithGoogle}><input type="hidden" name="to" value={to} /><button className="btn min-h-11 w-full">Continue with Google</button></form><p className="text-center text-sm text-muted">or use your email address</p></>;
}

/** Asks for the code that was emailed. A correct one signs the reader in and takes them back to `to`. */
export function ConfirmForm({ to, email, first }: { to: string; email: string; first?: State }) {
  const [s, act, busy] = useActionState(actions.confirmEmail, { ...first, email });
  return <Shell title="Confirm your email address"><p className="text-soft">Enter the code we sent to <strong className="break-words text-ink">{email}</strong>.</p><Message s={s} />
    <form action={act} className="space-y-4"><input type="hidden" name="email" value={email} /><input type="hidden" name="to" value={to} />
      <Field label="Code" name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={12} autoFocus />
      <Submit busy={busy}>Confirm</Submit>
      <button name="again" value="1" formNoValidate className="btn min-h-11 w-full" disabled={busy}>Send a new code</button></form>
    <p className="text-sm text-muted">No email? Look in your spam folder. If you already have an account, <Link className="link" href={other("/sign-in", to)}>sign in</Link> or <Link className="link" href="/reset-password">reset your password</Link>.</p>
  </Shell>;
}

export function SignInForm({ to, google, note }: { to: string; google: boolean; note?: State }) {
  const [s, act, busy] = useActionState(actions.signIn, note ?? {});
  if (s.step === "code") return <ConfirmForm to={to} email={s.email!} first={s} />;
  return <Shell title="Sign in" why={whyAccount(to)}>{google && <Google to={to} />}<Message s={s} />
    <form action={act} className="space-y-4"><input type="hidden" name="to" value={to} /><Email value={s.email} /><Field label="Password" name="password" type="password" autoComplete="current-password" required /><Submit busy={busy}>Sign in</Submit></form>
    <p className="flex flex-wrap justify-between gap-x-4 gap-y-2"><Link className="link" href={other("/sign-up", to)}>Create an account</Link><Link className="link" href="/reset-password">Forgotten password</Link></p>
    <p className="text-sm text-muted">You need an account only to star, follow and comment. Reading and searching are open to everyone.</p>
  </Shell>;
}

export function SignUpForm({ to, google }: { to: string; google: boolean }) {
  const [s, act, busy] = useActionState(actions.signUp, {} as State);
  if (s.step === "code") return <ConfirmForm to={to} email={s.email!} first={s} />;
  return <Shell title="Create an account" why={whyAccount(to)}>{google && <Google to={to} />}<Message s={s} />
    <form action={act} className="space-y-4"><input type="hidden" name="to" value={to} /><Field label="Name" name="name" autoComplete="name" required maxLength={80} defaultValue={s.name} hint="Shown beside your comments. It does not have to be your real name." /><Email value={s.email} /><NewPassword label="Password" /><Submit busy={busy}>Create account</Submit></form>
    <p>Already have an account? <Link className="link" href={other("/sign-in", to)}>Sign in</Link></p>
    <p className="text-sm text-muted">Your email address is never shown. You can delete your account from your profile.</p>
  </Shell>;
}

export function AskResetForm({ expired }: { expired: boolean }) {
  const [s, act, busy] = useActionState(actions.askReset, expired ? { error: "This link has expired or was already used. Ask for a new one." } as State : {});
  if (s.step === "sent") return <Shell title="Check your email"><p>If <strong className="break-words">{s.email}</strong> has an account, we have sent a link to choose a new password. It works for a short time only.</p><p className="text-sm text-muted">No email? Look in your spam folder, or <Link className="link" href="/sign-up">create an account</Link>.</p></Shell>;
  return <Shell title="Reset your password"><Message s={s} /><form action={act} className="space-y-4"><Email value={s.email} /><Submit busy={busy}>Send a link</Submit></form><p><Link className="link" href="/sign-in">Back to sign in</Link></p></Shell>;
}

export function SetPasswordForm({ token }: { token: string }) {
  const [s, act, busy] = useActionState(actions.setPassword, {} as State);
  return <Shell title="Choose a new password"><Message s={s} /><form action={act} className="space-y-4"><input type="hidden" name="token" value={token} /><NewPassword label="New password" /><Submit busy={busy}>Save password</Submit></form><p><Link className="link" href="/reset-password">Ask for a new link</Link></p></Shell>;
}

export const AccountButton = ({ name, handle }: { name: string; handle: string }) => <Link href={`/u/${handle}`} aria-label={`Your account, signed in as ${name}`} title={`Your account: ${name}`} className="mx-1 grid size-8 place-items-center rounded-full bg-green text-xs font-bold text-on-green">{initials(name)}</Link>;
export const SignOut = ({ label = "Sign out" }: { label?: string }) => <form action={actions.signOut} onSubmit={() => drafts.clear()}><button className="btn">{label}</button></form>;
