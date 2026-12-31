"use client";

import { useEffect, useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import { isCloudinaryImageUrl } from "@/lib/cloudinary/image-url";
import { DEFAULT_PORTRAIT } from "@/lib/page-images";
import type { Profile } from "@/lib/validators/schemas";

const DEFAULT_AVATAR_URL = DEFAULT_PORTRAIT.url;

export default function ProfileEditor({
  profile,
  saving,
  error,
  onDirtyChange,
  onSave,
}: {
  profile: Profile | null;
  saving: boolean;
  error: string;
  onDirtyChange: (dirty: boolean) => void;
  onSave: (patch: Partial<Profile>) => Promise<boolean>;
}) {
  const [name, setName] = useState(profile?.name ?? "Tanmay Tiwari");
  const [role, setRole] = useState(
    profile?.role ?? "Creative Developer & Community Builder",
  );
  const [heroTitle, setHeroTitle] = useState(
    profile?.heroTitle ?? "With great code comes great possibility.",
  );
  const [tagline, setTagline] = useState(
    profile?.tagline ?? "Making the web a little more human.",
  );
  const [location, setLocation] = useState(
    profile?.location ?? "New Delhi, India",
  );
  const [email, setEmail] = useState(
    profile?.email ?? "workwithtakneekitanmay@gmail.com",
  );
  const [availableForWork, setAvailableForWork] = useState(
    profile?.availableForWork ?? false,
  );
  const [avatarUrl, setAvatarUrl] = useState(
    profile?.avatar?.url ?? DEFAULT_AVATAR_URL,
  );
  const [avatarAlt, setAvatarAlt] = useState(
    profile?.avatar?.alt ?? "Tanmay Tiwari — Creative Developer",
  );

  const initialSnapshot = JSON.stringify({
    name: profile?.name ?? "Tanmay Tiwari",
    role: profile?.role ?? "Creative Developer & Community Builder",
    heroTitle: profile?.heroTitle ?? "With great code comes great possibility.",
    tagline: profile?.tagline ?? "Making the web a little more human.",
    location: profile?.location ?? "New Delhi, India",
    email: profile?.email ?? "workwithtakneekitanmay@gmail.com",
    availableForWork: profile?.availableForWork ?? false,
    avatarUrl: profile?.avatar?.url ?? DEFAULT_AVATAR_URL,
    avatarAlt: profile?.avatar?.alt ?? "Tanmay Tiwari — Creative Developer",
  });

  const currentSnapshot = JSON.stringify({
    name,
    role,
    heroTitle,
    tagline,
    location,
    email,
    availableForWork,
    avatarUrl,
    avatarAlt,
  });

  const dirty = currentSnapshot !== initialSnapshot;
  const trimmedAvatar = avatarUrl.trim();
  const invalidAvatar =
    Boolean(trimmedAvatar) && !isCloudinaryImageUrl(trimmedAvatar);

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  function resetToSaved() {
    setName(profile?.name ?? "Tanmay Tiwari");
    setRole(profile?.role ?? "Creative Developer & Community Builder");
    setHeroTitle(
      profile?.heroTitle ?? "With great code comes great possibility.",
    );
    setTagline(profile?.tagline ?? "Making the web a little more human.");
    setLocation(profile?.location ?? "New Delhi, India");
    setEmail(profile?.email ?? "workwithtakneekitanmay@gmail.com");
    setAvailableForWork(profile?.availableForWork ?? false);
    setAvatarUrl(profile?.avatar?.url ?? DEFAULT_AVATAR_URL);
    setAvatarAlt(profile?.avatar?.alt ?? "Tanmay Tiwari — Creative Developer");
  }

  return (
    <section
      className="admin-content-card"
      aria-labelledby="profile-editor-title"
    >
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="profile-editor-title" className="display text-2xl">
            Profile details & default portrait
          </h2>
          <p className="form-help-text mt-1">
            Update your profile and the default portrait used by sections
            without a custom image.
          </p>
        </div>
        {dirty && (
          <button
            type="button"
            className="filter-chip inline-flex items-center gap-1.5"
            disabled={saving}
            onClick={resetToSaved}
          >
            <RotateCcw size={14} aria-hidden="true" /> Discard changes
          </button>
        )}
      </div>

      {error && (
        <p className="form-error-text mb-4" role="alert">
          {error}
        </p>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!dirty || saving || invalidAvatar || !trimmedAvatar) return;
          void onSave({
            name: name.trim(),
            role: role.trim(),
            heroTitle: heroTitle.trim(),
            tagline: tagline.trim(),
            location: location.trim(),
            email: email.trim(),
            availableForWork,
            avatar: {
              url: trimmedAvatar,
              alt: avatarAlt.trim() || `Portrait of ${name.trim()}`,
            },
          });
        }}
      >
        <fieldset className="space-y-6" disabled={saving}>
          <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
            <div className="space-y-3 rounded-xl border border-[#2d2d33] bg-[#141417] p-4">
              <span className="form-note block">Default portrait preview</span>
              <div className="aspect-[4/5] w-full overflow-hidden rounded-lg border border-[#2d2d33] bg-[#0b0b0d]">
                {trimmedAvatar && !invalidAvatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={trimmedAvatar}
                    alt={avatarAlt || "Hero portrait preview"}
                    className="size-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className="flex size-full items-center justify-center text-xs text-[#909099]">
                    Enter a valid Cloudinary link
                  </div>
                )}
              </div>
              <p className="form-help-text">
                Displayed in the Home Hero and used as the first footer slide
                fallback.
              </p>
            </div>

            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="form-label">
                  Hero Portrait Cloudinary URL
                  <input
                    type="url"
                    className="form-input"
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    placeholder="https://res.cloudinary.com/your-cloud/image/upload/..."
                    aria-invalid={invalidAvatar}
                    required
                  />
                  {invalidAvatar && (
                    <span className="form-error-text" role="alert">
                      Enter a valid HTTPS Cloudinary image URL.
                    </span>
                  )}
                </label>

                <label className="form-label">
                  Portrait Alt Text
                  <input
                    type="text"
                    className="form-input"
                    value={avatarAlt}
                    maxLength={300}
                    onChange={(e) => setAvatarAlt(e.target.value)}
                    placeholder="Tanmay Tiwari — Creative Developer"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="form-label">
                  Full Name
                  <input
                    type="text"
                    className="form-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </label>

                <label className="form-label">
                  Role / Kicker
                  <input
                    type="text"
                    className="form-input"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    required
                  />
                </label>
              </div>

              <label className="form-label">
                Hero Manifesto
                <input
                  type="text"
                  className="form-input"
                  value={heroTitle}
                  onChange={(e) => setHeroTitle(e.target.value)}
                  required
                />
              </label>

              <label className="form-label">
                Hero Tagline
                <input
                  type="text"
                  className="form-input"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  required
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="form-label">
                  Location
                  <input
                    type="text"
                    className="form-input"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    required
                  />
                </label>

                <label className="form-label">
                  Contact Email
                  <input
                    type="email"
                    className="form-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </label>
              </div>
              <label className="flex min-h-11 items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  className="size-5"
                  checked={availableForWork}
                  onChange={(event) =>
                    setAvailableForWork(event.target.checked)
                  }
                />
                Show “Available for work” on the contact page
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-[#2d2d33] pt-4">
            <button
              type="submit"
              className="button button-primary"
              disabled={!dirty || saving || invalidAvatar || !trimmedAvatar}
            >
              <Check size={16} aria-hidden="true" />
              {saving ? "Saving…" : "Save hero & profile"}
            </button>
          </div>
        </fieldset>
      </form>
    </section>
  );
}
