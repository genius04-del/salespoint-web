import { apiFetch } from "@/lib/apiClient";

export type BusinessStatus = "PENDING" | "ACTIVE" | "SUSPENDED";
export type Plan = "MONTHLY" | "SIX_MONTHS" | "YEARLY" | "TWO_YEARS";
export type Billing = "NO_PLAN" | "PAID" | "DUE_SOON" | "OVERDUE";

export const PLAN_LABEL: Record<Plan, string> = {
  MONTHLY: "1 month",
  SIX_MONTHS: "6 months",
  YEARLY: "12 months",
  TWO_YEARS: "24 months",
};

export interface AdminBusiness {
  id: string;
  name: string;
  businessType: string;
  kind: "shop" | "restaurant";
  status: BusinessStatus;
  statusReason: string | null;
  statusChangedAt: string | null;
  approvedAt: string | null;
  plan: Plan | null;
  paidUntil: string | null;
  billing: Billing;
  adminNotes: string | null;
  createdAt: string;
  owner: { name: string; email: string; phone: string | null } | null;
  stats: { sales: number; staff: number; lastSaleAt: string | null };
}

export interface AdminSummary {
  PENDING: number;
  ACTIVE: number;
  SUSPENDED: number;
  total: number;
  dueSoon: number;
  overdue: number;
}

export interface PlatformAdmin {
  id: string;
  name: string;
  email: string;
  businessName: string;
  fromSettings: boolean;
}

export const getAdminMe = () => apiFetch<{ isPlatformAdmin: boolean }>("/admin/me");
export const getAdminSummary = () => apiFetch<AdminSummary>("/admin/summary");
export const listAdminBusinesses = (params: { status?: string; q?: string }) => {
  const qs = new URLSearchParams();
  if (params.status) qs.set("status", params.status);
  if (params.q) qs.set("q", params.q);
  return apiFetch<{ businesses: AdminBusiness[] }>(`/admin/businesses?${qs.toString()}`);
};
export const setBusinessStatus = (id: string, status: "ACTIVE" | "SUSPENDED", reason?: string) =>
  apiFetch(`/admin/businesses/${id}/status`, { method: "PATCH", body: { status, reason } });
export const updateBusinessAdmin = (
  id: string,
  body: { plan?: Plan | null; paidUntil?: string | null; adminNotes?: string | null; recordPayment?: Plan }
) => apiFetch(`/admin/businesses/${id}`, { method: "PATCH", body });
export const listPlatformAdmins = () => apiFetch<{ admins: PlatformAdmin[] }>("/admin/admins");
export const addPlatformAdmin = (email: string) => apiFetch("/admin/admins", { method: "POST", body: { email } });
export const removePlatformAdmin = (userId: string) => apiFetch(`/admin/admins/${userId}`, { method: "DELETE" });

/** Own business status — always readable, even while pending or suspended. */
export const getMyBusinessStatus = () =>
  apiFetch<{ status: BusinessStatus; reason: string | null; plan: Plan | null; paidUntil: string | null }>("/business/status");
