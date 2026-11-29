"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/TextLayer.css";
import { ArrowLeft01Icon, ArrowRight01Icon, FullScreenIcon, ZoomInAreaIcon, ZoomOutAreaIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { recordProgress } from "./actions";

pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

const ZOOMS = [0.75, 1, 1.25, 1.5, 2, 2.5];

/**
 * Renders one page at a time (large PDFs never render all pages), so the UI stays responsive.
 * Saves the page you're on (debounced) so Continue Learning can bring you back.
 */
export function PdfViewer({ materialId, fileUrl, startPage, onError, onPages, readOnly }: {
  materialId: string; fileUrl: string; startPage: number; onError: () => void; onPages?: (n: number) => void; readOnly?: boolean;
}) {
  const [pages, setPages] = useState(0);
  const [page, setPage] = useState(Math.max(1, startPage));
  const [zoom, setZoom] = useState(1);
  const [width, setWidth] = useState(340);
  const frame = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = frame.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(el); return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!pages || readOnly) return;
    const t = setTimeout(() => recordProgress(materialId, page), 800);
    return () => clearTimeout(t);
  }, [materialId, page, pages, readOnly]);

  const go = useCallback((n: number) => setPage((p) => Math.min(Math.max(1, p + n), pages || 1)), [pages]);
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); go(1); }
    if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(-1); }
    if (e.key === "+" || e.key === "=") setZoom((z) => ZOOMS[Math.min(ZOOMS.indexOf(z) + 1, ZOOMS.length - 1)]);
    if (e.key === "-") setZoom((z) => ZOOMS[Math.max(ZOOMS.indexOf(z) - 1, 0)]);
  };
  const canFullscreen = typeof document !== "undefined" && !!document.fullscreenEnabled;

  return (
    <div ref={shell} className="relative flex flex-col gap-3 [&:fullscreen]:bg-mist [&:fullscreen]:p-4" onKeyDown={onKey}>
      <div ref={frame} tabIndex={0} role="region" aria-label={`Document, page ${page} of ${pages || "…"}. Use arrow keys to change page.`}
        className="max-h-[70dvh] overflow-auto rounded-[22px] bg-white shadow-card outline-none focus-visible:ring-4 focus-visible:ring-lime/40 [:fullscreen_&]:max-h-[calc(100dvh-110px)]">
        <Document file={fileUrl} loading={<Skeleton className="h-[440px] rounded-none" />}
          onLoadSuccess={(d) => { setPages(d.numPages); onPages?.(d.numPages); setPage((p) => Math.min(p, d.numPages)); }}
          onLoadError={onError} onSourceError={onError} error={<div />}>
          {pages > 0 && (
            <Page key={page} pageNumber={page} width={width * zoom} renderAnnotationLayer={false}
              loading={<Skeleton className="h-[440px] rounded-none" />} className="fade-in mx-auto" />
          )}
        </Document>
      </div>

      <div className="flex items-center gap-1 self-center rounded-full bg-white p-1.5 shadow-card">
        <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => go(-1)} className="flex size-11 items-center justify-center rounded-full disabled:opacity-30"><Icon icon={ArrowLeft01Icon} /></button>
        <label className="flex items-center gap-1 px-1 text-sm font-semibold tabular-nums">
          <span className="sr-only">Page</span>
          <input inputMode="numeric" aria-label="Page number" value={page} disabled={!pages}
            onChange={(e) => { const n = Number(e.target.value); if (n >= 1 && n <= pages) setPage(n); }}
            className="w-9 rounded-lg bg-surface-2 py-1 text-center outline-none focus:ring-2 focus:ring-lime" />
          <span aria-hidden="true">/ {pages || "…"}</span>
        </label>
        <button type="button" aria-label="Next page" disabled={!pages || page >= pages} onClick={() => go(1)} className="flex size-11 items-center justify-center rounded-full disabled:opacity-30"><Icon icon={ArrowRight01Icon} /></button>
        <span aria-hidden="true" className="mx-1 h-6 w-px bg-line" />
        <button type="button" aria-label="Zoom out" disabled={zoom <= ZOOMS[0]} onClick={() => setZoom((z) => ZOOMS[Math.max(ZOOMS.indexOf(z) - 1, 0)])} className="flex size-11 items-center justify-center rounded-full disabled:opacity-30"><Icon icon={ZoomOutAreaIcon} /></button>
        <span className="w-10 text-center text-xs font-semibold tabular-nums" aria-live="polite">{Math.round(zoom * 100)}%</span>
        <button type="button" aria-label="Zoom in" disabled={zoom >= ZOOMS[ZOOMS.length - 1]} onClick={() => setZoom((z) => ZOOMS[Math.min(ZOOMS.indexOf(z) + 1, ZOOMS.length - 1)])} className="flex size-11 items-center justify-center rounded-full disabled:opacity-30"><Icon icon={ZoomInAreaIcon} /></button>
        {canFullscreen && (
          <button type="button" aria-label="Full screen" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : shell.current?.requestFullscreen())} className="flex size-11 items-center justify-center rounded-full"><Icon icon={FullScreenIcon} /></button>
        )}
      </div>
    </div>
  );
}
