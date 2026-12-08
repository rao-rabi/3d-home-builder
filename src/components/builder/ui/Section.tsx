import type { ReactNode } from "react";

interface SectionProps {
  title: string;
  description?: string;
  children: ReactNode;
}

export function Section({ title, description, children }: SectionProps) {
  return (
    <section className="space-y-3 border-b border-zinc-100 pb-5 last:border-b-0">
      <div>
        <h3 className="text-sm font-semibold text-zinc-900">{title}</h3>
        {description && <p className="mt-0.5 text-xs leading-5 text-zinc-500">{description}</p>}
      </div>
      {children}
    </section>
  );
}
