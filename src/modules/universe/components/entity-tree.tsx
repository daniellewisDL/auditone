"use client";

import { Building2, ChevronRight, GitBranch, Layers } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { EntityTreeNode } from "@/modules/universe/queries";

const TYPE_ICONS = {
  division: Building2,
  process: GitBranch,
  entity: Layers,
} as const;

function TreeNode({ node, depth }: { node: EntityTreeNode; depth: number }) {
  const [open, setOpen] = useState(depth < 2);
  const Icon = TYPE_ICONS[node.type];
  const hasChildren = node.children.length > 0;

  return (
    <div>
      <div
        className="group flex items-center gap-1 rounded-md py-1 pr-2 hover:bg-accent"
        style={{ paddingLeft: `${depth * 20}px` }}
      >
        <Button
          variant="ghost"
          size="icon"
          className={cn("size-6", !hasChildren && "invisible")}
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? "Collapse" : "Expand"}
        >
          <ChevronRight className={cn("size-4 transition-transform", open && "rotate-90")} />
        </Button>
        <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <Link
          href={`/universe/${node.id}`}
          className="flex-1 truncate text-sm hover:underline"
        >
          {node.name}
        </Link>
        {node.status === "inactive" && (
          <Badge variant="secondary" className="text-xs">
            inactive
          </Badge>
        )}
        <Badge variant="outline" className="hidden text-xs capitalize group-hover:inline-flex">
          {node.type}
        </Badge>
      </div>
      {open &&
        node.children.map((child) => (
          <TreeNode key={child.id} node={child} depth={depth + 1} />
        ))}
    </div>
  );
}

export function EntityTree({ tree }: { tree: EntityTreeNode[] }) {
  if (tree.length === 0) {
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        The audit universe is empty. Add a division to get started.
      </p>
    );
  }
  return (
    <div className="space-y-0.5">
      {tree.map((node) => (
        <TreeNode key={node.id} node={node} depth={0} />
      ))}
    </div>
  );
}
