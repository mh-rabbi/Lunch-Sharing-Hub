"use client";

import { useState } from "react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api/errors";
import { Button, type ButtonProps } from "./Button";

/** Button for authenticated CSV downloads: shows "Downloading…" and toasts failures. */
export function DownloadButton({
  download,
  children,
  ...props
}: Omit<ButtonProps, "onClick" | "pending"> & {
  download: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      {...props}
      pending={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await download();
        } catch (e) {
          toast(errorMessage(e));
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? "Downloading…" : children}
    </Button>
  );
}
