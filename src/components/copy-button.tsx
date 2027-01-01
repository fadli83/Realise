"use client";

import { toast } from "./toast";

export function CopyButton({ text, label }: { text: string; label: string }) {
  return (
    <button type="button" className="btn-outline" onClick={() => navigator.clipboard.writeText(text).then(() => toast("Copied. Paste it into a chat or an email."), () => toast("This browser did not allow copying."))}>{label}</button>
  );
}
