import { BadgeCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { IIA_STANDARDS, IIA_STANDARDS_URL, type StandardId } from "@/lib/standards";

/**
 * Conformance badge: shows which IIA Global Internal Audit Standards (2024)
 * a screen or workflow supports. Renders "IIA Std 9.4" chips with the
 * standard's title on hover and a link to the official Standards.
 */
export function StandardRef({ ids }: { ids: StandardId[] }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {ids.map((id) => (
        <Tooltip key={id}>
          <TooltipTrigger
            render={
              <a
                href={IIA_STANDARDS_URL}
                target="_blank"
                rel="noreferrer"
                className="no-underline"
              />
            }
          >
            <Badge variant="outline" className="gap-1 font-normal text-muted-foreground">
              <BadgeCheck className="size-3" aria-hidden />
              IIA Std {id}
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            <p className="max-w-64">
              Standard {id} — {IIA_STANDARDS[id]}. This workflow supports
              conformance with the IIA Global Internal Audit Standards (2024).
            </p>
          </TooltipContent>
        </Tooltip>
      ))}
    </span>
  );
}
