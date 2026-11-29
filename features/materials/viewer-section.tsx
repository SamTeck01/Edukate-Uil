"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Component, useState } from "react";
import { Alert02Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";

// pdf.js only runs in the browser.
const PdfViewer = dynamic(() => import("./pdf-viewer").then((m) => m.PdfViewer), { ssr: false, loading: () => <Skeleton className="h-[440px] rounded-[22px]" /> });

export function ViewerSection({ materialId, startPage, canDownload, courseHref, isPdf, readOnly }: {
  materialId: string; startPage: number; canDownload: boolean; courseHref: string; isPdf: boolean; readOnly?: boolean;
}) {
  const [failed, setFailed] = useState(!isPdf);
  const [attempt, setAttempt] = useState(0);
  if (failed) {
    return (
      <div role="alert" className="flex flex-col items-center rounded-[22px] bg-white px-6 py-8 text-center shadow-card">
        <span className="flex size-14 items-center justify-center rounded-full bg-danger-soft text-danger"><Icon icon={Alert02Icon} size={26} /></span>
        <h2 className="mt-4 text-lg font-semibold">{isPdf ? "This file didn’t load" : "This file can’t be previewed here"}</h2>
        <p className="mt-1 max-w-xs text-sm text-text-2">{isPdf ? "Check your connection and try again." : "Only PDFs open in the viewer."}{canDownload ? " You can also download it to read on your device." : ""}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {isPdf && <button type="button" onClick={() => { setFailed(false); setAttempt((a) => a + 1); }} className="flex h-11 items-center rounded-full bg-ink px-5 font-semibold text-white">Try again</button>}
          {canDownload && <a href={`/api/materials/${materialId}/file?download=1`} className="flex h-11 items-center rounded-full bg-white px-5 font-semibold shadow-card">Download</a>}
          <Link href={courseHref} className="flex h-11 items-center rounded-full px-4 font-semibold underline">Back to course</Link>
        </div>
      </div>
    );
  }
  return (
    <PdfErrorBoundary key={attempt} onError={() => setFailed(true)}>
      <PdfViewer materialId={materialId} fileUrl={`/api/materials/${materialId}/file?v=${attempt}`} startPage={startPage} readOnly={readOnly} onError={() => setFailed(true)} />
    </PdfErrorBoundary>
  );
}

/** pdf.js can throw while rendering a bad/missing file — keep that inside the viewer, not the whole page. */
class PdfErrorBoundary extends Component<{ onError: () => void; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}
