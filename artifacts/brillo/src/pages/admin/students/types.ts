export interface InvCustomLine {
  id: number;
  description: string;
  amountCents: number;
  lineType: "fee" | "other";
}

export type ProfileTab = "info" | "billing" | "docs" | "activity";
