import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  PillBottle, 
  Truck, 
  ShoppingCart,
  Settings,
  HelpCircle,
  Stethoscope
} from "lucide-react";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Inventory", href: "/inventory", icon: PillBottle },
  { name: "Suppliers", href: "/suppliers", icon: Truck },
  { name: "Supply Chain", href: "/orders", icon: ShoppingCart },
];

export function Sidebar() {
  const [location] = useLocation();

  return (
    <div className="flex flex-col w-64 h-screen bg-card border-r border-border shadow-sm flex-shrink-0 relative z-20">
      <div className="p-6 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
          <Stethoscope className="w-6 h-6" />
        </div>
        <div>
          <h1 className="font-bold text-lg leading-tight tracking-tight">PharmaSync</h1>
          <p className="text-xs text-muted-foreground font-medium">Inventory Control</p>
        </div>
      </div>

      <div className="px-4 py-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4 px-2">
          Menu
        </p>
        <nav className="space-y-1">
          {navigation.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link 
                key={item.name} 
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium transition-all duration-200 group",
                  isActive 
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/20" 
                    : "text-foreground/70 hover:bg-muted hover:text-foreground"
                )}
              >
                <item.icon className={cn(
                  "w-5 h-5",
                  isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-primary"
                )} />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-auto p-4">
        <div className="bg-muted/50 rounded-2xl p-4 border border-border/50">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-background border border-border flex items-center justify-center">
              <span className="text-xs font-bold">JD</span>
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold truncate">Dr. John Doe</p>
              <p className="text-xs text-muted-foreground truncate">Admin</p>
            </div>
          </div>
          <div className="flex gap-1">
            <button className="flex-1 flex items-center justify-center py-1.5 text-muted-foreground hover:bg-background hover:text-foreground rounded-md transition-colors">
              <Settings className="w-4 h-4" />
            </button>
            <button className="flex-1 flex items-center justify-center py-1.5 text-muted-foreground hover:bg-background hover:text-foreground rounded-md transition-colors">
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
