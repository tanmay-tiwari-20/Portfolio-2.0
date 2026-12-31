export const DEFAULT_CONTACT_EMAIL = "workwithtakneekitanmay@gmail.com";

export const letterLimits = {
  name: 100,
  email: 254,
  subject: 160,
  message: 5000,
} as const;

export type LetterField = keyof typeof letterLimits;
export type Letter = Record<LetterField, string>;
export type LetterErrors = Partial<Record<LetterField, string>>;

export const emptyLetter: Letter = {
  name: "",
  email: "",
  subject: "",
  message: "",
};
export const letterFields = Object.keys(letterLimits) as LetterField[];

const required = {
  name: "Enter your name.",
  email: "Enter your reply email.",
  subject: "Add a subject.",
  message: "Write a message.",
};

export function normalizeLetter(letter: Letter): Letter {
  return {
    name: letter.name.trim(),
    email: letter.email.trim(),
    subject: letter.subject.trim(),
    message: letter.message.replace(/\r\n?/g, "\n").trim(),
  };
}

export function contactMailto(recipient: string) {
  const [local, domain] = recipient.split("@");
  return `mailto:${encodeURIComponent(local)}@${encodeURIComponent(domain)}`;
}

export function letterMailto(recipient: string, letter: Letter) {
  const address = contactMailto(recipient);
  const { name, email, subject, message } = normalizeLetter(letter);
  const safeSubject = subject.replace(/[\r\n\u2028\u2029]+/g, " ");
  const signature = [name, email].filter(Boolean).join(" · ");
  const body = [message, signature].filter(Boolean).join("\n\n");
  const escape = (value: string) =>
    encodeURIComponent(
      value.toWellFormed?.() ??
        value.replace(
          /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g,
          "\uFFFD",
        ),
    );
  const params = [
    safeSubject && `subject=${escape(safeSubject)}`,
    body && `body=${escape(body.replace(/\n/g, "\r\n"))}`,
  ].filter(Boolean);
  const href = params.length ? `${address}?${params.join("&")}` : address;
  // Leave room for older email clients and OS URL handlers with shorter limits.
  const needsCopy = href.length > 1800;
  return { href: needsCopy ? address : href, needsCopy };
}

// A single mailbox without a display name or any address-list separators.
export function isContactEmail(value: string) {
  return (
    value.length <= letterLimits.email &&
    /^[a-z0-9!#$%&'*+\-/=?^_`{|}~]+(?:\.[a-z0-9!#$%&'*+\-/=?^_`{|}~]+)*@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(
      value,
    )
  );
}

export function validateLetter(letter: Letter): LetterErrors {
  const clean = normalizeLetter(letter);
  const errors: LetterErrors = {};
  for (const field of letterFields) {
    if (!clean[field]) errors[field] = required[field];
    else if (letter[field].length > letterLimits[field])
      errors[field] = "This field is too long.";
    else if (field === "email" && !isContactEmail(clean.email))
      errors.email = "Enter a valid email address.";
    else if (field !== "message" && /[\r\n\u2028\u2029]/u.test(letter[field]))
      errors[field] = "Keep this field on one line.";
  }
  return errors;
}

export function parseLetter(value: unknown): Letter | null {
  if (!value || typeof value !== "object") return null;
  const object = value as Record<string, unknown>;
  if (!letterFields.every((field) => typeof object[field] === "string"))
    return null;
  return {
    name: object.name as string,
    email: object.email as string,
    subject: object.subject as string,
    message: object.message as string,
  };
}

export function isLetterId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  );
}
