import React from "react";
import { ChevronDown, ChevronsUpDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

/** One account control for every signed-in role. The caller supplies its own
 * profile details and permitted actions; this component changes no permissions. */
export default function AccountMenu({ me, children, switchable = false }: {
  me: { name: string; title: string };
  children: React.ReactNode;
  /** 2 Dec 2026: the menu also switches to another person of the same role; the
   * up/down chevron in a small tile says so (Board UI's team-menu trigger). */
  switchable?: boolean;
}) {
  const initials = me.name.split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]).join("");
  return <Popover>
    <PopoverTrigger asChild>
      <button className="rv-me" aria-label={`Your profile: ${me.name}`}>
        <span className="rv-account-avatar" aria-hidden="true">{initials}</span>
        <span className="rv-me-text"><strong>{me.name}</strong><small>{me.title}</small></span>
        {switchable ? (
          <span className="rv-me-switch" aria-hidden="true"><ChevronsUpDown size={13} /></span>
        ) : (
          <ChevronDown size={14} />
        )}
      </button>
    </PopoverTrigger>
    <PopoverContent align="end" sideOffset={10} className="rv-pop">{children}</PopoverContent>
  </Popover>;
}
