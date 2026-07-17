import { StandardRef } from "@/components/standard-ref";
import type { StandardId } from "@/lib/standards";

export function PageHeader({
  title,
  description,
  standards,
  actions,
}: {
  title: string;
  description?: string;
  standards?: StandardId[];
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {standards && standards.length > 0 && <StandardRef ids={standards} />}
        </div>
        {description && (
          <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
