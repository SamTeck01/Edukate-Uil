import { NotificationsList } from "@/features/notifications/notifications-list";

export const metadata = { title: "Notifications" };

export default function Page() {
  return (
    <>
      <h1 className="mb-2 text-[28px] font-medium tracking-[-0.03em]">Notifications</h1>
      <NotificationsList />
    </>
  );
}
