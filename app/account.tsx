import { useRef, useState } from "react";
import { Cloud, X } from "lucide-react";
import { authenticate } from "./workspace";
export function Account({
  email,
  saving,
  unsaved,
  logout,
}: {
  email: string;
  saving: boolean;
  unsaved: boolean;
  logout: () => Promise<void>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [signup, change] = useState(false);
  const [busy, wait] = useState(false);
  const [message, tell] = useState("");
  function close() {
    ref.current?.close();
    ref.current?.querySelector("form")?.reset();
    tell("");
    change(false);
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.currentTarget);
    tell("");
    wait(true);
    try {
      if (email) {
        close();
        await logout();
        return;
      }
      const confirmation = await authenticate(
        signup,
        String(form.get("email")).trim(),
        String(form.get("password")),
      );
      if (confirmation) {
        change(false);
        tell(
          "Check your email to confirm your account, then return here to sign in.",
        );
      }
    } catch (error) {
      tell(
        error instanceof Error && error.name === "Error"
          ? error.message
          : "Cannot reach the account service. Please retry.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <button
        className="account-btn"
        aria-label={email ? "Cloud account" : "Sign in"}
        onClick={() => ref.current?.showModal()}
      >
        <Cloud />
        {email
          ? saving
            ? "Saving"
            : unsaved
              ? "Unsaved"
              : "Account"
          : "Sign in"}
      </button>
      <dialog
        ref={ref}
        aria-labelledby="account-title"
        onCancel={(e) => {
          e.preventDefault();
          if (!busy) close();
        }}
      >
        <form onSubmit={submit}>
          <div className="row">
            <h2 id="account-title">
              {email
                ? "Cloud workspace"
                : signup
                  ? "Create account"
                  : "Sign in to Velora"}
            </h2>
            <button
              className="round"
              type="button"
              aria-label="Close account"
              disabled={busy}
              onClick={close}
            >
              <X />
            </button>
          </div>
          {email ? (
            <>
              <strong className="account-email">{email}</strong>
              <p>
                Deals, tasks, profile and targets sync across your devices.
                Signing out restores this browser’s separate demo.
              </p>
              {unsaved && <p>Resolve unsaved changes before signing out.</p>}
            </>
          ) : (
            <>
              <p>
                {signup
                  ? "New accounts start with an empty workspace. The demo stays on this device."
                  : "Use your shared Supabase account. Your demo records stay separate."}
              </p>
              <label>
                Email
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  name="password"
                  autoComplete={signup ? "new-password" : "current-password"}
                  required
                  minLength={signup ? 8 : 1}
                  maxLength={1024}
                />
              </label>
              {signup && (
                <p>
                  Confirm your email before signing in. Delivery may be limited
                  to project team members.
                </p>
              )}
            </>
          )}
          {message && <p role="status">{message}</p>}
          <button className="primary" disabled={busy || unsaved}>
            {busy
              ? "Please wait…"
              : email
                ? "Sign out"
                : signup
                  ? "Create account"
                  : "Sign in"}
          </button>
          {!email && (
            <button
              type="button"
              className="link"
              disabled={busy}
              onClick={() => {
                tell("");
                change(!signup);
              }}
            >
              {signup ? "Use an existing account" : "Create account"}
            </button>
          )}
        </form>
      </dialog>
    </>
  );
}
