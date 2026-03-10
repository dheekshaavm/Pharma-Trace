import { Search, Bell, Menu } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function Header() {
  return (
    <header className="h-16 bg-background border-b border-border/50 flex items-center justify-between px-8 sticky top-0 z-10 backdrop-blur-md bg-background/80">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" className="md:hidden">
          <Menu className="w-5 h-5" />
        </Button>
        
        <div className="relative hidden md:block w-96">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input 
            placeholder="Search drugs, suppliers, or orders..." 
            className="pl-9 bg-card border-transparent shadow-sm focus-visible:ring-primary/20 focus-visible:border-primary rounded-full"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" className="rounded-full relative w-10 h-10 border-border/50 bg-card shadow-sm">
          <Bell className="w-4 h-4 text-foreground/70" />
          <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-destructive rounded-full border-2 border-card"></span>
        </Button>
        <div className="text-right hidden md:block mr-2">
          <p className="text-xs font-semibold text-foreground/80">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        </div>
      </div>
    </header>
  );
}
