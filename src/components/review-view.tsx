"use client";

import {
  AlertTriangle, CalendarClock, CheckCircle2, Download, ExternalLink, FileText, Loader2, MessageSquareWarning, Pencil, RefreshCw, Send, ShieldCheck,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  checkDocFile, DOC_LABEL, DocStateBadge, DropZone, SignatureInput, type DocField, type DocState, type SignatureValue,
} from "@/components/documents";
import { LinkProblemCard, Loading, MissingToken, StatusPanel } from "@/components/link-states";
import { StepBody } from "@/components/step-body";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";
import { api, fetchReviewForm, linkProblem, type LinkProblem } from "@/lib/api";
import { SUPPORT_EMAIL } from "@/lib/config";
import { ALL_DETAIL_FIELDS, COMPANY_FIELDS, editPayload, type Values } from "@/lib/form-fields";
import { formatDate } from "@/lib/format";
import { checkChanged, DETAIL_GROUPS } from "@/lib/steps";
import type { EditDetails, ReviewDetails } from "@/lib/types";
import { useLinkToken } from "@/lib/use-link-token";
import { cn } from "@/lib/utils";

/** How often to look again while a document is being checked. */
const POLL_MS = 8000;

/**
 * After payment: the student checks the registration form we generated (filled and signed) and
 * approves it, which sends it to the school. Documents can be replaced and details corrected until
 * then. If something is wrong that they cannot fix, they tell us and someone contacts them.
 */
