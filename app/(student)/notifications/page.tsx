import { ActiveAnnouncements } from "@/features/notifications/active-announcements";
import { NotificationsList } from "@/features/notifications/notifications-list";

export const metadata = { title: "Notifications" };

export default async function Page() {
  return (
    <>
      <h1 className="mb-2 text-[28px] font-medium tracking-[-0.03em]">Notifications</h1>
      <ActiveAnnouncements limit={5} />
      <NotificationsList />
    </>
  );
}
