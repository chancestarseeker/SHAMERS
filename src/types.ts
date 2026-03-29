export type ReportSeverity = 1 | 2 | 3;
export type ReportStatus = "open" | "acknowledged" | "resolved";

export interface Report {
  id: string;
  pin: string;
  parcelAddress: string;
  ownerName: string;
  propertyClass: string;
  landUse: string;
  totalValue: number;
  description: string;
  categories: string[];
  severity: ReportSeverity;
  imageUrls: string[];
  lat: number;
  lng: number;
  authorUid: string;
  authorDisplayName: string;
  createdAt: string;
  status: ReportStatus;
}

export interface ParcelInfo {
  PIN: string;
  OwnerName: string;
  PropertyClass: string;
  LandUse: string;
  TotalValue: number;
  Address: string;
  lat: number;
  lng: number;
}

export const DEFAULT_CATEGORIES = [
  "Structural Damage",
  "Overgrown / Neglected",
  "Trash / Dumping",
  "Graffiti / Vandalism",
  "Boarded Up",
  "Broken Windows",
  "Roof Damage",
  "Abandoned Vehicle",
  "Pest Infestation",
  "Fire Damage",
];

export const SEVERITY_LABELS: Record<ReportSeverity, { label: string; color: string }> = {
  1: { label: "Minor", color: "#f59e0b" },
  2: { label: "Moderate", color: "#f97316" },
  3: { label: "Severe", color: "#ef4444" },
};
