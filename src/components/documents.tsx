"use client";

import { Eraser, FileCheck2, ImageUp, PenLine, UploadCloud, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Badge, type Tone } from "@/components/ui/badge";
import { Segmented } from "@/components/ui/misc";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";

// ============================================================================
// Documents: the passport page, the Certificate of Competency and the signature.
// Shared by the booking wizard, the review page (after payment) and the edit page (before payment).
// The server checks every file again; these checks only save a wasted upload.
// ============================================================================

export type DocField = "passport" | "coc" | "signature";
export type DocState = "ACCEPTED" | "CHECKING" | "REJECTED" | "MISSING";
export type SignatureMethod = "DRAWN" | "UPLOADED";
export type SignatureValue = { method: SignatureMethod; file: File; preview: string };

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_SIGNATURE_BYTES = 2 * 1024 * 1024;
export const MAX_TOTAL_BYTES = 14 * 1024 * 1024;

export const DOC_LABEL: Record<DocField, string> = {
  passport: "Passport data page",
  coc: "Certificate of Competency",
  signature: "Your signature",
};

const DOC_ACCEPT = ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";
const SIGNATURE_ACCEPT = ".jpg,.jpeg,.png,image/jpeg,image/png";
const DOC_TYPES = ["application/pdf", "image/jpeg", "image/png"];

/** What is wrong with a chosen passport or CoC file, before it is sent. */
export function checkDocFile(file: File, limit = MAX_FILE_BYTES): string | null {
  if (/\.(heic|heif)$/i.test(file.name) || /heic|heif/i.test(file.type))
    return "iPhone HEIC photos are not accepted. Switch the camera to “Most Compatible” or share the photo as JPG.";
  if (file.type && !DOC_TYPES.includes(file.type) && !/\.(pdf|jpe?g|png)$/i.test(file.name))
    return "Use a PDF, JPG or PNG file.";
  if (file.size > limit) return `This file is ${formatBytes(file.size)}. The limit is ${formatBytes(limit)}.`;
  return null;
}

export const DOC_STATE: Record<DocState, { label: string; tone: Tone }> = {
  ACCEPTED: { label: "Accepted", tone: "success" },
  CHECKING: { label: "Being checked", tone: "blue" },
  REJECTED: { label: "Needs replacing", tone: "danger" },
  MISSING: { label: "Missing", tone: "warning" },
};

