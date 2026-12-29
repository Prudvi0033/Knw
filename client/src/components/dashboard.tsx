"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { ApiError, clearAuthTokenCache, listProjects, type Project } from "@/lib/api";
import { CreateProjectInline } from "@/components/create-project-dialog";
import { ProfileMenu, type DashboardUser } from "@/components/profile-menu";
import { ProjectDetailsDialog } from "@/components/project-details-dialog";
import { ProjectGlyph } from "@/components/project-glyph";
import Folder from "./Folder";
import { PrimaryButton } from "./ui/primary-button";
import { SecondaryButton } from "./ui/secondary-button";

function SearchIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none">

      <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 10c0 1.93-.78 3.68-2.05 4.95S11.93 17 10 17c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7" /><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m21 21-6.05-6.05" />
    </svg>
  );
}

function PlusIcon({ size = 14 }: { size?: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none">
      <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19v-7m0 0V5m0 7H5m7 0h7" />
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
          <PrimaryButton
          size="sm"
            onClick={onCreate}
          >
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
          className="flex min-h-[176px] flex-col overflow-hidden rounded-2xl border border-neutral-200/80 bg-white p-5"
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
          <div className="mt-auto flex items-center justify-end border-t border-neutral-100 pt-4">
            <div className="h-8 w-16 animate-pulse rounded-full bg-neutral-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<DashboardUser | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [composerVisible, setComposerVisible] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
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

  function handleCreated(project: Project) {
    setProjects((current) => [project, ...current.filter((item) => item.id !== project.id)]);
    setQuery("");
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
                <PrimaryButton
                  size="sm"
                  onClick={() => setCreateOpen(true)}
                >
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
          <div className="mb-6 border-b border-neutral-200 pb-6">
            <CreateProjectInline onCreated={handleCreated} />
          </div>
          {loading ? (
            <ProjectSkeleton />
          ) : error && !hasProjects ? null : !hasProjects ? (
            <EmptyState
              query=""
              onClearSearch={() => setQuery("")}
              onCreate={() => {
                const el = document.querySelector<HTMLInputElement>('input[name="name"]');
                el?.focus();
              }}
            />
          ) : filteredProjects.length === 0 ? (
            <EmptyState
              query={query.trim()}
              onClearSearch={() => {
                setQuery("");
                searchRef.current?.focus();
              }}
              onCreate={() => setCreateOpen(true)}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {filteredProjects.map((project, index) => (
                <article
                  key={project.id}
                  onClick={() => setSelectedProject(project)}
                  className="group flex min-h-[176px] cursor-pointer flex-col overflow-hidden rounded-2xl border border-neutral-200/80 bg-white transition duration-200 hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-[0_10px_28px_rgba(0,0,0,0.06)]"
                >
                  <div className="flex flex-1 flex-col p-5 pb-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-b from-[#2f2f35] to-[#17171a] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_2px_6px_rgba(0,0,0,0.12)]">
                        <ProjectGlyph seed={project.id} variant={index} />
                      </div>
                      <span className="font-mono text-[11px] font-medium text-neutral-300">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <h2
                      title={project.name}
                      className="mt-4 truncate text-[15px] font-semibold leading-5 tracking-[-0.015em] text-neutral-950"
                    >
                      {project.name}
                    </h2>
                    <p className="mt-1.5 line-clamp-2 min-h-[38px] text-[12.5px] leading-[1.5] text-neutral-500">
                      {project.description?.trim() || "No description provided."}
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-neutral-100 bg-neutral-50/40 px-5 py-3">
                    <span className="text-[11px] font-medium text-neutral-400">
                      Click to inspect
                    </span>
                    <SecondaryButton
                      size="sm"
                      onClick={(event) => {
                        event.stopPropagation();
                        setSelectedProject(project);
                      }}
                    >
                      Open
                    </SecondaryButton>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
        </div>
      </div>

      <ProjectDetailsDialog
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </main>
  );
}
