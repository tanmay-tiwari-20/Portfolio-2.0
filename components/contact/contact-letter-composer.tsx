"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import {
  ArrowUpRight,
  Check,
  Copy,
  LoaderCircle,
  Mail,
  PenLine,
  Stamp,
} from "lucide-react";
import { T, useText } from "@/components/site-language";
import {
  contactMailto,
  emptyLetter,
  isLetterId,
  letterFields,
  letterLimits,
  letterMailto,
  parseLetter,
  validateLetter,
  type Letter,
  type LetterErrors,
  type LetterField,
} from "@/lib/contact-letter";

const draftKey = "portfolio:contact-letter:v1";
type Draft = { letter: Letter; id?: string };

function readDraft(): Draft | null {
  try {
    const stored = JSON.parse(sessionStorage.getItem(draftKey) ?? "null");
    const letter = parseLetter(stored?.letter);
    if (
      !letter ||
      letterFields.some((field) => letter[field].length > letterLimits[field])
    )
      return null;
    return { letter, id: isLetterId(stored.id) ? stored.id : undefined };
  } catch {
    return null;
  }
}

function storeDraft(draft?: Draft) {
  try {
    if (draft && letterFields.some((field) => draft.letter[field]))
      sessionStorage.setItem(draftKey, JSON.stringify(draft));
    else sessionStorage.removeItem(draftKey);
    return true;
  } catch {
    return false;
  }
}

const fields = {
  name: {
    label: "Your name",
    autoComplete: "name",
    type: "text",
  },
  email: {
    label: "Reply email",
    autoComplete: "email",
    type: "email",
  },
  subject: {
    label: "Subject",
    type: "text",
  },
} as const;

const deliveryErrors = {
  unavailable: "Direct sending is unavailable right now.",
  limited: "Too many letters sent recently. Try again in a few minutes.",
  failed: "Couldn’t send your letter. Your draft is still here.",
};

