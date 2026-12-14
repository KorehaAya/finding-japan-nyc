"use client";

import { IconMail, IconUser, IconUserCheck, IconX } from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { getSupabase } from "../lib/supabase";
import { clearPrivateData, switchBookOwner } from "../lib/book-cache";
import { prepareOfflineBook } from "../lib/offline-book";
import { BookIcon } from "./icons";

type Purpose = "save" | "collect" | "renew" | "book";

export function useAccount() {
  const [email, setEmail] = useState<string>();
  const [userId, setUserId] = useState<string>();
  const [purpose, setPurpose] = useState<Purpose>();
  const [ready, setReady] = useState(!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const [open, setOpen] = useState(false);
  const [invalidLink, setInvalidLink] = useState(false);

  useEffect(() => {
    const db = getSupabase();
    if (!db) return;
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const { data } = db.auth.onAuthStateChange((event, session) => {
      const owner = session?.user.id;
      if (event === "SIGNED_OUT") clearPrivateData();
      if (owner) switchBookOwner(owner);
      setReady(true);
      setEmail(session?.user.email);
      setUserId(owner);
      if (event === "SIGNED_IN" && session) {
        setPurpose(undefined);
        setOpen(false);
      }
      if (event === "INITIAL_SESSION" && !session && hash.has("error_description")) {
        setInvalidLink(true);
        setOpen(true);
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (userId) void prepareOfflineBook();
  }, [userId]);

  function close() {
    setOpen(false);
    setPurpose(undefined);
    setInvalidLink(false);
  }

  return {
    open, close, userId, ready,
    promptBook: () => { setPurpose("book"); setOpen(true); },
    promptSave: () => { setPurpose("save"); setOpen(true); },
    promptCollect: (renew = false) => { setPurpose(renew ? "renew" : "collect"); setOpen(true); },
    button: <button className="account-button" aria-expanded={open}
      aria-label={email ? `Signed in as ${email}` : "Sign in"}
      onClick={() => open ? close() : setOpen(true)}>
      {userId ? <IconUserCheck /> : <><IconUser />Sign in</>}
    </button>,
    panel: open && <AccountPanel email={purpose === "renew" ? undefined : email}
      invalidLink={invalidLink} purpose={purpose} close={close} />,
  };
}

export function AccountPanel({ email, invalidLink, purpose, close }: {
  email?: string; invalidLink: boolean; purpose?: Purpose; close: () => void;
}) {
  const title = purpose === "save" ? "Sign in to save" : purpose === "collect" ? "Sign in to collect"
    : purpose === "renew" ? "Sign in again" : purpose === "book" ? "Sign in to view your book" : "Sign in";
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
          email: address, options: { emailRedirectTo: location.origin + location.pathname + location.search },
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
      <h2>{email ? "Your account" : sent ? "Check your inbox" : title}</h2>
      <button aria-label="Close account" onClick={close}><IconX /></button>
    </div>
    {sent && !email ? <>
      <p role="status">We sent a sign-in link to <strong>{sent}</strong>. Open it to finish signing in.</p>
      <button className="primary-button" onClick={() => setSent("")}>Use a different email</button>
    </> : <form onSubmit={submit}>
      {email ? <>
        <p>Signed in as <strong>{email}</strong></p>
        <a className="book-link" href="/book"><BookIcon size={20} />Goshuin book</a>
      </> : <>
        <p>{purpose === "save" ? "Open the link in your email, then tap Save on this page." :
          purpose === "collect" || purpose === "renew" ? "Open the link in your email, then tap Collect stamp at the shop." :
          purpose === "book" ? "Your stamps and visit answers are private. Open the link in your email to see them." :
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
