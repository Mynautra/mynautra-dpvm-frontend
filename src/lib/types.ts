export type Intake = { id: string; label: string; startsOn: string };
export type Gateway = { gateway: "STRIPE" | "PAYSTACK"; amountMinor: number; currency: string };

export type PayDetails = { firstName: string; intake: Omit<Intake, "id">; gateways: Gateway[] };

export type DocStateEntry = { field: "passport" | "coc" | "signature"; state: "ACCEPTED" | "CHECKING" | "REJECTED" | "MISSING" };

/** GET /dpvm/review: what the review page shows after payment. */
export type ReviewDetails = {
  status: "PAID" | "CHANGES_REQUESTED";
  firstName: string;
  intake: Omit<Intake, "id">;
  windowEndsAt: string;
  details: EditDetails;
  documents: DocStateEntry[];
  signatureMethod: "DRAWN" | "UPLOADED" | null;
  /** Set once the form can be previewed (there is a usable signature). Sent back on approval. */
  formVersion: string | null;
  canApprove: boolean;
  changesRequested: { at: string; reason: string } | null;
  limits: { maxFileBytes: number; maxSignatureBytes: number; maxTotalBytes: number };
};

export type EditDetails = Record<string, string | null> & {
  email: string;
  intake: Intake;
  alternativeIntake: Intake | null;
  /** The documents given at booking, each with its state. */
  documents?: DocStateEntry[];
};

export type FileProblem = { code: string; message: string };
