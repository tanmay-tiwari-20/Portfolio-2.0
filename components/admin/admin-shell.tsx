"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  Download,
  FolderKanban,
  Image as ImageIcon,
  LayoutGrid,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  Users,
  X,
} from "lucide-react";
import EditorDialog from "./editor-dialog";
import { workspacePages, type WorkspacePage } from "./workspace-pages";

export interface NavSectionItem {
  id: string;
  label: string;
  group: "content" | "media";
  icon: typeof FolderKanban;
  count?: number;
}

export interface ConfirmationState {
  title: string;
  message: string;
  action: string;
}

export default function AdminShell({
  activeTab,
  activeLabel,
  activePage,
  sections,
  loaded,
  loading,
  settingsBusy,
  hasUnsavedChanges,
  loggingOut,
  toast,
  confirmation,
  onDismissToast,
  onAnswerConfirmation,
  onNavigate,
  onRefresh,
  onLogout,
  children,
}: {
  activeTab: string;
  activeLabel: string;
  activePage?: WorkspacePage;
  sections: NavSectionItem[];
  loaded: boolean;
  loading: boolean;
  settingsBusy: boolean;
  hasUnsavedChanges: boolean;
  loggingOut: boolean;
  toast: { message: string; type: "success" | "error" } | null;
  confirmation: ConfirmationState | null;
  onDismissToast: () => void;
  onAnswerConfirmation: (answer: boolean) => void;
  onNavigate: (tab: string) => void;
  onRefresh: () => void;
  onLogout: () => void;
  children: ReactNode;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState("");
  const sidebar = useRef<HTMLElement>(null);
  const tabsRef = useRef<HTMLElement>(null);

  // Mobile drawer focus trap & Escape
  useEffect(() => {
    if (!drawerOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const nav = sidebar.current;
    nav?.querySelector<HTMLButtonElement>(".admin-sidebar-close")?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
      if (event.key !== "Tab" || !nav) return;
      const items = Array.from(
        nav.querySelectorAll<HTMLElement>("button:not(:disabled),a[href]"),
      ).filter((item) => item.getClientRects().length);
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      }
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    const resize = () => {
      if (window.innerWidth >= 1024) setDrawerOpen(false);
    };
    document.addEventListener("keydown", keydown);
    window.addEventListener("resize", resize);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", keydown);
      window.removeEventListener("resize", resize);
      previous?.focus();
    };
  }, [drawerOpen]);

  // Global Quick Jump shortcut: Cmd/Ctrl + K or "/" outside inputs
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteQuery("");
        setPaletteOpen((open) => !open);
        return;
      }
      if (
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !document.querySelector("dialog[open]")
      ) {
        const tag = (event.target as HTMLElement | null)?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        event.preventDefault();
        setPaletteQuery("");
        setPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Scroll active page tab into view smoothly on narrow screens
  useEffect(() => {
    const activeBtn = tabsRef.current?.querySelector<HTMLButtonElement>(
      'button[aria-current="page"]',
    );
    activeBtn?.scrollIntoView({
      inline: "center",
      block: "nearest",
      behavior: "smooth",
    });
  }, [activeTab]);

  const jumpTargets: { id: string; label: string; group: string }[] = [
    { id: "overview", label: "Pages & images (Overview)", group: "Workspace" },
    ...sections.map((s) => ({
      id: s.id,
      label: s.label,
      group: s.group === "content" ? "Collections" : "Media & settings",
    })),
    ...workspacePages.flatMap((page) =>
      page.editors
        .filter(([id]) => !sections.some((s) => s.id === id))
        .map(([id, name]) => ({
          id,
          label: `${page.label} — ${name}`,
          group: "Page editors",
        })),
    ),
  ];

  const q = paletteQuery.trim().toLowerCase();
  const filteredTargets = q
    ? jumpTargets.filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q),
      )
    : jumpTargets;

  function handleNav(tab: string) {
    setDrawerOpen(false);
    setPaletteOpen(false);
    onNavigate(tab);
  }

  return (
    <div className="admin-dashboard admin-frame">
      {toast && (
        <div
          className={
            "admin-toast " + (toast.type === "error" ? "is-error" : "")
          }
          data-type={toast.type}
          role={toast.type === "error" ? "alert" : "status"}
          aria-live={toast.type === "error" ? "assertive" : "polite"}
        >
          {toast.type === "success" ? (
            <Check size={18} aria-hidden="true" />
          ) : (
            <AlertCircle size={18} aria-hidden="true" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={onDismissToast}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}

      {drawerOpen && (
        <button
          type="button"
          className="admin-drawer-backdrop"
          aria-label="Close navigation"
          tabIndex={-1}
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <aside
        ref={sidebar}
        id="admin-navigation"
        className={"admin-sidebar " + (drawerOpen ? "is-open" : "")}
        role={drawerOpen ? "dialog" : undefined}
        aria-modal={drawerOpen || undefined}
        aria-label="Workspace navigation"
      >
        <div className="admin-brand">
          <span className="admin-brand-mark" aria-hidden="true">
            TT<span>.</span>
          </span>
          <div>
            <strong>Portfolio</strong>
            <span>Content studio</span>
          </div>
          <button
            type="button"
            className="admin-sidebar-close admin-icon-button"
            aria-label="Close navigation"
            onClick={() => setDrawerOpen(false)}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Content sections">
          <button
            type="button"
            onClick={() => handleNav("overview")}
            className={`admin-nav-link admin-overview-link ${activeTab === "overview" ? "active" : ""}`}
            aria-current={activeTab === "overview" ? "page" : undefined}
          >
            <LayoutGrid size={18} aria-hidden="true" />
            <span>Pages &amp; images</span>
          </button>

          <p className="admin-nav-label">Content</p>
          {sections
            .filter((section) => section.group === "content")
            .map(({ id, label, icon: Icon, count }) => (
              <button
                key={id}
                type="button"
                onClick={() => handleNav(id)}
                className={"admin-nav-link " + (activeTab === id ? "active" : "")}
                aria-current={activeTab === id ? "page" : undefined}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{label}</span>
                {count !== undefined && (
                  <span className="admin-nav-count">{loaded ? count : "—"}</span>
                )}
              </button>
            ))}

          <p className="admin-nav-label">Quick access</p>
          {sections
            .filter((section) => section.group === "media")
            .map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => handleNav(id)}
                className={"admin-nav-link " + (activeTab === id ? "active" : "")}
                aria-current={activeTab === id ? "page" : undefined}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
        </nav>

        <div className="admin-sidebar-footer">
          <a href="/api/admin/export" className="admin-nav-link">
            <Download size={18} aria-hidden="true" />
            <span>Export backup</span>
          </a>
          <button
            type="button"
            onClick={onLogout}
            disabled={loggingOut || loading || settingsBusy}
            className="admin-nav-link"
          >
            <LogOut size={18} aria-hidden="true" />
            <span>{loggingOut ? "Signing out…" : "Sign out"}</span>
          </button>
        </div>
      </aside>

      <div className="admin-main" inert={drawerOpen || undefined}>
        <header className="admin-topbar">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              className="admin-mobile-menu admin-icon-button"
              aria-label="Open navigation"
              aria-controls="admin-navigation"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
            >
              <Menu size={20} aria-hidden="true" />
            </button>
            <span className="hidden text-sm text-[#b0aeb8] sm:inline">
              {activePage?.label ?? "Workspace"}{" "}
              <span className="mx-2 text-[#6e6d78]">/</span>
            </span>
            <h1 className="truncate text-sm font-semibold">{activeLabel}</h1>
            {hasUnsavedChanges && (
              <span className="admin-dirty-pill hidden md:inline-flex">
                Unsaved
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              className="button button-secondary hidden md:inline-flex"
              aria-label="Quick jump to section"
              onClick={() => {
                setPaletteQuery("");
                setPaletteOpen(true);
              }}
            >
              <Search size={15} aria-hidden="true" />
              <span>Jump</span>
              <span className="admin-kbd">⌘K</span>
            </button>
            <button
              type="button"
              className="admin-icon-button"
              title="Refresh content"
              aria-label="Refresh content"
              disabled={loading || settingsBusy}
              onClick={onRefresh}
            >
              <RefreshCw
                size={17}
                className={loading ? "admin-spin" : ""}
                aria-hidden="true"
              />
            </button>
            <Link
              href={activePage?.path ?? "/"}
              target="_blank"
              rel="noopener noreferrer"
              className="button button-secondary"
            >
              <span className="hidden sm:inline">
                {activePage ? "View page" : "View portfolio"}
              </span>
              <ArrowUpRight size={17} aria-hidden="true" />
              <span className="sr-only sm:hidden">
                {activePage ? "View page" : "View portfolio"}
              </span>
            </Link>
          </div>
        </header>

        <div className="admin-page-content" aria-busy={loading}>
          {loaded && activePage && (
            <nav
              ref={tabsRef}
              className="admin-page-tabs"
              aria-label={`${activePage.label} editors`}
            >
              {activePage.editors.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNav(id)}
                  aria-current={activeTab === id ? "page" : undefined}
                >
                  {label}
                </button>
              ))}
            </nav>
          )}
          {children}
        </div>
      </div>

      {/* Mobile Thumb-Zone Bottom Navigation (< 1024px) */}
      <nav
        className="admin-bottom-nav"
        aria-label="Quick mobile navigation"
        inert={drawerOpen || undefined}
      >
        <button
          type="button"
          className={`admin-bottom-nav-btn ${activeTab === "overview" ? "active" : ""}`}
          aria-current={activeTab === "overview" ? "page" : undefined}
          onClick={() => handleNav("overview")}
        >
          <LayoutGrid size={18} aria-hidden="true" />
          <span>Overview</span>
        </button>
        <button
          type="button"
          className={`admin-bottom-nav-btn ${activeTab === "projects" ? "active" : ""}`}
          aria-current={activeTab === "projects" ? "page" : undefined}
          onClick={() => handleNav("projects")}
        >
          <FolderKanban size={18} aria-hidden="true" />
          <span>Projects</span>
        </button>
        <button
          type="button"
          className={`admin-bottom-nav-btn ${activeTab === "events" ? "active" : ""}`}
          aria-current={activeTab === "events" ? "page" : undefined}
          onClick={() => handleNav("events")}
        >
          <Users size={18} aria-hidden="true" />
          <span>Events</span>
        </button>
        <button
          type="button"
          className={`admin-bottom-nav-btn ${activeTab === "about" ? "active" : ""}`}
          aria-current={activeTab === "about" ? "page" : undefined}
          onClick={() => handleNav("about")}
        >
          <ImageIcon size={18} aria-hidden="true" />
          <span>About</span>
        </button>
        <button
          type="button"
          className="admin-bottom-nav-btn"
          aria-expanded={drawerOpen}
          onClick={() => setDrawerOpen(true)}
        >
          <Menu size={18} aria-hidden="true" />
          <span>More</span>
        </button>
      </nav>

      {/* Quick-Jump Command Palette */}
      {paletteOpen && (
        <EditorDialog
          title="Quick jump"
          subtitle="Jump directly to any collection or page editor."
          compact
          onClose={() => setPaletteOpen(false)}
        >
          <input
            type="search"
            className="form-input"
            value={paletteQuery}
            onChange={(event) => setPaletteQuery(event.target.value)}
            placeholder="Type a section name…"
            aria-label="Search workspace sections"
            onKeyDown={(event) => {
              if (event.key === "Enter" && filteredTargets[0]) {
                event.preventDefault();
                handleNav(filteredTargets[0].id);
              }
            }}
          />
          <div className="admin-command-list" role="list">
            {filteredTargets.length === 0 ? (
              <p className="form-help-text py-4 text-center">
                No matching sections found.
              </p>
            ) : (
              filteredTargets.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="listitem"
                  className="admin-command-item"
                  data-active={activeTab === item.id ? "true" : undefined}
                  onClick={() => handleNav(item.id)}
                >
                  <span>{item.label}</span>
                  <span className="admin-badge">{item.group}</span>
                </button>
              ))
            )}
          </div>
        </EditorDialog>
      )}

      {/* Shared Confirmation Dialog */}
      {confirmation && (
        <EditorDialog
          title={confirmation.title}
          onClose={() => onAnswerConfirmation(false)}
          compact
        >
          <p className="mb-5 text-sm leading-relaxed text-[#d0ced6]">
            {confirmation.message}
          </p>
          <div className="admin-modal-actions">
            <button
              type="button"
              className="button button-secondary"
              onClick={() => onAnswerConfirmation(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="button button-primary"
              onClick={() => onAnswerConfirmation(true)}
            >
              {confirmation.action}
            </button>
          </div>
        </EditorDialog>
      )}
    </div>
  );
}
