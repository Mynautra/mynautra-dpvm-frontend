"use client";

import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { CompanySection, DetailSections, MonthFields } from "@/components/details-fields";
import { LinkProblemCard, Loading, MissingToken } from "@/components/link-states";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api, linkProblem, type LinkProblem } from "@/lib/api";
import { ALL_DETAIL_FIELDS, COMPANY_FIELDS, editPayload, type Values } from "@/lib/form-fields";
import type { EditDetails, Intake } from "@/lib/types";
import { useLinkToken } from "@/lib/use-link-token";

function toValues(d: EditDetails): Values {
  const v: Values = { intakeId: d.intake.id, alternativeIntakeId: d.alternativeIntake?.id ?? "" };
  for (const k of ALL_DETAIL_FIELDS) v[k] = (d[k] as string | null) ?? "";
  return v;
}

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

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!original || !token) return;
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
    setErrors(r.fieldErrors);
    setMessage({ ok: false, text: Object.keys(r.fieldErrors).length ? "Please check the highlighted fields." : r.message });
  }

  if (token === undefined) return <Loading />;
  if (token === null) return <MissingToken />;
  if (problem) return <LinkProblemCard problem={problem.kind} message={problem.message} />;
  if (!original) return <Loading />;

  const common = { values, errors, onChange: change };
  return (
    <Card>
      <CardContent className="p-5 sm:p-8">
        <p className="mb-6 rounded-lg bg-tint px-4 py-3 text-sm text-brand">
          Your email address <strong>{email}</strong> cannot be changed here.
        </p>
        <form onSubmit={save} className="space-y-8">
          <MonthFields intakes={intakes} {...common} />
          <DetailSections {...common} />
          <CompanySection enabled={company} onToggle={toggleCompany} {...common} />
          <div className="space-y-4 border-t pt-6">
            {message && <Alert variant={message.ok ? "success" : "error"}>{message.text}</Alert>}
            <Button type="submit" size="lg" loading={busy}>
              <Check /> Save changes
            </Button>
            <p className="text-xs text-muted-foreground">When you are done, go back to your email and use the payment link.</p>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
