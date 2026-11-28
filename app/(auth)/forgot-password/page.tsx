import { AuthFrame, AuthHeader } from "@/features/auth/auth-header";
import { ForgotForm } from "@/features/auth/forgot-form";

export const metadata = { title: "Reset password — edukate" };

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <AuthFrame glowTop={-400}>
      <AuthHeader back="/login" backLabel="Back to login" showLogo={false} />
      <ForgotForm notice={error === "expired" ? "That reset link has expired or was already used. Request a new one below." : undefined} />
    </AuthFrame>
  );
}
