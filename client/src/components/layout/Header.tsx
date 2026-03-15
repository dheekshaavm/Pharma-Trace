import { Bell, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { useNotifications } from "@/hooks/use-notifications";

interface HeaderProps {
  title?: string;
  searchValue?: string;
  onSearch?: (v: string) => void;
}

export function Header({ title, searchValue, onSearch }: HeaderProps) {
  const { data: notifications = [] } = useNotifications();
  const unread = notifications.filter(n => !n.isRead).length;

  return (
    <header className="h-14 bg-background border-b border-border flex items-center justify-between px-6 sticky top-0 z-10">
      <div className="flex items-center gap-4 flex-1">
        {title && <h2 className="text-base font-semibold text-foreground hidden md:block">{title}</h2>}
        {onSearch && (
          <div className="relative max-w-sm flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              data-testid="input-search"
              placeholder="Search..."
              value={searchValue}
              onChange={e => onSearch(e.target.value)}
              className="pl-9 h-9 text-sm bg-muted/50 border-transparent rounded-lg"
            />
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Link href="/notifications">
          <Button
            variant="ghost"
            size="icon"
            data-testid="button-notifications"
            className="relative h-9 w-9 rounded-lg"
          >
            <Bell className="w-4 h-4" />
            {unread > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-destructive rounded-full border border-background" />
            )}
          </Button>
        </Link>
        <p className="text-xs text-muted-foreground hidden md:block">
          {new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}
        </p>
      </div>
    </header>
  );
}
