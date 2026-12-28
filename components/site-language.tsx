"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Check, ChevronDown, Languages } from "lucide-react";
import { translate } from "@/lib/site-copy";

const languages = {
  auto: "Auto",
  en: "English",
  "hi-Latn": "Hinglish",
  hi: "हिन्दी",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
};
type Preference = keyof typeof languages;
const key = "portfolio:language";
let sessionPreference: Preference | undefined;

function subscribe(notify: () => void) {
  window.addEventListener(key, notify);
  window.addEventListener("storage", notify);
  window.addEventListener("languagechange", notify);
  return () => {
    window.removeEventListener(key, notify);
    window.removeEventListener("storage", notify);
    window.removeEventListener("languagechange", notify);
  };
}

function preference(): Preference {
  if (sessionPreference) return sessionPreference;
  try {
    const value =
      localStorage.getItem(key) ??
      localStorage.getItem("portfolio:delhi-language");
    if (value && Object.hasOwn(languages, value)) return value as Preference;
  } catch {
    /* Storage can be disabled. */
  }
  return "auto";
}

function resolveLanguage() {
  const selected = preference();
  if (selected !== "auto") return selected;
  for (const locale of navigator.languages.length
    ? navigator.languages
    : [navigator.language]) {
    const [language, region] = locale.toLowerCase().split("-");
    if (
      (language === "en" && region === "in") ||
      (language === "hi" && region === "latn")
    )
      return "hi-Latn";
    if (
      language === "hi" ||
      language === "en" ||
      language === "es" ||
      language === "fr" ||
      language === "de"
    )
      return language;
  }
  return "en";
}

export function useSiteLanguage() {
  return useSyncExternalStore(subscribe, resolveLanguage, () => "en" as const);
}

export function useText() {
  const language = useSiteLanguage();
  return (text: string) => translate(text, language);
}

export function T({ children }: { children: string }) {
  return useText()(children);
}

export function LanguagePicker() {
  const value = useSyncExternalStore(
    subscribe,
    preference,
    () => "auto" as const,
  );
  const language = useSiteLanguage();
  const t = useText();
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const options = Object.keys(languages) as Preference[];
  useEffect(() => {
    if (!expanded) return;
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setExpanded(false);
    }
    document.addEventListener("pointerdown", outside);
    root.current
      ?.querySelector<HTMLElement>('[aria-checked="true"]')
      ?.focus({ preventScroll: true });
    return () => document.removeEventListener("pointerdown", outside);
  }, [expanded]);
  function close() {
    setExpanded(false);
    button.current?.focus({ preventScroll: true });
  }
  function select(next: Preference) {
    try {
      localStorage.setItem(key, next);
      sessionPreference = undefined;
    } catch {
      sessionPreference = next;
    }
    window.dispatchEvent(new Event(key));
    close();
  }
  return (
    <div
      className="site-language"
      ref={root}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setExpanded(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && expanded) {
          event.stopPropagation();
          close();
        }
      }}
    >
      <button
        ref={button}
        type="button"
        aria-controls={id}
        aria-expanded={expanded}
        aria-haspopup="menu"
        aria-label={`${t("Language")}: ${languages[language]}`}
        onClick={() => setExpanded(!expanded)}
      >
        <Languages size={17} aria-hidden="true" />
        {languages[language]}
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      {expanded && (
        <div
          className="language-options"
          role="menu"
          id={id}
          aria-label={t("Language")}
        >
          <strong>{t("Language")}</strong>
          {options.map((code, i) => (
            <button
              type="button"
              role="menuitemradio"
              key={code}
              aria-checked={value === code}
              tabIndex={value === code ? 0 : -1}
              onClick={() => select(code)}
              onKeyDown={(event) => {
                const destination: Record<string, number> = {
                  ArrowUp: (i + options.length - 1) % options.length,
                  ArrowDown: (i + 1) % options.length,
                  Home: 0,
                  End: options.length - 1,
                };
                if (Object.hasOwn(destination, event.key)) {
                  event.preventDefault();
                  event.currentTarget.parentElement
                    ?.querySelectorAll("button")
                    [destination[event.key]]?.focus();
                }
              }}
            >
              <small>
                {code === "auto" ? (
                  <Languages size={15} />
                ) : code === "hi-Latn" ? (
                  "HI+"
                ) : (
                  code.toUpperCase()
                )}
              </small>
              <span lang={code === "auto" ? language : code}>
                {code === "auto" ? t("Use browser language") : languages[code]}
              </span>
              {value === code && <Check size={17} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
