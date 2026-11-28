import { LegalPage } from "../legal-page";

export const metadata = { title: "Terms of use — edukate" };

// Final legal wording to be confirmed by the client.
export default function TermsPage() {
  return (
    <LegalPage title="Terms of use">
      <p className="rounded-2xl bg-white p-4 text-sm">Draft — the final terms are being confirmed and may change before launch.</p>
      <h2>Using edukate</h2>
      <p>edukate is for studying. Keep your account details to yourself and use the platform respectfully.</p>
      <h2>Uploading materials</h2>
      <p>Only upload materials you are allowed to share. Uploads are reviewed and may be rejected or removed, for example if they are duplicates, incorrect, or shared without permission.</p>
      <h2>Buhari</h2>
      <p>Buhari explains the material you have open and can make mistakes. Check important answers against the material and your lecturers.</p>
    </LegalPage>
  );
}
