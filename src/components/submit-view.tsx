"use client";

import { CheckCircle2, Download, FileCheck2, FileUp, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LinkProblemCard, Loading, MissingToken } from "@/components/link-states";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-success/10 text-success"><CheckCircle2 className="size-7" aria-hidden /></span>
          <h2 className="text-2xl font-semibold">Documents received</h2>
          <p className="max-w-md text-muted-foreground">{sent}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <p className="text-center text-sm text-muted-foreground">
        Hello {d.firstName}. Send your documents by <strong className="text-foreground">{formatDate(d.windowEndsAt)}</strong>.
      </p>

      <Step n={1} title="Download your filled form" done={downloaded}>
        <p className="text-sm text-muted-foreground">We have filled in your details. You only need to add the date, answer the three declarations and sign.</p>
        <Button variant="dark" onClick={download} loading={downloading} className="mt-4"><Download /> Download your filled form</Button>
        {downloadError && <Alert variant="error" className="mt-3">{downloadError}</Alert>}
      </Step>

      <Step n={2} title="Date it, answer the declarations and sign">
        <p className="text-sm text-muted-foreground">
          Open the PDF on your computer or phone, type the date, choose Yes or No for each declaration and add your signature.
          You can also print it, sign by hand and scan it. Please do not edit anything else.
        </p>
      </Step>

      <Step n={3} title="Upload your three documents">
        <form onSubmit={submit} className="mt-4 space-y-4">
          {d.files.map((x) => (
            <FilePicker key={x.field} label={x.label} field={x.field} file={files[x.field]} error={fileErrors[x.field]}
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
          <Button type="submit" size="lg" loading={busy}><FileUp /> {busy ? "Uploading..." : "Send documents"}</Button>
        </form>
      </Step>
    </div>
  );
}

function Step({ n, title, done, children }: { n: number; title: string; done?: boolean; children: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="flex gap-4 p-5 sm:p-6">
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold", done ? "bg-success text-white" : "bg-primary text-primary-foreground")}>
          {done ? <CheckCircle2 className="size-5" aria-hidden /> : n}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold">{title}</h2>
          <div className="mt-1">{children}</div>
        </div>
      </CardContent>
    </Card>
  );
}

function FilePicker({ label, field, file, error, accept, onPick }: {
  label: string; field: string; file?: File; error?: string; accept: string; onPick: (f: File | undefined) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-navy">{label} <span className="text-destructive" aria-hidden>*</span></p>
      <input ref={input} id={`file-${field}`} type="file" accept={accept} className="sr-only" aria-invalid={error ? true : undefined}
        onChange={(e) => onPick(e.target.files?.[0])} />
      <label htmlFor={`file-${field}`}
        className={cn("flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border border-dashed bg-card px-4 py-3 text-sm transition-colors hover:bg-accent focus-within:ring-2 focus-within:ring-ring",
          error && "border-destructive", file && "border-solid border-success/40")}>
        {file ? <FileCheck2 className="size-5 shrink-0 text-success" aria-hidden /> : <FileUp className="size-5 shrink-0 text-muted-foreground" aria-hidden />}
        <span className="min-w-0 flex-1 truncate">{file ? file.name : "Choose a file"}</span>
        {file && <span className="text-xs text-muted-foreground">{formatBytes(file.size)}</span>}
        {file && (
          <button type="button" className="rounded p-1 text-muted-foreground hover:text-foreground" aria-label={`Remove ${label}`}
            onClick={(e) => { e.preventDefault(); if (input.current) input.current.value = ""; onPick(undefined); }}>
            <X className="size-4" />
          </button>
        )}
      </label>
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}
