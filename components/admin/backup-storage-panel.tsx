"use client";

import { useEffect, useRef, useState } from "react";
import {
  Cloud,
  Database,
  Download,
  LoaderCircle,
  RefreshCw,
  Upload,
} from "lucide-react";

export interface MongoStatus {
  success: boolean;
  message: string;
  dbName: string;
  uriMasked: string;
  collections: string[];
}

const BACKUP_KEYS = [
  "profile",
  "experiences",
  "projects",
  "events",
  "hackathons",
  "socials",
  "settings",
] as const;

type BackupPreview = {
  fileName: string;
  payload: Record<string, unknown[]>;
  counts: { key: string; count: number }[];
};

export default function BackupStoragePanel({
  dbStatus,
  testingDb,
  onTestDb,
  onConfirm,
  onImported,
  onNotify,
}: {
  dbStatus: MongoStatus | null;
  testingDb: boolean;
  onTestDb: () => Promise<void>;
  onConfirm: (title: string, message: string, action: string) => Promise<boolean>;
  onImported: () => Promise<void>;
  onNotify: (message: string, type: "success" | "error") => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [cloudinaryConfigured, setCloudinaryConfigured] = useState<
    boolean | null
  >(null);
  const [preview, setPreview] = useState<BackupPreview | null>(null);
  const [parseError, setParseError] = useState("");
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    let active = true;
    void fetch("/api/admin/media")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.configured === "boolean") {
          setCloudinaryConfigured(data.configured);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    setParseError("");
    setPreview(null);
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("Backup file must be a JSON object.");
      }
      const payload: Record<string, unknown[]> = {};
      const counts: { key: string; count: number }[] = [];
      for (const key of BACKUP_KEYS) {
        if (key in parsed) {
          if (!Array.isArray(parsed[key])) {
            throw new Error(`Invalid backup: "${key}" must be an array.`);
          }
          payload[key] = parsed[key];
          counts.push({ key, count: parsed[key].length });
        }
      }
      if (counts.length === 0) {
        throw new Error(
          "No recognized portfolio collections found in this JSON file.",
        );
      }
      setPreview({ fileName: file.name, payload, counts });
    } catch (error) {
      setParseError(
        error instanceof Error
          ? error.message
          : "Could not read backup JSON file.",
      );
    }
  }

  async function runImport() {
    if (!preview || importing) return;
    const summary = preview.counts
      .map((entry) => `${entry.key} (${entry.count})`)
      .join(", ");
    const ok = await onConfirm(
      "Restore backup?",
      `This will replace the following collections from ${preview.fileName}: ${summary}. Existing items in those collections will be overwritten.`,
      "Restore backup",
    );
    if (!ok) return;

    setImporting(true);
    try {
      const res = await fetch("/api/admin/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(preview.payload),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Backup import failed.");
      }
      setPreview(null);
      onNotify("Backup restored. Refreshing workspace content…", "success");
      await onImported();
    } catch (error) {
      onNotify(
        error instanceof Error ? error.message : "Backup import failed.",
        "error",
      );
    } finally {
      setImporting(false);
    }
  }

  const dbConnected = Boolean(dbStatus?.success);
  const usingLocalJson = dbStatus && !dbStatus.success && dbStatus.uriMasked === "Not configured";

  return (
    <section
      className="admin-backup-panel"
      aria-labelledby="admin-system-health-title"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 id="admin-system-health-title" className="text-base font-semibold">
            System health &amp; backups
          </h3>
          <p className="form-help-text">
            Monitor storage services, export a full JSON snapshot, or restore
            from a previous backup.
          </p>
        </div>
        <button
          type="button"
          className="button button-secondary"
          disabled={testingDb}
          onClick={() => void onTestDb()}
        >
          <RefreshCw
            size={15}
            className={testingDb ? "admin-spin" : ""}
            aria-hidden="true"
          />
          {testingDb ? "Checking…" : "Check storage"}
        </button>
      </div>

      <div className="admin-backup-grid">
        <div className="admin-backup-card">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-medium">
              <Database size={16} aria-hidden="true" /> Content storage
            </span>
            <span
              className={`admin-badge ${
                dbConnected
                  ? "admin-badge-published"
                  : usingLocalJson
                    ? "admin-badge-upcoming"
                    : "admin-badge-draft"
              }`}
            >
              {dbConnected
                ? "MongoDB"
                : usingLocalJson
                  ? "Local JSON"
                  : dbStatus
                    ? "Unavailable"
                    : "Checking…"}
            </span>
          </div>
          <p className="form-help-text">
            {dbStatus?.message || "Checking active content adapter…"}
          </p>
        </div>

        <div className="admin-backup-card">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-medium">
              <Cloud size={16} aria-hidden="true" /> Cloudinary media
            </span>
            <span
              className={`admin-badge ${
                cloudinaryConfigured
                  ? "admin-badge-published"
                  : "admin-badge-draft"
              }`}
            >
              {cloudinaryConfigured === null
                ? "Checking…"
                : cloudinaryConfigured
                  ? "Configured"
                  : "URL-only mode"}
            </span>
          </div>
          <p className="form-help-text">
            {cloudinaryConfigured
              ? "Direct uploads and media library browsing are ready."
              : "Direct upload env vars are not set. You can still paste public Cloudinary URLs."}
          </p>
        </div>

        <div className="admin-backup-card">
          <span className="font-medium">Backup &amp; restore</span>
          <div className="flex flex-wrap gap-2">
            <a href="/api/admin/export" className="button button-secondary">
              <Download size={15} aria-hidden="true" /> Export JSON
            </a>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(event) => void handleFileSelect(event)}
            />
            <button
              type="button"
              className="button button-secondary"
              disabled={importing}
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={15} aria-hidden="true" /> Import JSON
            </button>
          </div>
          {parseError && (
            <p className="form-error-text" role="alert">
              {parseError}
            </p>
          )}
          {preview && (
            <div className="space-y-2 rounded-lg border border-[#3a3a44] bg-[#17171b] p-3">
              <p className="text-xs font-medium text-[#f6f3f0]">
                Ready to restore: {preview.fileName}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {preview.counts.map((entry) => (
                  <span key={entry.key} className="tag-pill">
                    {entry.key}: {entry.count}
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  className="button button-primary"
                  disabled={importing}
                  onClick={() => void runImport()}
                >
                  {importing ? (
                    <LoaderCircle
                      size={15}
                      className="admin-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Upload size={15} aria-hidden="true" />
                  )}
                  {importing ? "Restoring…" : "Confirm restore"}
                </button>
                <button
                  type="button"
                  className="button button-secondary"
                  disabled={importing}
                  onClick={() => setPreview(null)}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
