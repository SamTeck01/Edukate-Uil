import { BackHeader } from "@/features/profile/back-header";
import { ChangePasswordForm } from "@/features/profile/password-form";

export const metadata = { title: "Change password — edukate" };

export default function ChangePasswordPage() {
  return (
    <>
      <BackHeader title="Change password" />
      <p className="-mt-2 mb-5 text-sm text-text-2">For your security, enter your current password first.</p>
      <ChangePasswordForm />
    </>
  );
}
