"use client";

import { useRef, useState } from "react";
import { createProject, type Project } from "@/lib/api";
import { PrimaryButton } from "@/components/ui/primary-button";
import { SecondaryButton } from "@/components/ui/secondary-button";

function GraphNodeIcon({ active }: { active: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={active ? "text-white" : "text-neutral-400"}
    >
      <path
        d="M6.5 17.5 12 6.5l5.5 11M8.5 14h7"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="5.5" r="2" fill="currentColor" />
      <circle cx="6" cy="18" r="2" fill="currentColor" />
      <circle cx="18" cy="18" r="2" fill="currentColor" />
    </svg>
  );
}

export function CreateProjectInline({
  onCreated,
}: {
  onCreated: (project: Project) => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Please enter a project name.");
      inputRef.current?.focus();
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const project = await createProject({
        name: trimmedName,
        description: description.trim() || undefined,
      });
      onCreated(project);
      setName("");
      setDescription("");
    } catch (err) {
      setError(
        (err as { message?: string })?.message ??
        "Could not create the project. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  const hasName = name.trim().length > 0;
  const hasDraft = name.length > 0 || description.length > 0;

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-5"
    >
      <div className="flex items-start gap-4">
        <div
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors ${hasName
            ? "bg-gradient-to-b from-[#558fff] to-[#1f5be3]"
            : "border border-dashed border-neutral-300 bg-white"
            }`}
        >
          <GraphNodeIcon active={hasName} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3">
            <input
              ref={inputRef}
              name="name"
              type="text"
              autoComplete="off"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Name your project..."
              maxLength={120}
              aria-label="Project name"
              className="w-full bg-transparent text-[15px] font-semibold tracking-[-0.015em] text-neutral-950 outline-none placeholder:font-normal placeholder:text-neutral-400"
            />
            <span className="shrink-0 text-[11px] text-neutral-400">
              {name.length}/120
            </span>
          </div>

          <textarea
            name="description"
            rows={2}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Optional description — what knowledge will live here?"
            aria-label="Project description"
            className="mt-2 w-full resize-none bg-transparent text-[13px] leading-5 text-neutral-600 outline-none placeholder:text-neutral-400"
          />

          {error && (
            <p role="alert" className="mt-2 text-[12px] text-red-600">
              {error}
            </p>
          )}

          <div className="mt-3 flex items-center justify-end gap-2 border-t border-neutral-200/80 pt-3">
            {hasDraft && (
              <SecondaryButton
                size="sm"
                disabled={saving}
                onClick={() => {
                  setName("");
                  setDescription("");
                  setError(null);
                  inputRef.current?.focus();
                }}
              >
                Clear
              </SecondaryButton>
            )}
            <PrimaryButton
              type="submit"
              size="sm"
              disabled={saving || !hasName}
            >
              {saving ? "Creating..." : "Create project"}
            </PrimaryButton>
          </div>
        </div>
      </div>
    </form>
  );
}
