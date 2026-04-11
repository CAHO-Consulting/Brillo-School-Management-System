import { useQuery } from "@tanstack/react-query";
import { useRole } from "@/lib/role";

const USER_IDS: Record<string, number> = {
  parent: 1,
  elevated_teacher: 3,
};
const USER_TYPES: Record<string, string> = {
  parent: "parent",
  elevated_teacher: "staff",
};

export function useUnreadMessages(): number {
  const { role } = useRole();
  const userId = USER_IDS[role];
  const userType = USER_TYPES[role];

  const { data } = useQuery({
    queryKey: ["/api/messages/unread-count", userId, userType],
    queryFn: async () => {
      const res = await fetch(`/api/messages/${userId}?userType=${userType}`);
      const threads = (await res.json()) as { unreadCount: number }[];
      return threads.reduce((sum, t) => sum + (t.unreadCount ?? 0), 0);
    },
    enabled: !!userId && !!userType,
    refetchInterval: 30_000,
  });

  return data ?? 0;
}
