/** 3-step progress bar from artboard "04 Password recovery". */
export function Steps({ step, label }: { step: 1 | 2 | 3; label: string }) {
  return (
    <>
      <div aria-hidden="true" className="mt-[22px] flex gap-1.5">
        {[1, 2, 3].map((i) => <span key={i} className={`h-[5px] flex-1 rounded-[5px] ${i <= step ? "bg-ink" : "bg-track"}`} />)}
      </div>
      <p className="mt-2 text-[13px] font-semibold text-text-2">Step {step} of 3 · {label}</p>
    </>
  );
}
