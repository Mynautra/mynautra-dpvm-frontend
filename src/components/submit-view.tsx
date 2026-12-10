"use client";

import { CalendarClock, Check, CheckCircle2, Download, FileCheck2, PenLine, UploadCloud, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LinkProblemCard, Loading, MissingToken, StatusPanel } from "@/components/link-states";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api, downloadFilledForm, linkProblem, type LinkProblem } from "@/lib/api";
import { formatBytes, formatDate } from "@/lib/format";
import type { FileProblem, SubmitDetails } from "@/lib/types";
import { useLinkToken } from "@/lib/use-link-token";
import { cn } from "@/lib/utils";

type Field = SubmitDetails["files"][number]["field"];

const TYPES: Record<string, string> = { PDF: ".pdf", JPG: ".jpg,.jpeg", PNG: ".png" };

export function SubmitView() {
  const token = useLinkToken("submit");
  const [d, setD] = useState<SubmitDetails | null>(null);
  const [problem, setProblem] = useState<{ kind: LinkProblem; message: string } | null>(null);
  const [files, setFiles] = useState<Partial<Record<Field, File>>>({});
  const [fileErrors, setFileErrors] = useState<Partial<Record<Field, string>>>({});
  const [problems, setProblems] = useState<FileProblem[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [downloaded, setDownloaded] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    api<SubmitDetails>("GET", "/dpvm/submit", { token }).then((r) => {
      const p = linkProblem(r);
      if (p || !r.data) setProblem({ kind: p ?? "unavailable", message: r.message });
      else setD(r.data);
    });
  }, [token]);

  async function download() {
    if (!token) return;
    setDownloading(true);
    setDownloadError(null);
    const r = await downloadFilledForm(token);
    setDownloading(false);
    if (r.ok) setDownloaded(true);
    else if (r.status === 404 || r.status === 410 || r.status === 409) setProblem({ kind: linkProblem(r) ?? "invalid", message: r.message });
    else setDownloadError(r.message);
  }

  function pick(field: Field, file: File | undefined) {
    if (!d) return;
    setProblems([]);
    setFormError(null);
    if (file && file.size > d.limits.maxFileBytes) {
      setFileErrors((e) => ({ ...e, [field]: `This file is ${formatBytes(file.size)}. The limit is ${formatBytes(d.limits.maxFileBytes)} per file.` }));
      return setFiles((f) => ({ ...f, [field]: undefined }));
    }
    setFileErrors((e) => ({ ...e, [field]: undefined }));
    setFiles((f) => ({ ...f, [field]: file }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!d || !token) return;
    const missing = d.files.filter((x) => x.required && !files[x.field]);
    if (missing.length) {
      setFileErrors(Object.fromEntries(missing.map((m) => [m.field, "Choose a file"])));
      return setFormError("Please add all three documents.");
    }
    const total = Object.values(files).reduce((n, f) => n + (f?.size ?? 0), 0);
    if (total > d.limits.maxTotalBytes) return setFormError(`The documents are larger than ${formatBytes(d.limits.maxTotalBytes)} together. Please upload smaller files.`);

    const form = new FormData();
    for (const x of d.files) if (files[x.field]) form.append(x.field, files[x.field]!);
    setBusy(true);
    setFormError(null);
    setProblems([]);
    const r = await api("POST", "/dpvm/submit", { token, form });
    setBusy(false);
    if (r.ok) return setSent(r.message);
    if (r.status === 409 && /already been submitted/i.test(r.message)) return setProblem({ kind: "done", message: r.message });
    if (r.fileProblems.length) return setProblems(r.fileProblems);
    setFormError(r.status === 429 ? "You have tried too many times. Please wait a few minutes." : r.message);
  }

  if (token === undefined) return <Loading />;
  if (token === null) return <MissingToken />;
  if (problem) return <LinkProblemCard problem={problem.kind} message={problem.message} />;
  if (!d) return <Loading />;

  if (sent) {
    return <StatusPanel icon={<CheckCircle2 aria-hidden />} tone="bg-success-50 text-success" title="Documents received">{sent}</StatusPanel>;
  }

  const added = d.files.filter((x) => files[x.field]).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-5 py-3.5 shadow-[var(--shadow-sm)]">
        <p className="text-sm text-ink-soft">Hello {d.firstName} · <span className="text-muted-foreground">{d.intake.label}</span></p>
        <p className="inline-flex items-center gap-1.5 rounded-full bg-warning-50 px-3 py-1 text-[13px] font-semibold text-warning">
          <CalendarClock className="size-3.5" aria-hidden /> Send by {formatDate(d.windowEndsAt)}
        </p>
      </div>

      <Card className="overflow-hidden">
        <ol>
          <Step n={1} title="Download your filled form" done={downloaded} icon={<Download />}>
            <p>We have filled in your details and the declarations you ticked when you booked. You only need to add the date and sign.</p>
            <Button variant={downloaded ? "outline" : "primary"} onClick={download} loading={downloading} className="mt-4">
              <Download /> {downloaded ? "Download again" : "Download your form (PDF)"}
            </Button>
            {downloadError && <Alert variant="error" className="mt-3">{downloadError}</Alert>}
          </Step>

          <Step n={2} title="Date it and sign" icon={<PenLine />}>
            <p>
              Open the PDF on your computer or phone, type the date and add your signature.
              You can also print it, sign by hand and scan it. Please do not edit anything else.
            </p>
          </Step>

          <Step n={3} title="Upload your three documents" done={added === d.files.length} icon={<UploadCloud />} last>
            <form onSubmit={submit} className="mt-4 space-y-3">
              {d.files.map((x) => (
                <DropZone key={x.field} label={x.label} field={x.field} file={files[x.field]} error={fileErrors[x.field]}
                  accept={d.accepted.map((a) => TYPES[a] ?? "").join(",")} onPick={(f) => pick(x.field, f)} />
              ))}
              <p className="text-xs text-muted-foreground">
                {d.accepted.join(", ")} only, up to {formatBytes(d.limits.maxFileBytes)} each. iPhone HEIC photos are not accepted: switch the camera to
                &ldquo;Most Compatible&rdquo; or share as JPG.
              </p>
              {problems.length > 0 && (
                <Alert variant="error" title="We could not accept your documents">
                  <ul className="list-disc space-y-1 pl-4">{problems.map((p, i) => <li key={i}>{p.message}</li>)}</ul>
                  <p className="mt-2">Fix the file and send all three again.</p>
                </Alert>
              )}
              {formError && <Alert variant="error">{formError}</Alert>}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button type="submit" variant="brand" size="lg" loading={busy}><UploadCloud /> {busy ? "Uploading..." : "Send documents"}</Button>
                <span className="num text-[13px] text-muted-foreground">{added} of {d.files.length} added</span>
              </div>
            </form>
          </Step>
        </ol>
      </Card>
    </div>
  );
}

