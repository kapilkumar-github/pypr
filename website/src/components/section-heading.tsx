import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  className,
  id,
}: {
  eyebrow?: string;
  title: string;
  className?: string;
  id?: string;
}) {
  return (
    <div className={cn("max-w-3xl", className)}>
      {eyebrow && (
        <p className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-muted">
          {eyebrow}
        </p>
      )}
      <h2
        id={id}
        className="font-display text-4xl font-semibold tracking-[-0.03em] text-balance md:text-5xl"
      >
        {title}
      </h2>
    </div>
  );
}
