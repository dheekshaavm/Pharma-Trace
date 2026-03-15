import { useNotifications, useMarkRead, useMarkAllRead } from "@/hooks/use-notifications";
import { Header } from "@/components/layout/Header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, AlertTriangle, Clock, Package, CheckCheck, CheckCircle2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { Notification } from "@shared/schema";

const typeConfig: Record<string, { icon: any; color: string; bgColor: string }> = {
  low_stock: { icon: AlertTriangle, color: "text-amber-500", bgColor: "bg-amber-50 dark:bg-amber-900/20" },
  expiring: { icon: Clock, color: "text-orange-500", bgColor: "bg-orange-50 dark:bg-orange-900/20" },
  order_update: { icon: Package, color: "text-blue-500", bgColor: "bg-blue-50 dark:bg-blue-900/20" },
};

function NotifCard({ notif, onRead }: { notif: Notification; onRead: (id: number) => void }) {
  const cfg = typeConfig[notif.type] ?? typeConfig.order_update;
  const Icon = cfg.icon;
  return (
    <Card data-testid={`card-notif-${notif.id}`} className={`border-border/50 transition-all ${!notif.isRead ? "shadow-sm" : "opacity-70"}`}>
      <CardContent className="p-4 flex items-start gap-4">
        <div className={`w-10 h-10 rounded-xl ${cfg.bgColor} flex items-center justify-center flex-shrink-0 mt-0.5`}>
          <Icon className={`w-5 h-5 ${cfg.color}`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold text-sm text-foreground">{notif.title}</p>
              <p className="text-sm text-muted-foreground mt-0.5">{notif.message}</p>
              <p className="text-xs text-muted-foreground/70 mt-1">
                {formatDistanceToNow(new Date(notif.createdAt!), { addSuffix: true })}
              </p>
            </div>
            {!notif.isRead && (
              <Button
                variant="ghost"
                size="sm"
                data-testid={`button-mark-read-${notif.id}`}
                className="text-xs h-7 flex-shrink-0"
                onClick={() => onRead(notif.id)}
              >
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                Mark read
              </Button>
            )}
          </div>
        </div>
        {!notif.isRead && <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0" />}
      </CardContent>
    </Card>
  );
}

export default function NotificationsPage() {
  const { data: notifications = [], isLoading } = useNotifications();
  const markRead = useMarkRead();
  const markAllRead = useMarkAllRead();

  const unread = notifications.filter(n => !n.isRead);
  const read = notifications.filter(n => n.isRead);

  return (
    <div className="space-y-6">
      <Header title="Notifications" />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Notifications</h1>
          <p className="text-muted-foreground text-sm">{unread.length} unread alert{unread.length !== 1 ? "s" : ""}</p>
        </div>
        {unread.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            data-testid="button-mark-all-read"
            onClick={() => markAllRead.mutate()}
            disabled={markAllRead.isPending}
          >
            <CheckCheck className="w-4 h-4 mr-2" />
            Mark all read
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-20 bg-card rounded-xl animate-pulse" />)}
        </div>
      ) : notifications.length === 0 ? (
        <Card className="border-border/50">
          <CardContent className="p-12 flex flex-col items-center text-center">
            <Bell className="w-12 h-12 text-muted-foreground/30 mb-3" />
            <p className="font-medium text-foreground">No notifications</p>
            <p className="text-sm text-muted-foreground mt-1">You're all caught up!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {unread.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Unread</h2>
              {unread.map(n => <NotifCard key={n.id} notif={n} onRead={id => markRead.mutate(id)} />)}
            </div>
          )}
          {read.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Read</h2>
              {read.map(n => <NotifCard key={n.id} notif={n} onRead={id => markRead.mutate(id)} />)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
