import type { ReactNode } from "react";

export const inputCls = "w-full border-0 border-b border-input bg-transparent py-2 text-ivory outline-hidden focus:border-gold";
export const smallBtn = "border border-border px-3 py-1.5 text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:border-gold hover:text-gold disabled:opacity-40";

export function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="border border-border">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border px-6 py-5">
        <h2 className="min-w-0 truncate text-2xl text-ivory">{title}</h2>
        {action}
      </div>
      <div className="p-6">{children}</div>
    </section>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

export const STATUS_LABEL: Record<string, string> = {
  pending: "Čaka potrditev",
  confirmed: "Potrjeno",
  cancelled: "Preklicano",
  completed: "Opravljeno",
  no_show: "Ni prišel",
};
export const STATUS_CLS: Record<string, string> = {
  pending: "border-gold/60 text-gold",
  confirmed: "border-ivory/40 text-ivory",
  cancelled: "border-destructive/50 text-destructive line-through",
  completed: "border-border text-muted-foreground",
  no_show: "border-destructive/40 text-destructive",
};

export const WEEKDAYS = ["Ponedeljek", "Torek", "Sreda", "Četrtek", "Petek", "Sobota", "Nedelja"];
