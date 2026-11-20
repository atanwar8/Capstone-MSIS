import React from "react";
import { ChevronDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

/** One account control for every signed-in role. The caller supplies its own
 * profile details and permitted actions; this component changes no permissions. */
export default function AccountMenu({ me, children }: {
  me: { name: string; title: string };
  children: React.ReactNode;
}) {
  const initials = me.name.split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]).join("");
  return <Popover>
    <PopoverTrigger asChild>
      <button className="rv-me" aria-label={`Your profile: ${me.name}`}>
        <span className="rv-account-avatar" aria-hidden="true">{initials}</span>
        <span className="rv-me-text"><strong>{me.name}</strong><small>{me.title}</small></span>
        <ChevronDown size={14} />
      </button>
    </PopoverTrigger>
    <PopoverContent align="end" sideOffset={10} className="rv-pop">{children}</PopoverContent>
  </Popover>;
}
