import type { InputHTMLAttributes, ReactNode } from "react";
import { messageFor } from "@/lib/auth/messages";

export function Field({ label, name, ...props }: { label: string; name: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      <input
        name={name}
        required
        {...props}
        className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus-visible:outline-2 focus-visible:outline-brand-600"
      />
    </label>
  );
}

export function Button({ children }: { children: ReactNode }) {
  return (
    <button type="submit" className="rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
      {children}
    </button>
  );
}

export function Notice({ code }: { code: unknown }) {
  const message = messageFor(code);
  return message ? <p role="status" className="rounded-md border border-slate-300 bg-white p-3 text-sm">{message}</p> : null;
}