function Step({ n, title, done, icon, last, children }: { n: number; title: string; done?: boolean; icon: React.ReactNode; last?: boolean; children: React.ReactNode }) {
  return (
    <li className={cn("relative flex gap-4 px-5 py-6 sm:px-8", !last && "border-b border-border")}>
      <div className="hidden flex-col items-center sm:flex">
        <StepIcon done={done} icon={icon} />
      </div>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
          <span className="sm:hidden"><StepIcon done={done} icon={icon} small /></span>Step {n}
        </p>
        <h2 className="mt-0.5 text-lg font-semibold">{title}</h2>
        <div className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{children}</div>
      </div>
    </li>
  );
}

function StepIcon({ done, icon, small }: { done?: boolean; icon: React.ReactNode; small?: boolean }) {
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-xl transition-colors", small ? "size-8 [&_svg]:size-4" : "size-10 [&_svg]:size-[18px]",
      done ? "bg-success text-white" : "bg-brand-50 text-brand-700")}>
      {done ? <Check strokeWidth={3} aria-hidden /> : icon}
    </span>
  );
}

function DropZone({ label, field, file, error, accept, onPick }: {
  label: string; field: string; file?: File; error?: string; accept: string; onPick: (f: File | undefined) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <div>
      <input ref={input} id={`file-${field}`} type="file" accept={accept} className="sr-only" aria-invalid={error ? true : undefined}
        aria-label={label} onChange={(e) => onPick(e.target.files?.[0])} />
      <label htmlFor={`file-${field}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files?.[0]; if (f) onPick(f); }}
        className={cn("flex min-h-16 cursor-pointer items-center gap-3.5 rounded-xl border-[1.5px] px-4 py-3 text-sm transition-all focus-within:ring-[3px] focus-within:ring-brand/25",
          file ? "border-solid border-success/40 bg-success-50/50" : "border-dashed border-border-strong bg-surface hover:border-brand-600 hover:bg-brand-50/40",
          over && "border-brand-600 bg-brand-50", error && "border-danger/60")}>
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", file ? "bg-success/10 text-success" : "bg-surface-2 text-muted-foreground")}>
          {file ? <FileCheck2 className="size-[18px]" aria-hidden /> : <UploadCloud className="size-[18px]" aria-hidden />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-navy">{label} <span className="text-danger" aria-hidden>*</span></span>
          <span className="block truncate text-[13px] text-muted-foreground">{file ? `${file.name} · ${formatBytes(file.size)}` : <><span className="sm:hidden">Tap to choose a file</span><span className="hidden sm:inline">Drop a file here or click to choose</span></>}</span>
        </span>
        {file && (
          <button type="button" className="rounded-md p-1.5 text-muted-foreground hover:bg-navy/5 hover:text-foreground" aria-label={`Remove ${label}`}
            onClick={(e) => { e.preventDefault(); if (input.current) input.current.value = ""; onPick(undefined); }}>
            <X className="size-4" />
          </button>
        )}
      </label>
      {error && <p className="mt-1.5 text-[13px] font-medium text-danger">{error}</p>}
    </div>
  );
}
