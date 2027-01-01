"use client";
import { cn } from "@/lib/utils";
import React, { useRef, useState } from "react";
import { MotionConfig, motion, useMotionValue, useSpring } from "motion/react";
import { IconUpload } from "@tabler/icons-react";
import { useDropzone } from "react-dropzone";

const secondaryVariant = {
  initial: {
    opacity: 0,
  },
  animate: {
    opacity: 1,
  },
};

export const FileUpload = ({
  onChange,
  accept,
  disabled = false,
  title = "Upload PDF",
  description = "Text-rich PDFs only — scanned files aren't supported yet.",
}: {
  onChange?: (files: File[]) => void;
  accept?: Record<string, string[]>;
  disabled?: boolean;
  title?: string;
  description?: string;
}) => {
  const [files, setFiles] = useState<File[]>([]);
  const [hovered, setHovered] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Subtle magnetic pull toward top-right diagonal on hover, snaps back smoothly on leave.
  const targetX = useMotionValue(0);
  const targetY = useMotionValue(0);
  const springX = useSpring(targetX, { stiffness: 360, damping: 24, mass: 0.7 });
  const springY = useSpring(targetY, { stiffness: 360, damping: 24, mass: 0.7 });

  const handleFileChange = (newFiles: File[]) => {
    if (disabled || newFiles.length === 0) return;
    setFiles(newFiles);
    onChange?.(newFiles);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleClick = () => {
    if (disabled) return;
    fileInputRef.current?.click();
  };

  const handleMouseEnter = () => {
    if (disabled) return;
    setHovered(true);
    targetX.set(16);
    targetY.set(-16);
  };

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (disabled) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const relX = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const relY = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    // Bias upward-right with a subtle cursor-following magnetic pull.
    targetX.set(12 + relX * 10);
    targetY.set(-12 + relY * 10);
  };

  const handleMouseLeave = () => {
    setHovered(false);
    targetX.set(0);
    targetY.set(0);
  };

  const { getRootProps, isDragActive } = useDropzone({
    multiple: false,
    noClick: true,
    disabled,
    accept,
    onDrop: handleFileChange,
    onDropRejected: (rejections) => {
      const rejected = rejections[0]?.file;
      if (rejected) onChange?.([rejected]);
    },
  });

  const acceptAttr = accept
    ? Object.entries(accept)
        .flatMap(([mime, exts]) => [mime, ...exts])
        .join(",")
    : undefined;

  return (
    <MotionConfig reducedMotion="user">
      <div className="w-full" {...getRootProps()}>
        <motion.div
          onClick={handleClick}
          onMouseEnter={handleMouseEnter}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          animate={hovered || isDragActive ? "animate" : "initial"}
          initial="initial"
          className={cn(
            "group/file relative block w-full cursor-pointer overflow-hidden rounded-2xl px-8 py-9 transition-opacity",
            disabled && "cursor-not-allowed opacity-70",
          )}
        >
          <input
            ref={fileInputRef}
            id="file-upload-handle"
            type="file"
            accept={acceptAttr}
            disabled={disabled}
            onChange={(e) => handleFileChange(Array.from(e.target.files || []))}
            className="hidden"
          />
          <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,white,transparent)]">
            <GridPattern />
          </div>
          <div className="flex flex-col items-center justify-center">
            <div className="relative mx-auto w-full max-w-xl">
              {files.length > 0 &&
                files.map((file, idx) => (
                  <motion.div
                    key={"file" + idx}
                    layoutId={idx === 0 ? "file-upload" : "file-upload-" + idx}
                    className={cn(
                      "relative z-40 mx-auto flex w-full flex-col items-start justify-start overflow-hidden rounded-xl border border-blue-100 bg-white p-4 md:h-24",
                      "shadow-[0_4px_20px_rgba(31,91,227,0.08)]",
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-4">
                      <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        layout
                        className="max-w-xs truncate text-sm font-medium text-neutral-800"
                      >
                        {file.name}
                      </motion.p>
                      <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        layout
                        className="w-fit shrink-0 rounded-lg border border-blue-100 bg-blue-50 px-2 py-0.5 text-xs font-medium text-[#1f5be3]"
                      >
                        {(file.size / (1024 * 1024)).toFixed(2)} MB
                      </motion.p>
                    </div>

                    <div className="mt-2 flex w-full flex-col items-start justify-between text-xs text-neutral-500 md:flex-row md:items-center">
                      <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        layout
                        className="rounded-md bg-blue-50/70 px-1.5 py-0.5 text-[#1f5be3]"
                      >
                        {file.type || "application/pdf"}
                      </motion.p>

                      <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        layout
                      >
                        modified{" "}
                        {new Date(file.lastModified).toLocaleDateString()}
                      </motion.p>
                    </div>
                  </motion.div>
                ))}
              {!files.length && (
                <motion.div
                  layoutId="file-upload"
                  style={{ x: springX, y: springY }}
                  className={cn(
                    "relative z-40 mx-auto flex h-24 w-24 items-center justify-center rounded-2xl border border-blue-100 bg-white",
                    "shadow-[0_10px_30px_rgba(31,91,227,0.10)] transition-shadow duration-200 group-hover/file:shadow-[0_16px_40px_rgba(31,91,227,0.16)]",
                  )}
                >
                  {isDragActive ? (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex flex-col items-center gap-1 text-[11px] font-medium text-[#1f5be3]"
                    >
                      <IconUpload className="h-4 w-4 text-[#1f5be3]" />
                      Drop it
                    </motion.div>
                  ) : (
                    <IconUpload className="h-5 w-5 text-[#1f5be3]" />
                  )}
                </motion.div>
              )}

              {!files.length && (
                <motion.div
                  variants={secondaryVariant}
                  transition={{ duration: 0.2 }}
                  className="pointer-events-none absolute inset-0 z-30 mx-auto flex h-24 w-24 items-center justify-center rounded-2xl border border-dashed border-[#558fff]/80 bg-blue-50/40"
                />
              )}
            </div>

            <p
              className="relative z-20 mt-6 text-center text-[26px] leading-tight font-normal italic tracking-[-0.01em] text-[#133273]"
              style={{ fontFamily: "var(--font-display-serif), Georgia, serif" }}
            >
              {title}
            </p>
            <p className="relative z-20 mt-1.5 max-w-sm text-center text-[12.5px] leading-5 font-normal text-neutral-500">
              {description}
            </p>
          </div>
        </motion.div>
      </div>
    </MotionConfig>
  );
};

export function GridPattern() {
  const columns = 41;
  const rows = 11;
  return (
    <div className="flex shrink-0 scale-105 flex-wrap items-center justify-center gap-x-px gap-y-px bg-blue-50/80">
      {Array.from({ length: rows }).map((_, row) =>
        Array.from({ length: columns }).map((_, col) => {
          const index = row * columns + col;
          return (
            <div
              key={`${col}-${row}`}
              className={`flex h-10 w-10 shrink-0 rounded-[2px] ${
                index % 2 === 0
                  ? "bg-white"
                  : "bg-blue-50/40 shadow-[0px_0px_1px_3px_rgba(255,255,255,0.95)_inset]"
              }`}
            />
          );
        }),
      )}
    </div>
  );
}
