export type Intake = { id: string; label: string; startsOn: string };
export type Gateway = { gateway: "STRIPE" | "PAYSTACK"; amountMinor: number; currency: string };

export type PayDetails = { firstName: string; intake: Omit<Intake, "id">; gateways: Gateway[] };

export type SubmitDetails = {
  firstName: string;
  intake: Omit<Intake, "id">;
  windowEndsAt: string;
  files: { field: "form" | "coc" | "passport"; label: string; required: boolean }[];
  accepted: string[];
  limits: { maxFileBytes: number; maxTotalBytes: number };
};

export type EditDetails = Record<string, string | null> & {
  email: string;
  intake: Intake;
  alternativeIntake: Intake | null;
};

export type FileProblem = { code: string; message: string };