export default function ContactLetterComposer({
  recipient,
  email,
  canSend,
  date,
}: {
  recipient: string;
  email: string;
  canSend: boolean;
  date: string;
}) {
  const t = useText();
  const [letter, setLetter] = useState(emptyLetter);
  const [errors, setErrors] = useState<LetterErrors>({});
  const [saved, setSaved] = useState(false);
  const [phase, setPhase] = useState<"writing" | "sending" | "sent">("writing");
  const [error, setError] = useState<keyof typeof deliveryErrors>();
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle");
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const confirmation = useRef<HTMLHeadingElement>(null);
  const discardButton = useRef<HTMLButtonElement>(null);
  const discardPrompt = useRef<HTMLDivElement>(null);
  const changed = useRef(false);
  const sending = useRef(false);
  const sendId = useRef<string | undefined>(undefined);
  const focusOnWrite = useRef(false);
  const hasDraft = letterFields.some((field) => letter[field]);
  const busy = phase === "sending";
  const fallback = !canSend || error ? letterMailto(email, letter) : null;
  const firstName = recipient.split(/\s+/)[0];

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (changed.current) return;
      const draft = readDraft();
      if (!draft) return;
      setLetter(draft.letter);
      setSaved(true);
      sendId.current = draft.id;
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (phase === "sent") confirmation.current?.focus();
    if (phase === "writing" && focusOnWrite.current) {
      focusOnWrite.current = false;
      form.current?.querySelector<HTMLInputElement>("#contact-name")?.focus();
    }
  }, [phase]);

  useEffect(() => {
    if (confirmDiscard) discardPrompt.current?.querySelector("button")?.focus();
  }, [confirmDiscard]);

  function update(field: LetterField, value: string) {
    const next = { ...letter, [field]: value };
    changed.current = true;
    sendId.current = undefined;
    setLetter(next);
    setSaved(storeDraft({ letter: next }));
    if (errors[field])
      setErrors({ ...errors, [field]: validateLetter(next)[field] });
    setCopy("idle");
  }

  function clear(deliveredId?: string) {
    changed.current = true;
    sendId.current = undefined;
    // A request can finish after the visitor navigates away and starts a new draft.
    if (!deliveredId || readDraft()?.id === deliveredId) storeDraft();
    setLetter(emptyLetter);
    setErrors({});
    setError(undefined);
    setCopy("idle");
    setSaved(false);
    setConfirmDiscard(false);
  }

  async function copyLetter() {
    try {
      const header = [
        letter.subject,
        [letter.name, letter.email].filter(Boolean).join(" · "),
      ].filter(Boolean);
      await navigator.clipboard.writeText(
        [...header, letter.message].filter(Boolean).join("\n\n"),
      );
      setCopy("copied");
    } catch {
      setCopy("failed");
      form.current
        ?.querySelector<HTMLTextAreaElement>("#contact-message")
        ?.select();
    }
  }

  function focusError(next: LetterErrors) {
    const first = letterFields.find((field) => next[field]);
    if (first)
      requestAnimationFrame(() =>
        form.current?.querySelector<HTMLElement>(`#contact-${first}`)?.focus(),
      );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSend || sending.current) return;
    setError(undefined);
    setCopy("idle");
    const nextErrors = validateLetter(letter);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      focusError(nextErrors);
      return;
    }

    const website = new FormData(event.currentTarget).get("website");
    sending.current = true;
    setPhase("sending");
    setConfirmDiscard(false);
    try {
      // Reuse the same ID after a timeout so retrying an unchanged draft won't send twice.
      const id = (sendId.current ??= crypto.randomUUID());
      setSaved(storeDraft({ letter, id }));
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...letter, id, website }),
        signal: AbortSignal.timeout(20_000),
      });
      const result = await response.json();
      if (response.ok && result.ok === true) {
        clear(id);
        setPhase("sent");
        return;
      }
      if (response.status === 422 && result.errors) {
        const fieldErrors: LetterErrors = {};
        for (const field of letterFields) {
          if (typeof result.errors[field] === "string")
            fieldErrors[field] = result.errors[field];
        }
        setErrors(fieldErrors);
        focusError(fieldErrors);
      } else {
        setError(
          response.status === 429
            ? "limited"
            : result.code === "unavailable"
              ? "unavailable"
              : "failed",
        );
      }
    } catch {
      setError("failed");
    } finally {
      sending.current = false;
      setPhase((current) => (current === "sent" ? current : "writing"));
    }
  }

  return (
    <section
      className="letter-envelope"
      aria-labelledby="letter-title"
      data-letter-state={phase}
    >
      <div className="desk-pen" aria-hidden="true">
        <i />
      </div>
      <div className="letter-paper">
        <header className="letter-header">
          <div>
            <p className="letter-kicker">
              <span aria-hidden="true" /> <T>From your desk</T>
              <span className="letter-date">{date}</span>
            </p>
            <h2 id="letter-title">
              <T>Write me a letter.</T>
            </h2>
            <p className="letter-recipient">
              <strong>
                <T>To:</T>
              </strong>{" "}
              {recipient}
            </p>
          </div>
          <div className="letter-postage" aria-hidden="true">
            <svg
              className="letter-postmark"
              width="69"
              height="30"
              viewBox="0 0 69 30"
              fill="none"
            >
              <path
                d="M1 7c10-7 17 7 27 0s17-7 27 0c5 3 9 3 13 0M1 15c10-7 17 7 27 0s17-7 27 0c5 3 9 3 13 0M1 23c10-7 17 7 27 0s17-7 27 0c5 3 9 3 13 0"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
            <div className="letter-stamp">
              <span>
                <Image
                  src="/hero/contact-stamp.webp"
                  alt=""
                  width={152}
                  height={162}
                  unoptimized
                />
                <small>INDIA · TT</small>
              </span>
            </div>
          </div>
        </header>

        {phase === "sent" ? (
          <div className="letter-confirmation">
            <div className="letter-flight" aria-hidden="true">
              <svg viewBox="0 0 260 88" fill="none">
                <path
                  d="M35 61 C115 101 150 3 223 25"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeDasharray="4 6"
                />
              </svg>
              <div className="letter-packet">
                <div className="letter-slip" />
                <div className="letter-pocket" />
                <div className="letter-flap" />
                <div className="letter-seal">
                  <Check size={16} />
                </div>
              </div>
            </div>
            <h3 ref={confirmation} tabIndex={-1}>
              <T>Letter sent.</T>
            </h3>
            <p>
              <T>Thanks for writing. I can reply to the email you left.</T>
            </p>
            <p className="letter-signature">— {firstName}</p>
            <button
              type="button"
              className="letter-send"
              onClick={() => {
                focusOnWrite.current = true;
                setPhase("writing");
              }}
            >
              <PenLine size={16} aria-hidden="true" />{" "}
              <T>Write another letter</T>
            </button>
          </div>
        ) : (
          <form
            ref={form}
            className="letter-form"
            method="post"
            action="/api/contact"
            onSubmit={submit}
            noValidate
            aria-busy={busy}
          >
            <noscript>
              <p className="letter-notice">
                Enable JavaScript to use the composer, or{" "}
                <a href={contactMailto(email)}>open your email app</a>.
              </p>
            </noscript>
            <fieldset disabled={busy}>
              <legend className="sr-only">
                <T>Letter details</T>
              </legend>
              <div className="letter-fields">
                {(Object.keys(fields) as (keyof typeof fields)[]).map(
                  (field) => {
                    const detail = fields[field];
                    return (
                      <div
                        className={`letter-field letter-field-${field}`}
                        key={field}
                      >
                        <label htmlFor={`contact-${field}`}>
                          {t(detail.label)}
                        </label>
                        <input
                          id={`contact-${field}`}
                          name={field}
                          type={detail.type}
                          autoComplete={
                            "autoComplete" in detail
                              ? detail.autoComplete
                              : undefined
                          }
                          maxLength={letterLimits[field]}
                          value={letter[field]}
                          onChange={(event) =>
                            update(field, event.target.value)
                          }
                          aria-invalid={Boolean(errors[field])}
                          aria-describedby={
                            errors[field] ? `contact-${field}-error` : undefined
                          }
                          required
                        />
                        {errors[field] && (
                          <span
                            className="letter-field-error"
                            id={`contact-${field}-error`}
                          >
                            {t(errors[field])}
                          </span>
                        )}
                      </div>
                    );
                  },
                )}
                <div className="letter-field letter-field-message">
                  <div className="letter-message-label">
                    <label htmlFor="contact-message">
                      <T>Your message</T>
                    </label>
                    <span id="contact-message-count">
                      {letter.message.length} / {letterLimits.message}
                    </span>
                  </div>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={5}
                    maxLength={letterLimits.message}
                    value={letter.message}
                    onChange={(event) => update("message", event.target.value)}
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={
                      errors.message
                        ? "contact-message-error contact-message-count"
                        : "contact-message-count"
                    }
                    required
                  />
                  {errors.message && (
                    <span
                      className="letter-field-error"
                      id="contact-message-error"
                    >
                      {t(errors.message)}
                    </span>
                  )}
                </div>
              </div>
              <div hidden aria-hidden="true">
                <label htmlFor="contact-website">Leave this blank</label>
                <input
                  id="contact-website"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>
            </fieldset>

            <div className="letter-actions">
              {canSend ? (
                <button
                  type="submit"
                  className="letter-send"
                  aria-disabled={busy}
                  data-contact-action
                >
                  {busy ? (
                    <LoaderCircle
                      className="letter-loading"
                      size={16}
                      aria-hidden="true"
                    />
                  ) : (
                    <Stamp size={18} aria-hidden="true" />
                  )}
                  {busy ? <T>Sending…</T> : <T>Seal &amp; send</T>}
                  {!busy && (
                    <ArrowUpRight
                      size={16}
                      aria-hidden="true"
                      data-contact-arrow
                    />
                  )}
                </button>
              ) : (
                <a
                  className="letter-send"
                  href={fallback?.href}
                  data-contact-action
                >
                  <Mail size={16} aria-hidden="true" /> <T>Open email app</T>{" "}
                  <ArrowUpRight
                    size={16}
                    aria-hidden="true"
                    data-contact-arrow
                  />
                </a>
              )}
              <div className="letter-secondary">
                {(!canSend || error) && (
                  <button
                    type="button"
                    onClick={copyLetter}
                    disabled={!hasDraft || busy}
                  >
                    {copy === "copied" ? (
                      <Check size={15} aria-hidden="true" />
                    ) : (
                      <Copy size={15} aria-hidden="true" />
                    )}{" "}
                    <T>Copy letter</T>
                  </button>
                )}
                {hasDraft && (
                  <button
                    ref={discardButton}
                    type="button"
                    onClick={() => setConfirmDiscard(!confirmDiscard)}
                    aria-expanded={confirmDiscard}
                    disabled={busy}
                  >
                    <T>Discard draft</T>
                  </button>
                )}
              </div>
            </div>
            {confirmDiscard && (
              <div className="letter-discard" ref={discardPrompt}>
                <p>
                  <T>Discard this draft?</T>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDiscard(false);
                    discardButton.current?.focus();
                  }}
                >
                  <T>Keep writing</T>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clear();
                    form.current
                      ?.querySelector<HTMLInputElement>("#contact-name")
                      ?.focus();
                  }}
                >
                  <T>Discard</T>
                </button>
              </div>
            )}
            {error && (
              <p className="letter-notice" role="alert">
                {t(deliveryErrors[error])}{" "}
                <a href={fallback?.href}>
                  <T>Open email app</T>
                </a>
              </p>
            )}
            <p className="letter-note" role="status">
              {copy === "copied" ? (
                <T>Letter copied. Ready to paste into your email.</T>
              ) : copy === "failed" ? (
                <T>
                  Couldn’t copy automatically. You can copy your message
                  manually.
                </T>
              ) : hasDraft && !saved ? (
                <T>Your browser couldn’t save this draft.</T>
              ) : fallback?.needsCopy ? (
                <T>
                  Copy your letter before opening your email app to send it.
                </T>
              ) : !canSend ? (
                <T>
                  Your draft opens in your email app so you can send it there.
                </T>
              ) : hasDraft ? (
                <span className="letter-saved">
                  <Check size={15} aria-hidden="true" />
                  <T>Draft saved in this tab.</T>
                </span>
              ) : (
                <T>
                  Your draft stays in this tab until you send or discard it.
                </T>
              )}
            </p>
          </form>
        )}
      </div>
      <div className="letter-envelope-edge" aria-hidden="true" />
    </section>
  );
}
