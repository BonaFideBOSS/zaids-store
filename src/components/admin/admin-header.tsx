"use client";

import { LogOut } from "lucide-react";

import { useSession, signOut } from "@/hooks/use-session";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

function getInitials(name: string | undefined | null): string {
  if (!name) return "A";
  return name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function AdminHeader() {
  const { user, isLoading } = useSession();

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 h-4" />

      <h1 className="text-sm font-medium">Admin Panel</h1>

      <div className="ml-auto flex items-center gap-3">
        {!isLoading && user && (
          <div className="flex items-center gap-2">
            <Avatar size="sm">
              {user.image && (
                <AvatarImage src={user.image} alt={user.name ?? "Admin"} />
              )}
              <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
            </Avatar>
            <span className="hidden text-sm font-medium sm:inline-block">
              {user.name}
            </span>
          </div>
        )}

        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => signOut({ fetchOptions: { onSuccess: () => window.location.assign("/sign-in") } })}
          aria-label="Sign out"
        >
          <LogOut />
        </Button>
      </div>
    </header>
  );
}