export function ReviewView() {
  const token = useLinkToken("submit");
  const [d, setD] = useState<ReviewDetails | null>(null);
  const [problem, setProblem] = useState<{ kind: LinkProblem; message: string } | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [approving, setApproving] = useState(false);
  const [approved, setApproved] = useState<string | null>(null);
  const [replace, setReplace] = useState<DocField | null>(null);
  const [editing, setEditing] = useState(false);
  const [reporting, setReporting] = useState(false);

  const load = useCallback(async () => {
    if (!token) return null;
    const r = await api<ReviewDetails>("GET", "/dpvm/review", { token });
    const p = linkProblem(r);
    if (p || !r.data) {
      setProblem({ kind: p ?? "unavailable", message: r.message });
      return null;
    }
    setD(r.data);
    return r.data;
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  // While the virus check runs, look again every few seconds
  const checking = d?.documents.some((x) => x.state === "CHECKING") ?? false;
  useEffect(() => {
    if (!checking) return;
    const t = setInterval(load, POLL_MS);
    return () => clearInterval(t);
  }, [checking, load]);

  async function approve() {
    if (!d?.formVersion || !token) return;
    setApproving(true);
    setNotice(null);
    const r = await api<{ status: string }>("POST", "/dpvm/review/approve", { token, body: { formVersion: d.formVersion } });
    setApproving(false);
    if (r.ok) return setApproved(r.message);
    if (r.status === 409 && /already been approved/i.test(r.message)) return setProblem({ kind: "done", message: r.message });
    if (r.status === 404 || r.status === 410) return setProblem({ kind: linkProblem(r) ?? "invalid", message: r.message });
    // The form changed, or a document is not ready: show the latest and say why
    await load();
    setNotice({ ok: false, text: r.status === 429 ? "You have tried too many times. Please wait a few minutes." : r.message });
  }

  if (token === undefined) return <Loading />;
  if (token === null) return <MissingToken />;
  if (problem) return <div className="mx-auto max-w-2xl"><LinkProblemCard problem={problem.kind} message={problem.message} /></div>;
  if (!d) return <Loading />;

  if (approved) {
    return (
      <div className="mx-auto max-w-2xl">
        <StatusPanel icon={<CheckCircle2 aria-hidden />} tone="bg-success-50 text-success" title="Registration approved">
          <p>{approved}</p>
          <p className="mt-3 text-sm">You can close this page.</p>
        </StatusPanel>
      </div>
    );
  }

  const states = Object.fromEntries(d.documents.map((x) => [x.field, x.state])) as Record<DocField, DocState>;
  const reported = d.status === "CHANGES_REQUESTED";
  const notReady = d.documents.filter((x) => x.state !== "ACCEPTED");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-5 py-3.5 shadow-[var(--shadow-sm)]">
        <p className="text-sm text-ink-soft">Hello {d.firstName} · <span className="text-muted-foreground">{d.intake.label}, starts {formatDate(d.intake.startsOn)}</span></p>
        {!reported && (
          <p className="inline-flex items-center gap-1.5 rounded-full bg-warning-50 px-3 py-1 text-[13px] font-semibold text-warning">
            <CalendarClock className="size-3.5" aria-hidden /> Approve by {formatDate(d.windowEndsAt)}
          </p>
        )}
      </div>

      {reported && d.changesRequested && (
        <Alert variant="info" title="You told us something is wrong">
          <p className="whitespace-pre-line">&ldquo;{d.changesRequested.reason}&rdquo;</p>
          <p className="mt-2">
            Our team has your message and will contact you by email or WhatsApp. Once it is sorted out we send you a new link to
            approve your form. Questions? Write to <a className="font-semibold underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
          </p>
        </Alert>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <FormPreview token={token} version={d.formVersion} />

        <div className="space-y-5 lg:sticky lg:top-24">
          {!reported && (
            <Card className="overflow-hidden">
              <div className="space-y-4 px-5 py-5">
                <div>
                  <h2 className="text-lg font-semibold">Is everything correct?</h2>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    Check the form on this page: your details, your signature and the date. When you approve it we send it, with your
                    passport and CoC, to the school.
                  </p>
                </div>
                {notReady.length > 0 && (
                  <p className="flex items-start gap-2 rounded-lg bg-surface-2 px-3 py-2.5 text-[13px] text-ink-soft">
                    {checking ? <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin text-blue" aria-hidden /> : <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />}
                    {checking && notReady.every((x) => x.state === "CHECKING")
                      ? "We are still checking your documents. This usually takes a minute or two."
                      : "A document needs your attention below before you can approve."}
                  </p>
                )}
                {notice && <Alert variant={notice.ok ? "success" : "error"}>{notice.text}</Alert>}
                <Button variant="brand" size="lg" className="w-full" disabled={!d.canApprove || !d.formVersion} loading={approving} onClick={approve}>
                  <Send /> {approving ? "Approving..." : "Approve and send"}
                </Button>
                <div className="flex flex-col gap-1 border-t border-border pt-3 text-[13px]">
                  <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-2 rounded-md px-1 py-1.5 text-left font-semibold text-blue hover:underline">
                    <Pencil className="size-3.5" aria-hidden /> Correct a detail on the form
                  </button>
                  <button type="button" onClick={() => setReporting(true)} className="inline-flex items-center gap-2 rounded-md px-1 py-1.5 text-left font-medium text-muted-foreground hover:text-foreground hover:underline">
                    <MessageSquareWarning className="size-3.5" aria-hidden /> Something else is wrong?
                  </button>
                </div>
              </div>
            </Card>
          )}

          <Card className="overflow-hidden">
            <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
              <h2 className="flex items-center gap-2 text-[15px] font-semibold"><ShieldCheck className="size-4 text-brand-700" aria-hidden /> Your documents</h2>
              {checking && <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><RefreshCw className="size-3 animate-spin" aria-hidden /> Updating</span>}
            </header>
            <ul className="divide-y divide-border">
              {(["passport", "coc", "signature"] as const).map((f) => (
                <li key={f} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{DOC_LABEL[f]}</p>
                    <div className="mt-1"><DocStateBadge state={states[f]} /></div>
                  </div>
                  {!reported && (
                    <Button size="sm" variant={states[f] === "REJECTED" || states[f] === "MISSING" ? "primary" : "outline"} onClick={() => setReplace(f)}>
                      {states[f] === "MISSING" ? "Add" : "Replace"}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
            {states.passport === "REJECTED" || states.coc === "REJECTED" || states.signature === "REJECTED" ? (
              <p className="border-t border-border bg-danger-50/40 px-5 py-3 text-[13px] text-danger">
                A file did not pass our safety check and was deleted. Please upload it again.
              </p>
            ) : null}
          </Card>
        </div>
      </div>

      <ReplaceDialog field={replace} token={token} onClose={() => setReplace(null)}
        onDone={async (message) => { setReplace(null); await load(); setNotice({ ok: true, text: message }); }} />
      <DetailsSheet open={editing} token={token} details={d.details} onClose={() => setEditing(false)}
        onSaved={async (message) => { setEditing(false); await load(); setNotice({ ok: true, text: `${message} The form has been updated: please check it again.` }); }} />
      <ReportDialog open={reporting} token={token} onClose={() => setReporting(false)}
        onDone={async () => { setReporting(false); await load(); }} onDead={(p) => setProblem(p)} />
    </div>
  );
}

/** The generated form, shown in the page. Phones that cannot show a PDF inline get a button to open it. */
function FormPreview({ token, version }: { token: string; version: string | null }) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const current = useRef<string | null>(null);

  useEffect(() => {
    if (!version) return;
    let gone = false;
    setLoading(true);
    setError(null);
    fetchReviewForm(token).then((r) => {
      if (gone) {
        if (r.data) URL.revokeObjectURL(r.data);
        return;
      }
      setLoading(false);
      if (!r.ok || !r.data) return setError(r.message);
      if (current.current) URL.revokeObjectURL(current.current);
      current.current = r.data;
      setUrl(r.data);
    });
    return () => {
      gone = true;
    };
  }, [token, version]);

  useEffect(() => () => {
    if (current.current) URL.revokeObjectURL(current.current);
  }, []);

  return (
    <Card className="overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold"><FileText className="size-4 text-brand-700" aria-hidden /> Your registration form</h2>
        {url && (
          <div className="flex gap-2">
            <a href={url} target="_blank" rel="noopener" className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 text-[13px] font-semibold hover:bg-surface-2">
              <ExternalLink className="size-3.5" aria-hidden /> Open
            </a>
            <a href={url} download="DPVM_Registration_Form.pdf" className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 text-[13px] font-semibold hover:bg-surface-2">
              <Download className="size-3.5" aria-hidden /> Download
            </a>
          </div>
        )}
      </header>
      {!version ? (
        <div className="grid min-h-[320px] place-items-center px-6 py-12 text-center text-sm text-muted-foreground">
          <p className="max-w-xs">Your form appears here once your signature has been checked. Add or replace your signature if it is missing.</p>
        </div>
      ) : error ? (
        <div className="p-5"><Alert variant="error">{error}</Alert></div>
      ) : !url || loading ? (
        <div className="grid min-h-[480px] place-items-center text-sm text-muted-foreground" role="status">
          <span className="inline-flex items-center gap-2"><Loader2 className="size-5 animate-spin text-brand-600" aria-hidden /> Preparing your form...</span>
        </div>
      ) : (
        <>
          <iframe src={`${url}#view=FitH`} title="Your registration form" className="hidden h-[78vh] min-h-[560px] w-full bg-surface-2 sm:block" />
          <div className="grid gap-3 px-5 py-8 text-center sm:hidden">
            <p className="text-sm text-muted-foreground">Open the form to check every page.</p>
            <a href={url} target="_blank" rel="noopener" className="mx-auto inline-flex h-11 items-center gap-2 rounded-[10px] bg-navy px-5 text-sm font-semibold text-white">
              <ExternalLink className="size-4" aria-hidden /> Open your form
            </a>
          </div>
        </>
      )}
    </Card>
  );
}

/** Replace one document (or add the signature again). Review page after payment, edit page before. */
export function ReplaceDialog({ field, token, path = "/dpvm/review/documents", onClose, onDone }: {
  field: DocField | null;
  token: string;
  path?: string;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [file, setFile] = useState<File | undefined>();
  const [signature, setSignature] = useState<SignatureValue | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setFile(undefined);
    setSignature(undefined);
    setError(null);
  }, [field]);

  async function send() {
    if (!field) return;
    const form = new FormData();
    if (field === "signature") {
      if (!signature) return setError("Add your signature: draw it or upload a photo.");
      form.append("signatureMethod", signature.method);
      form.append("signature", signature.file);
    } else {
      if (!file) return setError("Choose a file.");
      const problem = checkDocFile(file);
      if (problem) return setError(problem);
      form.append(field, file);
    }
    setBusy(true);
    setError(null);
    const r = await api("POST", path, { token, form });
    setBusy(false);
    if (r.ok) return onDone(r.message);
    setError(r.fieldErrors[field] ?? r.message);
  }

  return (
    <Dialog open={field !== null} onClose={onClose} title={field ? (field === "signature" ? "Add your signature again" : `Replace: ${DOC_LABEL[field]}`) : ""}
      description={field === "signature" ? "Your form is signed with the new signature. Check the form again afterwards." : "We check the new file before you can approve."}
      footer={<>
        <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
        <Button variant="brand" onClick={send} loading={busy}>Upload</Button>
      </>}>
      {field === "signature" ? (
        <SignatureInput value={signature} onChange={(v) => { setSignature(v); setError(null); }} error={error ?? undefined} />
      ) : field ? (
        <DropZone field={`replace-${field}`} label={DOC_LABEL[field]} hint="PDF, JPG or PNG, up to 5 MB" file={file} error={error ?? undefined}
          onPick={(f) => { setFile(f); setError(f ? checkDocFile(f) : null); }} />
      ) : null}
    </Dialog>
  );
}

function toValues(d: EditDetails): Values {
  const v: Values = { intakeId: d.intake.id, alternativeIntakeId: d.alternativeIntake?.id ?? "" };
  for (const k of ALL_DETAIL_FIELDS) v[k] = (d[k] as string | null) ?? "";
  return v;
}

/** Correct a detail after payment. The month cannot change here; the form is regenerated. */
function DetailsSheet({ open, token, details, onClose, onSaved }: {
  open: boolean;
  token: string;
  details: EditDetails;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [original, setOriginal] = useState<Values>({});
  const [values, setValues] = useState<Values>({});
  const [company, setCompany] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const v = toValues(details);
    setOriginal(v);
    setValues(v);
    setCompany(Boolean(v.companyName));
    setErrors({});
    setError(null);
  }, [open, details]);

  const change = (name: string, value: string) => {
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: "" }));
  };
  const toggleCompany = (on: boolean) => {
    setCompany(on);
    if (!on) setValues((v) => ({ ...v, ...Object.fromEntries(COMPANY_FIELDS.map((f) => [f.name, ""])) }));
  };
  const changed = Object.keys(editPayload(values, original)).length;

  async function save() {
    const found = checkChanged(values, original, { company });
    if (Object.keys(found).length) {
      setErrors(found);
      setError("Please check the highlighted fields.");
      document.querySelector<HTMLElement>(`[name="${Object.keys(found)[0]}"]`)?.focus();
      return;
    }
    const body = editPayload(values, original);
    if (!Object.keys(body).length) return onClose();
    setBusy(true);
    setError(null);
    const r = await api("PATCH", "/dpvm/review/details", { token, body });
    setBusy(false);
    if (r.ok) return onSaved(r.message || "Your details have been updated.");
    setErrors(r.fieldErrors);
    setError(Object.keys(r.fieldErrors).length ? "Please check the highlighted fields." : r.message);
  }

  return (
    <Dialog open={open} onClose={onClose} side icon={<Pencil />} title="Correct your details"
      description="Change what is wrong. Your form is filled in again with the new details."
      footer={<>
        {changed > 0 && <span className="mr-auto self-center text-[13px] font-medium text-warning">{changed} unsaved {changed === 1 ? "change" : "changes"}</span>}
        <Button variant="outline" onClick={onClose} disabled={busy}>Close</Button>
        <Button variant="brand" onClick={save} loading={busy} disabled={!changed}>Save changes</Button>
      </>}>
      <div className="space-y-9">
        {DETAIL_GROUPS.filter((g) => g.id !== "month").map((g) => (
          <section key={g.id}>
            <h3 className="mb-4 flex items-center gap-2 text-[15px] font-semibold">
              <g.Icon className="size-4 text-brand-700" aria-hidden /> {g.short}
            </h3>
            <StepBody id={g.id} intakes={[]} withEmail={false} company={company} onToggleCompany={toggleCompany}
              values={values} errors={errors} onChange={change} />
          </section>
        ))}
        {error && <Alert variant="error">{error}</Alert>}
      </div>
    </Dialog>
  );
}

/** "Something else is wrong": the student's words go to the team, who contact them. */
function ReportDialog({ open, token, onClose, onDone, onDead }: {
  open: boolean;
  token: string;
  onClose: () => void;
  onDone: () => void;
  onDead: (p: { kind: LinkProblem; message: string }) => void;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setReason("");
      setError(null);
    }
  }, [open]);

  async function send() {
    const text = reason.trim();
    if (text.length < 10) {
      setError("Tell us a little more about what is wrong (at least 10 characters).");
      document.getElementById("reason")?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    const r = await api("POST", "/dpvm/review/report", { token, body: { reason: text } });
    setBusy(false);
    if (r.ok) return onDone();
    if (r.status === 404 || r.status === 410 || (r.status === 409 && /already been approved/i.test(r.message)))
      return onDead({ kind: linkProblem(r) ?? "invalid", message: r.message });
    setError(r.fieldErrors.reason ?? r.message);
    document.getElementById("reason")?.focus();
  }

  return (
    <Dialog open={open} onClose={onClose} icon={<MessageSquareWarning />} title="Tell us what is wrong"
      description="Use this if you cannot fix it yourself. Nothing is sent to the school, and someone from our team contacts you."
      footer={<>
        <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
        <Button variant="primary" onClick={send} loading={busy}>Send to the team</Button>
      </>}>
      <Field id="reason" label="What is wrong?" error={error ?? undefined} hint="For example: my CoC grade is missing from the form.">
        <Textarea id="reason" value={reason} maxLength={2000} rows={5} onChange={(e) => { setReason(e.target.value); setError(null); }}
          aria-invalid={error ? true : undefined} className={cn(error && "border-danger/60")} />
      </Field>
      <p className="mt-2 text-right text-xs text-muted-foreground">{reason.length} / 2000</p>
    </Dialog>
  );
}
