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

export function DesignStudioButton({
  className,
  variant = "pill",
}: {
  className?: string;
  variant?: "pill" | "text";
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          variant === "pill"
            ? cn(pill, "h-9 px-4 text-sm lg:h-[38px] lg:px-[25px] lg:text-[15px]")
            : "font-serif text-[34px] leading-none font-light tracking-[0.01em] outline-none focus-visible:underline focus-visible:underline-offset-8",
          className,
        )}
      >
        Design Studio
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <Suspense fallback={null}>
            <DesignStudioModal open={open} onClose={() => setOpen(false)} />
          </Suspense>,
          document.body,
        )}
    </>
  );
}
