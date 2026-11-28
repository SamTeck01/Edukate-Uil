import { LegalPage } from "../legal-page";

export const metadata = { title: "Privacy policy — edukate" };

// Describes how the app actually handles data. Final legal wording to be confirmed by the client.
export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy">
      <p className="rounded-2xl bg-white p-4 text-sm">Draft — the final policy is being confirmed and may change before launch.</p>
      <h2>What we store</h2>
      <p>Your name, email address, department, level and the courses you select; the materials you upload; and your study activity — materials opened, progress, quiz results, flashcards and conversations with Buhari.</p>
      <h2>Who can see it</h2>
      <p>Your progress and study activity are private to your account. Materials you upload are visible only to you and the reviewers until they are approved; approved materials are visible to signed-in students.</p>
      <h2>Your choices</h2>
      <p>You can update your profile at any time. To ask about or delete your data, contact us through Contact &amp; feedback.</p>
    </LegalPage>
  );
}
