"use client";

import { Suspense, lazy, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

const DesignStudioModal = lazy(() =>
  import("@/components/studio/DesignStudioModal").then((mod) => ({
    default: mod.DesignStudioModal,
  })),
);

const pill =
  "tap-target inline-flex h-[38px] items-center gap-2.5 rounded-full bg-forest px-[25px] text-[15px] leading-none tracking-[0.02em] text-cream transition-colors duration-300 outline-none hover:bg-[#3b4936] focus-visible:ring-2 focus-visible:ring-forest/50 focus-visible:ring-offset-2 focus-visible:ring-offset-cream";

/** The studio itself, portaled to <body> so no header or menu stacking context can sit above it. */
export function DesignStudioPortal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <Suspense fallback={null}>
      <DesignStudioModal open={open} onClose={onClose} />
    </Suspense>,
    document.body,
  );
}

/**
 * Opens the Design Studio. Pass `onOpen` when the parent renders <DesignStudioPortal> itself (the
 * header does, so the studio can outlive the mobile menu that the button sits in); without it the
 * button keeps its own studio.
 */
export function DesignStudioButton({
  className,
  variant = "pill",
  onOpen,
}: {
  className?: string;
  variant?: "pill" | "text";
  onOpen?: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => (onOpen ? onOpen() : setOpen(true))}
        className={cn(
          variant === "pill"
            ? cn(pill, "h-9 px-4 text-sm lg:h-[38px] lg:px-[25px] lg:text-[15px]")
            : "cursor-pointer font-serif text-[34px] leading-none font-light tracking-[0.01em] outline-none focus-visible:underline focus-visible:underline-offset-8",
          className,
        )}
      >
        Design Studio
      </button>

      {!onOpen && <DesignStudioPortal open={open} onClose={() => setOpen(false)} />}
    </>
  );
}
