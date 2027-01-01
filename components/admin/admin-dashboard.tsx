"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FolderKanban,
  Briefcase,
  Image as ImageIcon,
  Trophy,
  Users,
  Share2,
  AlertCircle,
  RefreshCw,
  User,
  Camera,
  Sparkles,
  PanelBottom,
} from "lucide-react";
import AdminShell, { type NavSectionItem } from "@/components/admin/admin-shell";
import type { MongoStatus } from "@/components/admin/backup-storage-panel";
import AboutGalleryEditor, {
  aboutEditorSections,
} from "@/components/admin/about-gallery-editor";
import EventsManager, {
  createEmptyEvent,
} from "@/components/admin/events-manager";
import ExperienceManager, {
  createEmptyExperience,
} from "@/components/admin/experience-manager";
import HackathonMomentsEditor from "@/components/admin/hackathon-moments-editor";
import HackathonsManager, {
  createEmptyHackathon,
} from "@/components/admin/hackathons-manager";
import HackShastraMediaEditor from "@/components/admin/hackshastra-media-editor";
import HomeFooterEditor from "@/components/admin/home-footer-editor";
import PageImageEditor, {
  placementSettings,
  type PlacementTab,
} from "@/components/admin/page-image-editor";
import ProfileEditor from "@/components/admin/profile-editor";
import ProjectsManager, {
  createEmptyProject,
} from "@/components/admin/projects-manager";
import SocialsManager from "@/components/admin/socials-manager";
import {
  WorkspaceOverview,
  workspacePages,
  type PageEditorTab,
} from "@/components/admin/workspace-pages";
import { homeFooterDefaults } from "@/lib/page-images";
import { prepareEventPatch } from "@/lib/event-admin";
import { publicPages } from "@/lib/site";
import type {
  Project,
  Experience,
  Profile,
  Hackathon,
  CommunityEvent,
  SocialLink,
  SiteSettings,
} from "@/lib/validators/schemas";

type Tab = PageEditorTab | "overview" | "experience";

const tabIds = new Set<string>([
  "overview",
  "experience",
  ...workspacePages.flatMap(({ editors }) => editors.map(([id]) => id)),
]);

function tabFromHash(hash: string): Tab | null {
  if (!hash) return "overview";
  if (tabIds.has(hash)) return hash as Tab;
  return Object.hasOwn(aboutEditorSections, hash) ? "about" : null;
}

