"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useRef } from "react";
import { cn } from "@/lib/cn";

/**
 * Centred glass card over a blurred forest scrim (design §7).
 * Radix handles focus trap, Esc and click-outside. Radix only returns focus to
 * a <Dialog.Trigger>; our modals open from plain buttons, so we remember the
 * focused element on open and restore it on close (design §19).
 * Overlay and content are siblings so blurs are never nested.
 */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const returnTo = useRef<HTMLElement | null>(null);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-60 bg-[rgba(10,30,22,.55)] backdrop-blur-[8px]" />
        <Dialog.Content
          {...(description ? {} : { "aria-describedby": undefined })}
          onOpenAutoFocus={() => {
            // Runs before Radix moves focus inside: this is the opener.
            returnTo.current = document.activeElement as HTMLElement | null;
          }}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            const el = returnTo.current;
            if (el?.isConnected) el.focus();
          }}
          className={cn(
            "fixed top-1/2 left-1/2 z-60 max-h-[calc(100dvh-40px)] w-[calc(100vw-40px)] max-w-[460px] -translate-1/2 overflow-y-auto rounded-card glass p-6",
            className,
          )}
        >
          <Dialog.Title className="font-display text-[26px] leading-[1.05] font-bold tracking-[-0.025em]">
            {title}
          </Dialog.Title>
          {description && (
            <Dialog.Description className="mt-2 text-muted">
              {description}
            </Dialog.Description>
          )}
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Button row at the bottom of a modal. */
export function ModalActions({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-[18px] flex flex-wrap items-center gap-2">
      {children}
    </div>
  );
}
