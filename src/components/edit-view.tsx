"use client";

import { ArrowLeft, ArrowRight, Check, FileUp, Mail } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { DOC_LABEL, DocStateBadge, type DocField } from "@/components/documents";
import { LinkProblemCard, Loading, MissingToken } from "@/components/link-states";
import { ReplaceDialog } from "@/components/review-view";
import { StepBody } from "@/components/step-body";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api, linkProblem, type LinkProblem } from "@/lib/api";
import { ALL_DETAIL_FIELDS, COMPANY_FIELDS, editPayload, type Values } from "@/lib/form-fields";
import { checkChanged, DETAIL_GROUPS, stepOf, type StepId } from "@/lib/steps";
import type { DocStateEntry, EditDetails, Intake } from "@/lib/types";
import { useLinkToken } from "@/lib/use-link-token";
import { cn } from "@/lib/utils";

const GROUPS = DETAIL_GROUPS;

function toValues(d: EditDetails): Values {
  const v: Values = { intakeId: d.intake.id, alternativeIntakeId: d.alternativeIntake?.id ?? "" };
  for (const k of ALL_DETAIL_FIELDS) v[k] = (d[k] as string | null) ?? "";
  return v;
}

/** Edit before paying: the booking's groups as sections the student can move between freely, one save. */
export function EditView() {
  const token = useLinkToken("edit");
  const [email, setEmail] = useState("");
  const [intakes, setIntakes] = useState<Intake[]>([]);
  const [original, setOriginal] = useState<Values | null>(null);
  const [values, setValues] = useState<Values>({});
  const [company, setCompany] = useState(false);
  const [problem, setProblem] = useState<{ kind: LinkProblem; message: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [index, setIndex] = useState(0);
  const [documents, setDocuments] = useState<DocStateEntry[] | null>(null);
  const [replace, setReplace] = useState<DocField | null>(null);
  const [docNotice, setDocNotice] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!token) return;
    (async () => {
      const [r, open] = await Promise.all([api<EditDetails>("GET", "/dpvm/edit", { token }), api<Intake[]>("GET", "/dpvm/intakes")]);
      const p = linkProblem(r);
      if (p || !r.data) return setProblem({ kind: p ?? "unavailable", message: r.message });
      // Offer their current months even if booking for them has since closed
      const list = [...(open.data ?? [])];
      for (const i of [r.data.intake, r.data.alternativeIntake]) if (i && !list.some((x) => x.id === i.id)) list.unshift(i);
      setIntakes(list);
      setEmail(r.data.email);
      setDocuments(r.data.documents ?? null);
      const v = toValues(r.data);
      setOriginal(v);
      setValues(v);
      setCompany(Boolean(v.companyName));
    })();
  }, [token]);

  const change = (name: string, value: string) => {
    setValues((v) => ({ ...v, [name]: value }));
    setMessage(null);
    if (errors[name]) setErrors((e) => ({ ...e, [name]: "" }));
  };

  const toggleCompany = (on: boolean) => {
    setCompany(on);
    if (!on) setValues((v) => ({ ...v, ...Object.fromEntries(COMPANY_FIELDS.map((f) => [f.name, ""])) }));
  };

  function go(i: number, focusField?: string) {
    setIndex(i);
    requestAnimationFrame(() => {
      top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      if (focusField) document.querySelector<HTMLElement>(`[name="${focusField}"]`)?.focus({ preventScroll: true });
    });
  }

  const changed = original ? Object.keys(editPayload(values, original)) : [];
  const changedIn = (id: StepId) => changed.some((f) => stepOf(f) === id);

  async function save() {
    if (!original || !token) return;
    const found = checkChanged(values, original, { company });
    if (Object.keys(found).length) {
      const first = Object.keys(found)[0];
      setErrors(found);
      setMessage({ ok: false, text: "Please check the highlighted fields." });
      return go(Math.max(0, GROUPS.findIndex((g) => g.id === stepOf(first))), first);
    }
    const body = editPayload(values, original);
    if (!Object.keys(body).length) return setMessage({ ok: true, text: "Nothing has changed." });
    setBusy(true);
    setErrors({});
    const r = await api<EditDetails>("PATCH", "/dpvm/edit", { token, body });
    setBusy(false);
    if (r.ok && r.data) {
      const v = toValues(r.data);
      setOriginal(v);
      setValues(v);
      return setMessage({ ok: true, text: r.message || "Your details have been updated." });
    }
    if (r.status === 409 && /paid/i.test(r.message)) return setProblem({ kind: "done", message: r.message });
    const fields = Object.keys(r.fieldErrors);
    setErrors(r.fieldErrors);
    setMessage({ ok: false, text: fields.length ? "Please check the highlighted fields." : r.message });
    if (fields.length) go(Math.max(0, GROUPS.findIndex((g) => g.id === stepOf(fields[0]))), fields[0]);
  }

  if (token === undefined) return <Wrap><Loading /></Wrap>;
  if (token === null) return <Wrap><MissingToken /></Wrap>;
  if (problem) return <Wrap><LinkProblemCard problem={problem.kind} message={problem.message} /></Wrap>;
  if (!original) return <Wrap><Loading /></Wrap>;

  /** Reload the document states after a replacement. */
  async function reloadDocuments(message: string) {
    setReplace(null);
    setDocNotice(message);
    const r = await api<EditDetails>("GET", "/dpvm/edit", { token });
    if (r.ok && r.data) setDocuments(r.data.documents ?? null);
  }

  const onDocs = Boolean(documents) && index === GROUPS.length;
  const group = GROUPS[Math.min(index, GROUPS.length - 1)];
  const common = { values, errors, onChange: change };

  return (
    <div ref={top} className="grid scroll-mt-24 gap-6 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-10">
      <nav aria-label="Sections" className="lg:sticky lg:top-24 lg:self-start">
        <div className="mb-3 flex items-center gap-2.5 rounded-xl border border-border bg-surface px-3 py-2.5 text-[13px] shadow-[var(--shadow-sm)]">
          <Mail className="size-4 shrink-0 text-brand-700" aria-hidden />
          <span className="min-w-0 truncate"><span className="text-muted-foreground">Booked as </span><strong className="text-navy">{email}</strong></span>
        </div>
        <ol className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
          {GROUPS.map((s, i) => (
            <li key={s.id} className="shrink-0">
              <button type="button" onClick={() => go(i)} aria-current={i === index ? "page" : undefined}
                className={cn("flex w-full items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-left text-sm transition-colors",
                  i === index ? "bg-surface font-semibold text-navy shadow-soft ring-1 ring-border" : "text-ink-soft hover:bg-surface/70")}>
                <s.Icon className={cn("size-4 shrink-0", i === index ? "text-brand-700" : "text-muted-foreground")} aria-hidden />
                <span className="flex-1">{s.short}</span>
                {changedIn(s.id) && <span className="size-2 rounded-full bg-warning" title="Unsaved change" aria-label="Unsaved change" />}
              </button>
            </li>
          ))}
          {documents && (
            <li className="shrink-0">
              <button type="button" onClick={() => go(GROUPS.length)} aria-current={onDocs ? "page" : undefined}
                className={cn("flex w-full items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-left text-sm transition-colors",
                  onDocs ? "bg-surface font-semibold text-navy shadow-soft ring-1 ring-border" : "text-ink-soft hover:bg-surface/70")}>
                <FileUp className={cn("size-4 shrink-0", onDocs ? "text-brand-700" : "text-muted-foreground")} aria-hidden />
                <span className="flex-1">Documents</span>
              </button>
            </li>
          )}
        </ol>
      </nav>

      <div className="min-w-0">
        {onDocs && documents ? (
          <Card className="overflow-hidden">
            <header className="flex items-start gap-4 border-b border-border px-5 py-5 sm:px-8 sm:py-6">
              <span className="hidden size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 sm:grid"><FileUp className="size-5" aria-hidden /></span>
              <div>
                <h2 className="text-xl font-semibold sm:text-[1.4rem]">Your documents</h2>
                <p className="mt-1 text-sm text-muted-foreground">Replace a file if you sent the wrong one. Each file is checked again.</p>
              </div>
            </header>
            <ul className="divide-y divide-border">
              {documents.map((x) => (
                <li key={x.field} className="flex items-center justify-between gap-3 px-5 py-4 sm:px-8">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{DOC_LABEL[x.field]}</p>
                    <div className="mt-1"><DocStateBadge state={x.state} /></div>
                  </div>
                  <Button size="sm" variant={x.state === "REJECTED" || x.state === "MISSING" ? "primary" : "outline"} onClick={() => setReplace(x.field)}>
                    {x.state === "MISSING" ? "Add" : "Replace"}
                  </Button>
                </li>
              ))}
            </ul>
            {docNotice && <div className="px-5 pb-5 sm:px-8"><Alert variant="success">{docNotice}</Alert></div>}
          </Card>
        ) : (
        <Card className="overflow-hidden">
          <div key={group.id} className="animate-fade">
            <header className="flex items-start gap-4 border-b border-border px-5 py-5 sm:px-8 sm:py-6">
              <span className="hidden size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 sm:grid"><group.Icon className="size-5" aria-hidden /></span>
              <div>
                <h2 className="text-xl font-semibold sm:text-[1.4rem]">{group.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{group.lead}</p>
              </div>
            </header>
            <form noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
              <div className="px-5 py-6 sm:px-8 sm:py-7">
                <StepBody id={group.id } intakes={intakes} withEmail={false} company={company} onToggleCompany={toggleCompany} {...common} />
                {message && <Alert variant={message.ok ? "success" : "error"} className="mt-6">{message.text}</Alert>}
              </div>
              <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-2 px-5 py-4 sm:px-8">
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" disabled={index === 0} onClick={() => go(index - 1)}><ArrowLeft /> Previous</Button>
                  <Button variant="ghost" size="sm" disabled={index >= GROUPS.length - (documents ? 0 : 1)} onClick={() => go(index + 1)}>Next <ArrowRight /></Button>
                </div>
                <div className="flex items-center gap-3">
                  {changed.length > 0 && <span className="text-[13px] font-medium text-warning">{changed.length} unsaved {changed.length === 1 ? "change" : "changes"}</span>}
                  <Button type="submit" variant="brand" loading={busy} disabled={!changed.length && !busy}><Check /> Save changes</Button>
                </div>
              </footer>
            </form>
          </div>
        </Card>
        )}
        {token && (
          <ReplaceDialog field={replace} token={token} path="/dpvm/edit/documents" onClose={() => setReplace(null)} onDone={reloadDocuments} />
        )}
        <p className="mt-4 text-center text-xs text-muted-foreground">When you are done, go back to your email and use the payment link.</p>
      </div>
    </div>
  );
}

function Wrap({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-2xl">{children}</div>;
}