export default function AdminDashboard() {
  const router = useRouter();
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");
  const [settingsDirty, setSettingsDirty] = useState(false);
  const [settingsBusy, setSettingsBusy] = useState(false);
  const [editorRevision, setEditorRevision] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const mutation = useRef(false);
  const [initialDraftText, setInitialDraftText] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [confirmation, setConfirmation] = useState<{
    title: string;
    message: string;
    action: string;
    resolve: (answer: boolean) => void;
  } | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  // Collections state
  const [projects, setProjects] = useState<Project[]>([]);
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [hackathons, setHackathons] = useState<Hackathon[]>([]);
  const [events, setEvents] = useState<CommunityEvent[]>([]);
  const [socials, setSocials] = useState<SocialLink[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);

  // Database connection status
  const [dbStatus, setDbStatus] = useState<MongoStatus | null>(null);
  const [testingDb, setTestingDb] = useState(false);

  // Modals state
  const [editingProject, setEditingProject] = useState<Partial<Project> | null>(
    null,
  );
  const [projectUploading, setProjectUploading] = useState(false);
  const projectUploadBusy = useRef(false);
  const [editingExperience, setEditingExperience] =
    useState<Partial<Experience> | null>(null);
  const [editingHackathon, setEditingHackathon] =
    useState<Partial<Hackathon> | null>(null);
  const [editingEvent, setEditingEvent] =
    useState<Partial<CommunityEvent> | null>(null);
  const [editingSocial, setEditingSocial] =
    useState<Partial<SocialLink> | null>(null);

  const draft =
    editingProject ||
    editingExperience ||
    editingHackathon ||
    editingEvent ||
    editingSocial;
  const isModalOpen = Boolean(draft);
  const draftText = draft ? JSON.stringify(draft) : null;

  useEffect(() => {
    if (draftText !== null && initialDraftText === null) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setInitialDraftText(draftText);
    }
    if (draftText === null && initialDraftText !== null) {
      setInitialDraftText(null);
    }
  }, [draftText, initialDraftText]);

  const isDraftDirty = Boolean(
    draftText && initialDraftText !== null && draftText !== initialDraftText,
  );

  const ask = useCallback((title: string, message: string, action: string) => {
    return new Promise<boolean>((resolve) =>
      setConfirmation({ title, message, action, resolve }),
    );
  }, []);

  function answerConfirmation(answer: boolean) {
    confirmation?.resolve(answer);
    setConfirmation(null);
  }

  function clearEditors() {
    setFormError("");
    setEditingProject(null);
    projectUploadBusy.current = false;
    setProjectUploading(false);
    setEditingExperience(null);
    setEditingHackathon(null);
    setEditingEvent(null);
    setEditingSocial(null);
  }

  async function closeEditor() {
    if (mutation.current || projectUploadBusy.current) return;
    if (
      isDraftDirty &&
      !(await ask(
        "Discard changes?",
        "Your unsaved edits will be lost. Keep editing to save them first.",
        "Discard changes",
      ))
    ) {
      return;
    }
    clearEditors();
  }

  useEffect(() => {
    if (!isModalOpen && !settingsDirty && !settingsBusy) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isModalOpen, settingsDirty, settingsBusy]);

  const showToast = useCallback(
    (message: string, type: "success" | "error" = "success") => {
      setToast({ message, type });
      if (toastTimer.current) clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(
        () => setToast(null),
        type === "error" ? 12000 : 5000,
      );
    },
    [],
  );

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  const loadAllData = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const collections = [
        "projects",
        "experiences",
        "profile",
        "hackathons",
        "events",
        "socials",
        "settings",
      ];
      const results = await Promise.all(
        collections.map(async (collection) => {
          const response = await fetch(
            "/api/admin/content?collection=" + collection,
          );
          if (!response.ok) {
            throw new Error(
              response.status === 401
                ? "Your session has expired. Sign in again to continue."
                : "Content could not be loaded. Please try again.",
            );
          }
          return response.json();
        }),
      );
      setProjects(results[0]);
      setExperiences(results[1]);
      setProfile(results[2][0] || null);
      setHackathons(results[3]);
      setEvents(results[4]);
      setSocials(results[5]);
      setSettings(results[6][0] || null);
      setLoaded(true);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Content could not be loaded.";
      setLoadError(message);
      showToast(message, "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadAllData();
    void fetch("/api/admin/database")
      .then((response) => (response.ok ? response.json() : null))
      .then(setDbStatus)
      .catch(() => {});
  }, [loadAllData]);

  const checkMongoStatus = async () => {
    setTestingDb(true);
    try {
      const res = await fetch("/api/admin/database");
      const data = await res.json();
      setDbStatus(data);
      if (!res.ok) throw new Error();
      if (data.success || data.uriMasked === "Not configured") {
        showToast(
          data.success
            ? "Database connection verified."
            : "Local content storage is active.",
        );
      } else {
        showToast(data.message || "MongoDB connection failed", "error");
      }
    } catch {
      showToast("Could not verify database status", "error");
    } finally {
      setTestingDb(false);
    }
  };

  const saveItem = async <T extends { id?: string }>(
    collection: string,
    item: T,
    isNew: boolean,
  ) => {
    if (mutation.current) return false;
    mutation.current = true;
    setFormError("");
    setLoading(true);
    try {
      const method = isNew ? "POST" : "PATCH";
      const body = isNew
        ? { collection, item }
        : {
            collection,
            id: item.id,
            patch:
              collection === "events"
                ? prepareEventPatch(item as Partial<CommunityEvent>)
                : item,
          };

      const res = await fetch("/api/admin/content", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        const fieldErrors = err?.details?.fieldErrors as
          | Record<string, string[]>
          | undefined;
        const validationMessage = fieldErrors
          ? Object.entries(fieldErrors)
              .flatMap(([field, messages]) =>
                messages.map((message) => `${field}: ${message}`),
              )
              .join("; ")
          : "";
        throw new Error(
          [err?.error || "Save operation failed", validationMessage]
            .filter(Boolean)
            .join(" — "),
        );
      }

      const saved = await res.json();
      const merge = <R extends { id: string }>(rows: R[]) =>
        isNew
          ? [...rows, saved]
          : rows.map((row) => (row.id === saved.id ? saved : row));
      if (collection === "projects") setProjects(merge);
      if (collection === "experiences") setExperiences(merge);
      if (collection === "hackathons") setHackathons(merge);
      if (collection === "events") setEvents(merge);
      if (collection === "socials") setSocials(merge);
      if (collection === "profile") setProfile(saved);
      if (collection === "settings") setSettings(saved);
      showToast("Saved. Your portfolio is up to date.");
      return true;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Save operation failed";
      setFormError(message);
      showToast(message, "error");
      return false;
    } finally {
      mutation.current = false;
      setLoading(false);
    }
  };

  const deleteItem = async (collection: string, id: string, name: string) => {
    if (
      mutation.current ||
      !(await ask(
        "Delete this item?",
        `“${name}” will be removed from your portfolio. This cannot be undone.`,
        "Delete item",
      ))
    ) {
      return;
    }
    mutation.current = true;
    setLoading(true);
    try {
      const res = await fetch("/api/admin/content", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collection, id }),
      });
      if (!res.ok) throw new Error("Delete failed");
      showToast(`Removed "${name}". Live site updated.`);
      const remove = <R extends { id: string }>(rows: R[]) =>
        rows.filter((row) => row.id !== id);
      if (collection === "projects") setProjects(remove);
      if (collection === "experiences") setExperiences(remove);
      if (collection === "hackathons") setHackathons(remove);
      if (collection === "events") setEvents(remove);
      if (collection === "socials") setSocials(remove);
    } catch {
      showToast("Could not complete delete operation", "error");
    } finally {
      mutation.current = false;
      setLoading(false);
    }
  };

  const toggleField = async (
    collection: string,
    id: string,
    field: string,
    currentValue: boolean,
  ) => {
    await saveItem(collection, { id, [field]: !currentValue }, false);
  };

  const sections: NavSectionItem[] = [
    {
      id: "projects",
      label: "Projects",
      group: "content",
      icon: FolderKanban,
      count: projects.length,
    },
    {
      id: "experience",
      label: "Experience",
      group: "content",
      icon: Briefcase,
      count: experiences.length,
    },
    {
      id: "hackathons",
      label: "Hackathons",
      group: "content",
      icon: Trophy,
      count: hackathons.length,
    },
    {
      id: "events",
      label: "Community events",
      group: "content",
      icon: Users,
      count: events.length,
    },
    {
      id: "socials",
      label: "Social links",
      group: "content",
      icon: Share2,
      count: socials.length,
    },
    { id: "profile", label: "Profile details", group: "media", icon: User },
    { id: "about", label: "About & images", group: "media", icon: ImageIcon },
    {
      id: "hackathon-photos",
      label: "Hackathon photos",
      group: "media",
      icon: Camera,
    },
    {
      id: "hackshastra-media",
      label: "HackShastra media",
      group: "media",
      icon: Sparkles,
    },
    { id: "footer", label: "Home footer", group: "media", icon: PanelBottom },
  ];

  const activePage = workspacePages.find(({ editors }) =>
    editors.some(([id]) => id === activeTab),
  );
  const placementTab = Object.hasOwn(placementSettings, activeTab)
    ? (activeTab as PlacementTab)
    : null;
  const activeLabel =
    sections.find(({ id }) => id === activeTab)?.label ??
    activePage?.editors.find(([id]) => id === activeTab)?.[1] ??
    "Pages & images";

  const saveSettings = (patch: Partial<SiteSettings>) =>
    saveItem(
      "settings",
      settings
        ? { id: settings.id, ...patch }
        : {
            title: publicPages.home.title,
            description: publicPages.home.description,
            ...patch,
          },
      !settings,
    );

  async function canLeave() {
    if (mutation.current || settingsBusy) return false;
    if (
      (settingsDirty || isDraftDirty) &&
      !(await ask(
        "Discard changes?",
        "You have unsaved edits. Save them before leaving, or discard them to continue.",
        "Discard changes",
      ))
    ) {
      return false;
    }
    clearEditors();
    setSettingsDirty(false);
    return true;
  }

  async function navigate(tab: Tab) {
    if (tab === activeTab) return;
    if (!(await canLeave())) return;
    setActiveTab(tab);
    window.history.pushState(null, "", "#" + tab);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  async function handleQuickAdd(
    target: "projects" | "events" | "experience" | "hackathons",
  ) {
    await navigate(target);
    if (target === "projects") setEditingProject(createEmptyProject());
    if (target === "events") setEditingEvent(createEmptyEvent());
    if (target === "experience") setEditingExperience(createEmptyExperience());
    if (target === "hackathons") setEditingHackathon(createEmptyHackathon());
  }

  useEffect(() => {
    const initial = tabFromHash(window.location.hash.slice(1));
    if (initial && initial !== "overview") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setActiveTab(initial);
    }
  }, []);

  useEffect(() => {
    const onBack = () => {
      const next = tabFromHash(window.location.hash.slice(1));
      if (!next || next === activeTab) return;
      if (settingsBusy || mutation.current || settingsDirty || isModalOpen) {
        window.history.pushState(null, "", "#" + activeTab);
        showToast(
          "Save or close your current editor before navigating back.",
          "error",
        );
        return;
      }
      setActiveTab(next);
      setFormError("");
    };
    window.addEventListener("popstate", onBack);
    window.addEventListener("hashchange", onBack);
    return () => {
      window.removeEventListener("popstate", onBack);
      window.removeEventListener("hashchange", onBack);
    };
  }, [activeTab, settingsBusy, settingsDirty, isModalOpen, showToast]);

  useEffect(() => {
    const anchor = window.location.hash.slice(1);
    if (
      loaded &&
      activeTab === "about" &&
      Object.hasOwn(aboutEditorSections, anchor)
    ) {
      document.getElementById(anchor)?.scrollIntoView();
    }
  }, [activeTab, loaded]);

  async function refreshContent() {
    if (loading || !(await canLeave())) return;
    setEditorRevision((revision) => revision + 1);
    await loadAllData();
  }

  async function logout() {
    if (loggingOut || !(await canLeave())) return;
    setLoggingOut(true);
    try {
      const response = await fetch("/api/admin/login", { method: "DELETE" });
      if (!response.ok) throw new Error();
      router.replace("/secret-admin/login");
      router.refresh();
    } catch {
      showToast("Could not sign out. Please try again.", "error");
      setLoggingOut(false);
    }
  }

  const overviewCounts = {
    projects: {
      total: projects.length,
      drafts: projects.filter((p) => !p.isPublished).length,
    },
    experiences: {
      total: experiences.length,
      drafts: experiences.filter((e) => !e.isPublished).length,
    },
    hackathons: {
      total: hackathons.length,
      drafts: hackathons.filter((h) => !h.isPublished).length,
    },
    events: {
      total: events.length,
      drafts: events.filter((e) => !e.isPublished).length,
    },
    socials: {
      total: socials.length,
      drafts: socials.filter((s) => !s.isPublished).length,
    },
  };

  return (
    <AdminShell
      activeTab={activeTab}
      activeLabel={activeLabel}
      activePage={activePage}
      sections={sections}
      loaded={loaded}
      loading={loading}
      settingsBusy={settingsBusy}
      hasUnsavedChanges={settingsDirty || isDraftDirty}
      loggingOut={loggingOut}
      toast={toast}
      confirmation={confirmation}
      onDismissToast={() => setToast(null)}
      onAnswerConfirmation={answerConfirmation}
      onNavigate={(tab) => void navigate(tab as Tab)}
      onRefresh={() => void refreshContent()}
      onLogout={() => void logout()}
    >
      {loadError && (
        <div role="alert" className="admin-empty mb-6">
          <AlertCircle size={22} aria-hidden="true" />
          <p>{loadError}</p>
          <button
            type="button"
            className="button button-secondary"
            disabled={loading}
            onClick={() => void refreshContent()}
          >
            Retry
          </button>
          <Link
            className="text-link"
            href="/secret-admin/login"
            target="_blank"
          >
            Sign in again
          </Link>
        </div>
      )}

      {!loaded && !loadError && (
        <div role="status" className="admin-empty">
          <RefreshCw className="admin-spin" size={24} aria-hidden="true" />
          <p>Loading your portfolio content…</p>
        </div>
      )}

      {loaded && (
        <>
          {activeTab === "overview" && (
            <WorkspaceOverview
              counts={overviewCounts}
              dbStatus={dbStatus}
              testingDb={testingDb}
              onNavigate={(tab) => void navigate(tab)}
              onQuickAdd={(collection) => void handleQuickAdd(collection)}
              onTestDb={checkMongoStatus}
              onConfirm={ask}
              onImported={async () => {
                setEditorRevision((r) => r + 1);
                await loadAllData();
              }}
              onNotify={showToast}
            />
          )}

          {placementTab && (
            <PageImageEditor
              key={`${placementTab}-${editorRevision}`}
              tab={placementTab}
              profile={profile}
              projects={projects}
              settings={settings}
              saving={loading}
              error={formError}
              onDirtyChange={setSettingsDirty}
              onSave={(images) =>
                saveSettings({ [placementSettings[placementTab]]: images })
              }
            />
          )}

          {activeTab === "projects" && (
            <ProjectsManager
              projects={projects}
              loading={loading}
              formError={formError}
              editing={editingProject}
              onEdit={setEditingProject}
              onCloseEdit={() => void closeEditor()}
              onSave={(item, isNew) => saveItem("projects", item, isNew)}
              onDelete={(id, name) => void deleteItem("projects", id, name)}
              onToggleField={(id, field, val) =>
                void toggleField("projects", id, field, val)
              }
              onReorder={setProjects}
              onNotify={showToast}
              uploading={projectUploading}
              onUploadingChange={(busy) => {
                projectUploadBusy.current = busy;
                setProjectUploading(busy);
              }}
            />
          )}

          {activeTab === "experience" && (
            <ExperienceManager
              experiences={experiences}
              loading={loading}
              formError={formError}
              editing={editingExperience}
              onEdit={setEditingExperience}
              onCloseEdit={() => void closeEditor()}
              onSave={(item, isNew) => saveItem("experiences", item, isNew)}
              onDelete={(id, name) => void deleteItem("experiences", id, name)}
              onToggleField={(id, field, val) =>
                void toggleField("experiences", id, field, val)
              }
              onReorder={setExperiences}
              onNotify={showToast}
            />
          )}

          {activeTab === "hackathons" && (
            <HackathonsManager
              hackathons={hackathons}
              loading={loading}
              formError={formError}
              editing={editingHackathon}
              onEdit={setEditingHackathon}
              onCloseEdit={() => void closeEditor()}
              onSave={(item, isNew) => saveItem("hackathons", item, isNew)}
              onDelete={(id, name) => void deleteItem("hackathons", id, name)}
              onToggleField={(id, field, val) =>
                void toggleField("hackathons", id, field, val)
              }
              onReorder={setHackathons}
              onNotify={showToast}
            />
          )}

          {activeTab === "events" && (
            <EventsManager
              events={events}
              loading={loading}
              editing={editingEvent}
              onEdit={setEditingEvent}
              onCloseEdit={() => void closeEditor()}
              onSave={(item, isNew) => saveItem("events", item, isNew)}
              onDelete={(id, name) => void deleteItem("events", id, name)}
              onToggleField={(id, field, val) =>
                void toggleField("events", id, field, val)
              }
              onReorder={setEvents}
              onNotify={showToast}
            />
          )}

          {activeTab === "socials" && (
            <SocialsManager
              socials={socials}
              loading={loading}
              formError={formError}
              editing={editingSocial}
              onEdit={setEditingSocial}
              onCloseEdit={() => void closeEditor()}
              onSave={(item, isNew) => saveItem("socials", item, isNew)}
              onDelete={(id, name) => void deleteItem("socials", id, name)}
              onToggleField={(id, field, val) =>
                void toggleField("socials", id, field, val)
              }
              onReorder={setSocials}
              onNotify={showToast}
            />
          )}

          {activeTab === "profile" && (
            <ProfileEditor
              key={`${profile?.updatedAt ?? "init"}-${editorRevision}`}
              profile={profile}
              saving={loading}
              error={formError}
              onDirtyChange={setSettingsDirty}
              onSave={(patch) =>
                profile
                  ? saveItem("profile", { id: profile.id, ...patch }, false)
                  : saveItem("profile", patch, true)
              }
            />
          )}

          {activeTab === "about" && (
            <AboutGalleryEditor
              key={`${settings?.updatedAt}-${editorRevision}`}
              onDirtyChange={setSettingsDirty}
              onBusyChange={setSettingsBusy}
              onConfirm={ask}
              value={settings?.aboutPopOut}
              moments={settings?.aboutMoments}
              practiceImage={settings?.aboutPracticeImage}
              practiceImage2={settings?.aboutPracticeImage2}
              aboutPage={settings?.aboutPage}
              projects={projects}
              profileImage={profile?.avatar}
              onSave={(
                aboutPopOut,
                aboutMoments,
                aboutPracticeImage,
                aboutPracticeImage2,
                aboutPage,
              ) =>
                saveSettings({
                  aboutPopOut,
                  aboutMoments,
                  aboutPracticeImage,
                  aboutPracticeImage2,
                  aboutPage,
                })
              }
            />
          )}

          {(activeTab === "hackathon-photos" ||
            activeTab === "home-hackathon-photos") && (
            <HackathonMomentsEditor
              key={`${activeTab}-${settings?.updatedAt}-${editorRevision}`}
              home={activeTab === "home-hackathon-photos"}
              moments={
                (activeTab === "home-hackathon-photos"
                  ? settings?.homeHackathonMoments
                  : settings?.hackathonsHeroMoments) ??
                settings?.hackathonMoments
              }
              saving={loading}
              error={formError}
              onDirtyChange={setSettingsDirty}
              onConfirm={ask}
              onSave={(hackathonMoments) =>
                saveSettings(
                  activeTab === "home-hackathon-photos"
                    ? { homeHackathonMoments: hackathonMoments }
                    : { hackathonsHeroMoments: hackathonMoments },
                )
              }
            />
          )}

          {(activeTab === "hackshastra-media" ||
            activeTab === "home-hackshastra-media") && (
            <HackShastraMediaEditor
              key={`${activeTab}-${settings?.updatedAt}-${editorRevision}`}
              home={activeTab === "home-hackshastra-media"}
              images={{
                ...settings?.hackshastraImages,
                ...(activeTab === "home-hackshastra-media"
                  ? settings?.homeHackshastraImages
                  : settings?.hackshastraPageImages),
              }}
              saving={loading}
              error={formError}
              onDirtyChange={setSettingsDirty}
              onConfirm={ask}
              onSave={(images) =>
                saveSettings(
                  activeTab === "home-hackshastra-media"
                    ? { homeHackshastraImages: images }
                    : { hackshastraPageImages: images },
                )
              }
            />
          )}

          {activeTab === "footer" && (
            <HomeFooterEditor
              key={`${settings?.updatedAt}-${editorRevision}`}
              images={settings?.homeFooterImages}
              defaults={homeFooterDefaults(
                profile?.avatar,
                settings?.hackathonMoments,
              )}
              saving={loading}
              error={formError}
              onDirtyChange={setSettingsDirty}
              onBusyChange={setSettingsBusy}
              onConfirm={ask}
              onSave={(homeFooterImages) => saveSettings({ homeFooterImages })}
            />
          )}
        </>
      )}
    </AdminShell>
  );
}
