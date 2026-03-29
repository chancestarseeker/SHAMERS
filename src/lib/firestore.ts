import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";
import type { Report, ReportSeverity, ReportStatus } from "../types";
import { DEFAULT_CATEGORIES } from "../types";

const REPORTS_COL = "reports";

export interface CreateReportData {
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
}

export async function createReport(data: CreateReportData): Promise<string> {
  if (!db) throw new Error("Firebase not configured.");
  const docRef = await addDoc(collection(db, REPORTS_COL), {
    ...data,
    status: "open" as ReportStatus,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function listReports(max = 50): Promise<Report[]> {
  if (!db) return [];
  const q = query(
    collection(db, REPORTS_COL),
    orderBy("createdAt", "desc"),
    limit(max),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      ...data,
      // Migrate legacy single-category reports
      categories: data.categories || (data.category ? [data.category] : []),
      createdAt: data.createdAt?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
    } as Report;
  });
}

export async function getReportsByParcel(pin: string): Promise<Report[]> {
  if (!db) return [];
  const q = query(
    collection(db, REPORTS_COL),
    where("pin", "==", pin),
    orderBy("createdAt", "desc"),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      ...data,
      categories: data.categories || (data.category ? [data.category] : []),
      createdAt: data.createdAt?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
    } as Report;
  });
}

/** Collect all unique categories used across reports, merged with defaults. */
export async function getCommunityCategories(): Promise<string[]> {
  if (!db) return [...DEFAULT_CATEGORIES];
  const q = query(collection(db, REPORTS_COL), orderBy("createdAt", "desc"), limit(200));
  const snap = await getDocs(q);
  const counts = new Map<string, number>();

  // Seed defaults
  for (const cat of DEFAULT_CATEGORIES) {
    counts.set(cat, 0);
  }

  for (const d of snap.docs) {
    const cats: string[] = d.data().categories || (d.data().category ? [d.data().category] : []);
    for (const c of cats) {
      counts.set(c, (counts.get(c) || 0) + 1);
    }
  }

  // Sort: most used first, then alphabetical for ties
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name]) => name);
}
