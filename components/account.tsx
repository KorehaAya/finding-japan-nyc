"use client";

import { IconMail, IconUser, IconUserCheck, IconX } from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { getSupabase } from "../lib/supabase";

export function useAccount() {
  const [email, setEmail] = useState<string>();
  const [userId, setUserId] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [invalidLink, setInvalidLink] = useState(false);

  useEffect(() => {
    const db = getSupabase();
    if (!db) return;
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const { data } = db.auth.onAuthStateChange((event, session) => {
      setEmail(session?.user.email);
      setUserId(session?.user.id);
      if (event === "SIGNED_IN" && session) setOpen(false);
      if (event === "INITIAL_SESSION" && !session && hash.has("error_description")) {
        setInvalidLink(true);
        setOpen(true);
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  function close() {
    setOpen(false);
    setSaving(false);
    setInvalidLink(false);
  }

  return {
    open, close, userId,
    promptSave: () => { setSaving(true); setOpen(true); },
    button: <button className="account-button" aria-expanded={open}
      aria-label={email ? `Signed in as ${email}` : "Sign in"}
      onClick={() => open ? close() : setOpen(true)}>
      {email ? <><IconUserCheck />Account</> : <><IconUser />Sign in</>}
    </button>,
    panel: open && <AccountPanel email={email} invalidLink={invalidLink} saving={saving && !userId} close={close} />,
  };
}

function AccountPanel({ email, invalidLink, saving, close }: {
  email?: string; invalidLink: boolean; saving: boolean; close: () => void;
}) {
  const [sent, setSent] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(invalidLink ? "This link has expired. Request a new one." : "");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const db = getSupabase();
    if (!db) return setError("Sign-in is unavailable. You can still browse the map.");
    setPending(true);
    setError("");
    try {
      if (email) {
        const { error } = await db.auth.signOut({ scope: "local" });
        if (error) throw error;
        close();
      } else {
        const address = String(new FormData(event.currentTarget).get("email")).trim();
        const { error } = await db.auth.signInWithOtp({
          email: address, options: { emailRedirectTo: window.location.origin + (window.location.search ? "/" + window.location.search : "") },
        });
        if (error) throw error;
        setSent(address);
      }
    } catch {
      setError(email ? "Couldn’t sign out. Try again." : "Couldn’t send the link. Check your email address and try again in a minute.");
    } finally {
      setPending(false);
    }
  }

  return <section className="account-panel" aria-label="Account">
    <div className="sheet-heading">
      <h2>{email ? "Your account" : sent ? "Check your inbox" : saving ? "Sign in to save" : "Sign in"}</h2>
      <button aria-label="Close account" onClick={close}><IconX /></button>
    </div>
    {sent && !email ? <>
      <p role="status">We sent a sign-in link to <strong>{sent}</strong>. Open it to finish signing in.</p>
      <button className="primary-button" onClick={() => setSent("")}>Use a different email</button>
    </> : <form onSubmit={submit}>
      {email ? <p>Signed in as <strong>{email}</strong></p> : <>
        <p>{saving ? "Open the link in your email, then tap Save on this page." :
          "Get a one-time link by email. You can explore without an account."}</p>
        <label>Email address
          <input type="email" name="email" autoComplete="email" placeholder="you@example.com" required />
        </label>
      </>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="primary-button" disabled={pending}>
        {email ? "Sign out" : <><IconMail />{pending ? "Sending…" : "Email me a magic link"}</>}
      </button>
    </form>}
    <Link className="about-link" href="/about">About this guide</Link>
  </section>;
}
