"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { ApiError, clearAuthTokenCache, deleteProject, listProjects, type Project } from "@/lib/api";
import { CreateProjectInline } from "@/components/create-project-dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ProfileMenu, type DashboardUser } from "@/components/profile-menu";
import { ProjectGlyph } from "@/components/project-glyph";
import { DeleteDustbin01 } from "@/components/ui/delete-dustbin-icon";
import { useToast } from "@/components/ui/toast";
import Folder from "./Folder";
import { PrimaryButton } from "./ui/primary-button";
import { SecondaryButton } from "./ui/secondary-button";

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function SearchIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none">
      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 10c0 1.93-.78 3.68-2.05 4.95S11.93 17 10 17c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7" />
      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m21 21-6.05-6.05" />
    </svg>
  );
}

function PlusIcon({ size = 14 }: { size?: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19v-7m0 0V5m0 7H5m7 0h7" />
    </svg>
  );
}

function EmptyFolderIcon() {
  return (
    <main className="flex items-center justify-center">
      <Folder className="scale-80" />
    </main>
  );
}

function EmptyState({
  query,
  onClearSearch,
  onCreate,
}: {
  query: string;
  onClearSearch: () => void;
  onCreate: () => void;
}) {
  const isSearch = query.length > 0;

  return (
    <div className="flex min-h-[360px] flex-col items-center justify-center px-6 py-12 text-center">
      <EmptyFolderIcon />
      <h2 className="mt-5 text-[15px] font-semibold tracking-[-0.015em] text-neutral-950">
        {isSearch ? "No projects found" : "No projects available"}
      </h2>
      <p className="mt-2 max-w-sm text-[12.5px] leading-5 text-neutral-500">
        {isSearch ? (
          <>
            Your search{" "}
            <span className="font-medium text-neutral-700">&ldquo;{query}&rdquo;</span> did
            not match any projects. Please try again.
          </>
        ) : (
          "You don't have any projects yet. Create your first project to start organizing your knowledge."
        )}
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        {isSearch && (
          <SecondaryButton
            type="button"
            size="sm"
            onClick={onClearSearch}
          >
            Clear search
          </SecondaryButton>
        )}
        <PrimaryButton size="sm" onClick={onCreate}>
          <PlusIcon />
          New project
        </PrimaryButton>
      </div>
    </div>
  );
}

function ProjectSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="flex min-h-[196px] flex-col overflow-hidden rounded-2xl border border-neutral-200/80 bg-white p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="size-10 animate-pulse rounded-xl bg-neutral-100" />
            <div className="h-5 w-16 animate-pulse rounded-full bg-neutral-100" />
          </div>
          <div className="mt-4 h-4 w-3/5 animate-pulse rounded-md bg-neutral-100" />
          <div className="mt-2.5 space-y-2">
            <div className="h-3 w-full animate-pulse rounded bg-neutral-100" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-neutral-100" />
          </div>
          <div className="mt-auto flex items-center justify-between border-t border-neutral-100 pt-4">
            <div className="h-3 w-28 animate-pulse rounded bg-neutral-100" />
            <div className="h-8 w-16 animate-pulse rounded-full bg-neutral-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function Dashboard() {
  const router = useRouter();
  const { toast } = useToast();
  const [user, setUser] = useState<DashboardUser | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [deletingProject, setDeletingProject] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const { data, error: sessionError } = await authClient.getSession({ query: {} });
        if (sessionError) throw sessionError;
        const sessionUser = data?.user;
        if (!sessionUser) {
          clearAuthTokenCache();
          if (active) router.replace("/");
          return;
        }
        if (!active) return;

        setUser({
          id: sessionUser.id,
          email: sessionUser.email ?? "",
          name: sessionUser.name ?? null,
          image: (sessionUser as { image?: string | null }).image ?? null,
        });

        const loadedProjects = await listProjects();
        if (active) setProjects(loadedProjects);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          clearAuthTokenCache();
          try {
            await authClient.signOut({});
          } catch {
            // Ignore sign-out failures and send the user back to the landing page.
          }
          router.replace("/");
          return;
        }
        setError(
          (err as { message?: string })?.message ??
            "We could not load your projects. Please try again.",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [reloadKey, router]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredProjects = useMemo(() => {
    if (!normalizedQuery) return projects;
    return projects.filter((project) =>
      `${project.name} ${project.description ?? ""}`.toLowerCase().includes(normalizedQuery),
    );
  }, [normalizedQuery, projects]);

  function openProject(project: Project) {
    router.push(`/dashboard/documents?project=${encodeURIComponent(project.id)}`);
  }

  function handleCreated(project: Project) {
    setProjects((current) => [project, ...current.filter((item) => item.id !== project.id)]);
    setQuery("");
    toast({
      variant: "success",
      title: "Project created",
      description: `"${project.name}" is ready for document uploads.`,
    });
  }

  function focusProjectComposer() {
    const el = document.querySelector<HTMLInputElement>('input[name="name"]');
    el?.focus();
  }

  async function handleConfirmDeleteProject() {
    if (!projectToDelete || deletingProject) return;
    setDeletingProject(true);
    try {
      await deleteProject(projectToDelete.id);
      setProjects((current) => current.filter((item) => item.id !== projectToDelete.id));
      toast({
        variant: "success",
        title: "Project deleted",
        description: `"${projectToDelete.name}" and its documents were removed.`,
      });
      setProjectToDelete(null);
    } catch (err) {
      toast({
        variant: "error",
        title: "Could not delete project",
        description:
          err instanceof ApiError ? err.message : "Please try again in a moment.",
      });
    } finally {
      setDeletingProject(false);
    }
  }

  const hasProjects = projects.length > 0;
  const hasQuery = normalizedQuery.length > 0;

  return (
    <main className="relative min-h-screen bg-white text-neutral-950 antialiased">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-5 pb-28 pt-10 md:flex-row md:items-start md:gap-10 sm:px-8 sm:pt-14">
        <aside className="w-full shrink-0 md:sticky md:top-14 md:w-[272px]">
          <div className="flex h-9 items-center">
            <span className="text-[20px] font-extrabold leading-none tracking-[-0.03em] text-neutral-950">
              Cerevia
            </span>
          </div>
          <div className="mt-6">
            {user && <ProfileMenu user={user} />}
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header>
            <div className="flex flex-col gap-4 sm:flex-row sm:h-9 sm:items-center sm:justify-between">
              <h1 className="text-[20px] font-semibold leading-none tracking-[-0.03em] text-neutral-950">
                Projects
              </h1>

              <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center">
                <div className="relative w-full sm:w-[230px]">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                    <SearchIcon />
                  </span>
                  <input
                    ref={searchRef}
                    type="text"
                    role="searchbox"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    disabled={loading}
                    placeholder="Search projects..."
                    aria-label="Search projects"
                    className="h-9 w-full rounded-xl border border-neutral-200 bg-neutral-50/70 pl-9 pr-8 text-[12.5px] text-neutral-900 outline-none placeholder:text-neutral-400 transition focus:border-neutral-400 focus:bg-white disabled:opacity-60"
                  />
                  {hasQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("");
                        searchRef.current?.focus();
                      }}
                      aria-label="Clear search"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 transition hover:text-neutral-600"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M18 6 6 18" />
                        <path d="m6 6 12 12" />
                      </svg>
                    </button>
                  )}
                </div>

                {!loading && hasProjects && (
                  <PrimaryButton size="sm" onClick={focusProjectComposer}>
                    <PlusIcon />
                    New project
                  </PrimaryButton>
                )}
              </div>
            </div>
          </header>

          {error && (
            <div
              role="alert"
              className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50/60 px-4 py-3 text-[12.5px] text-red-700"
            >
              <span>{error}</span>
              <SecondaryButton
                size="sm"
                onClick={() => setReloadKey((value) => value + 1)}
              >
                Try again
              </SecondaryButton>
            </div>
          )}

          <section className="mt-6">
            <div className="mb-8">
              <CreateProjectInline onCreated={handleCreated} />
            </div>
            {loading ? (
              <ProjectSkeleton />
            ) : error && !hasProjects ? null : !hasProjects ? (
              <EmptyState
                query=""
                onClearSearch={() => setQuery("")}
                onCreate={focusProjectComposer}
              />
            ) : filteredProjects.length === 0 ? (
              <EmptyState
                query={query.trim()}
                onClearSearch={() => {
                  setQuery("");
                  searchRef.current?.focus();
                }}
                onCreate={focusProjectComposer}
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {filteredProjects.map((project, index) => {
                  const docCount = project.documentCount ?? 0;
                  return (
                    <article
                      key={project.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => openProject(project)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          openProject(project);
                        }
                      }}
                      className="group flex min-h-[188px] min-w-0 cursor-pointer flex-col overflow-hidden rounded-2xl border border-neutral-200/80 bg-white transition-colors duration-200 hover:border-neutral-300 hover:bg-neutral-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-300"
                    >
                      <div className="flex min-w-0 flex-1 flex-col p-5 pb-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#558fff] to-[#1f5be3] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]">
                            <ProjectGlyph seed={project.name} variant={index} />
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-blue-50/80 px-2.5 py-0.5 text-[11px] font-medium text-[#1f5be3]">
                              {docCount} {docCount === 1 ? "doc" : "docs"}
                            </span>
                            <button
                              type="button"
                              aria-label={`Delete ${project.name}`}
                              title="Delete project"
                              onClick={(event) => {
                                event.stopPropagation();
                                setProjectToDelete(project);
                              }}
                              className="flex size-7 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
                            >
                              <DeleteDustbin01 size={15} />
                            </button>
                          </div>
                        </div>
                        <h2
                          title={project.name}
                          className="mt-4 truncate text-[15px] font-semibold leading-5 tracking-[-0.015em] text-neutral-950"
                        >
                          {project.name}
                        </h2>
                        <p className="mt-1.5 line-clamp-2 min-h-[38px] overflow-hidden break-all text-[12.5px] leading-[1.5] text-neutral-500">
                          {project.description?.trim() || "No description provided."}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-3 px-5 pb-4 pt-2">
                        <div className="flex min-w-0 flex-col">
                          <span className="truncate text-[11px] font-medium text-neutral-500">
                            Updated {formatDate(project.updatedAt)}
                          </span>
                          <span className="truncate text-[10.5px] text-neutral-400">
                            Created {formatDate(project.createdAt)}
                          </span>
                        </div>
                        <SecondaryButton
                          size="sm"
                          onClick={(event) => {
                            event.stopPropagation();
                            openProject(project);
                          }}
                        >
                          Open
                        </SecondaryButton>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={projectToDelete !== null}
        title="Delete project?"
        description={
          projectToDelete
            ? `If you delete "${projectToDelete.name}", all documents inside this project will also be permanently deleted.`
            : ""
        }
        confirmLabel="Delete project"
        loading={deletingProject}
        onConfirm={() => void handleConfirmDeleteProject()}
        onClose={() => setProjectToDelete(null)}
      />
    </main>
  );
}
