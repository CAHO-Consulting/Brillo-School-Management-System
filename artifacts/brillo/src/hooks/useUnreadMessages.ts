import { useQuery } from "@tanstack/react-query";
import { useRole } from "@/lib/role";

const USER_IDS: Record<string, number> = {
  parent: 1,
  teacher: 1,
  elevated_teacher: 3,
  admin: 5,
  super_admin: 6,
};
const USER_TYPES: Record<string, string> = {
  parent: "parent",
  teacher: "staff",
  elevated_teacher: "staff",
  admin: "staff",
  super_admin: "staff",
};

export function useUnreadMessages(): number {
  const { role } = useRole();
  const userId = USER_IDS[role];
  const userType = USER_TYPES[role];

  // Unread from group conversations (all roles — teacher, admin, parent all use conversations now)
  const { data: convUnread } = useQuery({
    queryKey: ["/api/conversations/unread-count", userId, userType],
    queryFn: async () => {
      const res = await fetch(`/api/conversations?userId=${userId}&userType=${userType}`);
      const convs = (await res.json()) as { unreadCount: number }[];
      return convs.reduce((sum, c) => sum + (c.unreadCount ?? 0), 0);
    },
    enabled: !!userId && !!userType,
    refetchInterval: 30_000,
  });

  // Unread from direct messages (admin ↔ families/staff; parent ↔ admin)
  const { data: dmUnread } = useQuery({
    queryKey: ["/api/messages/unread-count", userId, userType],
    queryFn: async () => {
      const res = await fetch(`/api/messages/${userId}?userType=${userType}`);
      const threads = (await res.json()) as { unreadCount: number }[];
      return threads.reduce((sum, t) => sum + (t.unreadCount ?? 0), 0);
    },
    enabled: !!userId && !!userType && (role === "admin" || role === "super_admin"),
    refetchInterval: 30_000,
  });

  return (convUnread ?? 0) + (dmUnread ?? 0);
}