export function DocStateBadge({ state }: { state: DocState }) {
  const s = DOC_STATE[state];
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

/** A file drop target that also opens the picker. One file. */
export function DropZone({ field, label, hint, file, error, required = true, onPick, compact }: {
  field: string;
  label: string;
  hint?: string;
  file?: File;
  error?: string;
  required?: boolean;
  onPick: (f: File | undefined) => void;
  compact?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <div>
      <input ref={input} id={`file-${field}`} name={field} type="file" accept={DOC_ACCEPT} className="sr-only"
        aria-invalid={error ? true : undefined} aria-label={label} onChange={(e) => onPick(e.target.files?.[0])} />
      <label htmlFor={`file-${field}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files?.[0]; if (f) onPick(f); }}
        className={cn("flex cursor-pointer items-center gap-3.5 rounded-xl border-[1.5px] px-4 text-sm transition-all focus-within:ring-[3px] focus-within:ring-brand/25",
          compact ? "min-h-14 py-2.5" : "min-h-[76px] py-3.5",
          file ? "border-solid border-success/40 bg-success-50/50" : "border-dashed border-border-strong bg-surface hover:border-brand-600 hover:bg-brand-50/40",
          over && "border-brand-600 bg-brand-50", error && "border-danger/60 bg-danger-50/30")}>
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg", file ? "bg-success/10 text-success" : "bg-surface-2 text-muted-foreground")}>
          {file ? <FileCheck2 className="size-5" aria-hidden /> : <UploadCloud className="size-5" aria-hidden />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-navy">{label} {required && <span className="text-danger" aria-hidden>*</span>}</span>
          <span className="block truncate text-[13px] text-muted-foreground">
            {file ? `${file.name} · ${formatBytes(file.size)}` : hint ?? <><span className="sm:hidden">Tap to choose a file</span><span className="hidden sm:inline">Drop a file here or click to choose</span></>}
          </span>
        </span>
        {file && (
          <button type="button" className="rounded-md p-1.5 text-muted-foreground hover:bg-navy/5 hover:text-foreground" aria-label={`Remove ${label}`}
            onClick={(e) => { e.preventDefault(); if (input.current) input.current.value = ""; onPick(undefined); }}>
            <X className="size-4" />
          </button>
        )}
      </label>
      {error && <p className="mt-1.5 text-[13px] font-medium text-danger" role="alert">{error}</p>}
    </div>
  );
}

/**
 * The signature, two ways: drawn on a pad (finger, stylus or mouse) or uploaded as a photo or scan.
 * Either way the result is one PNG or JPG, with how it was made.
 */
export function SignatureInput({ value, onChange, error }: {
  value: SignatureValue | undefined;
  onChange: (v: SignatureValue | undefined) => void;
  error?: string;
}) {
  const [method, setMethod] = useState<SignatureMethod>(value?.method ?? "DRAWN");
  const [fileError, setFileError] = useState<string | null>(null);
  // A signature drawn earlier (the student came back to this step) is shown, not a blank pad
  const [padOpen, setPadOpen] = useState(value?.method !== "DRAWN");
  const input = useRef<HTMLInputElement>(null);

  function switchTo(m: SignatureMethod) {
    if (m === method) return;
    setMethod(m);
    setFileError(null);
    setPadOpen(true);
    onChange(undefined);
  }

  function pickUpload(file: File | undefined) {
    setFileError(null);
    if (!file) return onChange(undefined);
    if (/\.(heic|heif)$/i.test(file.name) || /heic|heif/i.test(file.type))
      return setFileError("iPhone HEIC photos are not accepted. Share the photo as JPG instead.");
    if (!/^image\/(jpeg|png)$/.test(file.type) && !/\.(jpe?g|png)$/i.test(file.name))
      return setFileError("Use a JPG or PNG image of your signature.");
    if (file.size > MAX_SIGNATURE_BYTES)
      return setFileError(`This image is ${formatBytes(file.size)}. The limit is ${formatBytes(MAX_SIGNATURE_BYTES)}.`);
    onChange({ method: "UPLOADED", file, preview: URL.createObjectURL(file) });
  }

  const shown = error ?? fileError ?? undefined;

  return (
    <div className="space-y-3">
      <Segmented<SignatureMethod> value={method} onChange={switchTo} className="w-full sm:w-auto"
        items={[
          { value: "DRAWN", label: <><PenLine className="size-3.5" aria-hidden /> Draw it</> },
          { value: "UPLOADED", label: <><ImageUp className="size-3.5" aria-hidden /> Upload a photo</> },
        ]} />

      {method === "DRAWN" && !padOpen && value?.method === "DRAWN" ? (
        <div className="flex items-center gap-4 rounded-xl border border-success/40 bg-success-50/40 p-3">
          <span className="grid h-20 w-48 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value.preview} alt="Your signature" className="max-h-full max-w-full object-contain" />
          </span>
          <span className="min-w-0 flex-1 text-[13px] text-muted-foreground">Your drawn signature.</span>
          <button type="button" onClick={() => { setPadOpen(true); onChange(undefined); }}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[13px] font-semibold text-ink-soft hover:bg-navy/5">
            <Eraser className="size-3.5" aria-hidden /> Draw again
          </button>
        </div>
      ) : method === "DRAWN" ? (
        <SignaturePad invalid={Boolean(shown)} onChange={(file) => onChange(file ? { method: "DRAWN", file, preview: URL.createObjectURL(file) } : undefined)} />
      ) : (
        <div>
          <input ref={input} id="file-signature" name="signature" type="file" accept={SIGNATURE_ACCEPT} className="sr-only"
            aria-label="Signature image" onChange={(e) => pickUpload(e.target.files?.[0])} />
          {value?.method === "UPLOADED" ? (
            <div className="flex items-center gap-4 rounded-xl border border-success/40 bg-success-50/40 p-3">
              <span className="grid h-20 w-40 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={value.preview} alt="Your signature" className="max-h-full max-w-full object-contain" />
              </span>
              <span className="min-w-0 flex-1 text-[13px]">
                <span className="block truncate font-semibold text-navy">{value.file.name}</span>
                <span className="text-muted-foreground">{formatBytes(value.file.size)}</span>
              </span>
              <button type="button" className="rounded-md p-1.5 text-muted-foreground hover:bg-navy/5 hover:text-foreground" aria-label="Remove signature"
                onClick={() => { if (input.current) input.current.value = ""; onChange(undefined); }}>
                <X className="size-4" />
              </button>
            </div>
          ) : (
            <label htmlFor="file-signature"
              className={cn("flex min-h-[148px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-[1.5px] border-dashed border-border-strong bg-surface px-4 py-6 text-center text-sm transition-colors hover:border-brand-600 hover:bg-brand-50/40 focus-within:ring-[3px] focus-within:ring-brand/25",
                shown && "border-danger/60 bg-danger-50/30")}>
              <span className="grid size-10 place-items-center rounded-lg bg-surface-2 text-muted-foreground"><ImageUp className="size-5" aria-hidden /></span>
              <span className="font-semibold text-navy">Choose a photo of your signature</span>
              <span className="max-w-xs text-[13px] text-muted-foreground">Sign in dark ink on plain white paper and photograph it close up. JPG or PNG, up to {formatBytes(MAX_SIGNATURE_BYTES)}.</span>
            </label>
          )}
        </div>
      )}
      {shown && <p className="text-[13px] font-medium text-danger" role="alert">{shown}</p>}
    </div>
  );
}

/** A drawing pad. Calls onChange with a PNG after each stroke, or undefined once cleared. */
function SignaturePad({ onChange, invalid }: { onChange: (file: File | undefined) => void; invalid?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [empty, setEmpty] = useState(true);
  // The parent passes a new function each render; keep the latest without redrawing
  const changed = useRef(onChange);
  changed.current = onChange;

  // Size the drawing surface to the element and the screen's pixel density, so lines stay crisp
  const fit = useCallback(() => {
    const c = canvas.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    c.width = Math.round(r.width * dpr);
    c.height = Math.round(r.height * dpr);
    const ctx = c.getContext("2d")!;
    ctx.scale(dpr, dpr);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#0b1f33";
    ctx.lineWidth = 2.4;
    setEmpty(true);
  }, []);

  useEffect(() => {
    fit();
    // A resize clears the drawing; ask for it again rather than stretch it
    let width = canvas.current?.getBoundingClientRect().width ?? 0;
    const onResize = () => {
      const w = canvas.current?.getBoundingClientRect().width ?? 0;
      if (Math.abs(w - width) > 1) {
        width = w;
        fit();
        changed.current(undefined);
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [fit]);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  function down(e: React.PointerEvent<HTMLCanvasElement>) {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    const p = point(e);
    last.current = p;
    const ctx = e.currentTarget.getContext("2d")!;
    ctx.beginPath();
    ctx.arc(p.x, p.y, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fill();
  }

  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current || !last.current) return;
    const ctx = e.currentTarget.getContext("2d")!;
    const p = point(e);
    const mid = { x: (last.current.x + p.x) / 2, y: (last.current.y + p.y) / 2 };
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.quadraticCurveTo(last.current.x, last.current.y, mid.x, mid.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
  }

  function up() {
    if (!drawing.current) return;
    drawing.current = false;
    last.current = null;
    setEmpty(false);
    canvas.current?.toBlob((blob) => {
      if (blob) changed.current(new File([blob], "signature.png", { type: "image/png" }));
    }, "image/png");
  }

  function clear() {
    fit();
    changed.current(undefined);
  }

  return (
    <div className={cn("overflow-hidden rounded-xl border-[1.5px] bg-white transition-colors", invalid ? "border-danger/60" : empty ? "border-dashed border-border-strong" : "border-solid border-success/40")}>
      <div className="relative">
        <canvas ref={canvas} aria-label="Signature pad: draw your signature with your finger, a stylus or the mouse" role="img"
          className="block h-44 w-full cursor-crosshair touch-none sm:h-48"
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={up} />
        {/* The line to sign on */}
        <div className="pointer-events-none absolute inset-x-6 bottom-10 border-b border-navy/20" aria-hidden />
        {empty && (
          <p className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-muted-foreground/80" aria-hidden>
            Sign here
          </p>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-border bg-surface-2 px-3 py-2 text-[13px] text-muted-foreground">
        <span>Sign as you would on paper.</span>
        <button type="button" onClick={clear} disabled={empty}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-semibold text-ink-soft hover:bg-navy/5 disabled:opacity-40">
          <Eraser className="size-3.5" aria-hidden /> Clear
        </button>
      </div>
    </div>
  );
}
