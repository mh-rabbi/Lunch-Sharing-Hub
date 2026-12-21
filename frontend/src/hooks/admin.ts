"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { downloadFile } from "@/lib/api/download";
import { usePollingInterval } from "@/lib/auth/AuthProvider";
import { qk } from "@/lib/query-keys";
import type { EmployeeInput } from "@/lib/validation";
import type {
  AdminDashboard,
  AuditLog,
  Booking,
  BookingStatus,
  BulkImportResult,
  DailyReport,
  DateRangeQuery,
  Employee,
  ImportBatch,
  Meal,
  MealStatus,
  PageQuery,
  Paginated,
} from "@/types/api";
import { useInvalidateMeals } from "./invalidate";

// ---- overview ----
export function useAdminDashboard() {
  const interval = usePollingInterval();
  return useQuery({
    queryKey: qk.admin.dashboard,
    queryFn: () => api<AdminDashboard>("/admin/dashboard"),
    refetchInterval: interval,
  });
}

// ---- employees ----
export type EmployeesQuery = PageQuery & {
  search?: string;
  isActive?: boolean;
};
export function useEmployees(params: EmployeesQuery, enabled = true) {
  return useQuery({
    queryKey: qk.admin.employees(params),
    queryFn: () =>
      api<Paginated<Employee>>("/admin/employees", { query: { ...params } }),
    placeholderData: keepPreviousData,
    enabled,
  });
}

function useInvalidateEmployees() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ["admin", "employees"] }),
      qc.invalidateQueries({ queryKey: qk.admin.dashboard }),
    ]);
}

export function useCreateEmployee() {
  const invalidate = useInvalidateEmployees();
  return useMutation({
    mutationFn: (body: EmployeeInput) =>
      api<Employee>("/admin/employees", { method: "POST", body }),
    onSuccess: invalidate,
  });
}

export function useUpdateEmployee() {
  const invalidate = useInvalidateEmployees();
  return useMutation({
    mutationFn: ({ id, ...body }: Partial<EmployeeInput> & { id: string }) =>
      api<Employee>(`/admin/employees/${id}`, { method: "PATCH", body }),
    onSuccess: invalidate,
  });
}

export function useSetEmployeeStatus() {
  const invalidate = useInvalidateEmployees();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api<Employee>(`/admin/employees/${id}/status`, {
        method: "PATCH",
        body: { isActive },
      }),
    onSuccess: invalidate,
  });
}

// ---- bulk import ----
export function useImportHistory() {
  return useQuery({
    queryKey: qk.admin.imports,
    queryFn: () => api<ImportBatch[]>("/admin/employees/imports"),
  });
}

export function useBulkImport() {
  const qc = useQueryClient();
  const invalidate = useInvalidateEmployees();
  return useMutation({
    mutationFn: ({ file, dryRun }: { file: File; dryRun: boolean }) => {
      const form = new FormData();
      form.append("file", file);
      return api<BulkImportResult>("/admin/employees/bulk-import", {
        method: "POST",
        body: form,
        query: { dryRun },
      });
    },
    onSuccess: (res) => {
      if (res.dryRun) return;
      void invalidate();
      void qc.invalidateQueries({ queryKey: qk.admin.imports });
    },
  });
}

export const downloadImportTemplate = () =>
  downloadFile(
    "/admin/employees/import-template",
    "employee-import-template.csv",
  );

export const downloadImportErrors = (batchId: string) =>
  downloadFile(
    `/admin/employees/imports/${batchId}/errors.csv`,
    `import-${batchId}-errors.csv`,
  );

// ---- meals ----
export type AdminMealsQuery = DateRangeQuery & {
  status?: MealStatus;
  ownerEnrollId?: string;
};
export function useAdminMeals(params: AdminMealsQuery) {
  return useQuery({
    queryKey: qk.admin.meals(params),
    queryFn: () =>
      api<Paginated<Meal>>("/admin/meals", { query: { ...params } }),
    placeholderData: keepPreviousData,
  });
}

export function useAdminShareMeal() {
  const invalidate = useInvalidateMeals();
  return useMutation({
    mutationFn: (ownerId: string) =>
      api<Meal>("/admin/meals/share", { method: "POST", body: { ownerId } }),
    onSettled: invalidate,
  });
}

// ---- bookings ----
export type AdminBookingsQuery = DateRangeQuery & {
  status?: BookingStatus;
  bookerEnrollId?: string;
  ownerEnrollId?: string;
};
export function useAdminBookings(params: AdminBookingsQuery) {
  return useQuery({
    queryKey: qk.admin.bookings(params),
    queryFn: () =>
      api<Paginated<Booking>>("/admin/bookings", { query: { ...params } }),
    placeholderData: keepPreviousData,
  });
}

export function useAdminCancelBooking() {
  const invalidate = useInvalidateMeals();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      api<Booking>(`/admin/bookings/${id}/cancel`, {
        method: "POST",
        body: { reason },
      }),
    onSettled: invalidate,
  });
}

// ---- reports & audit ----
export function useDailyReport(date: string) {
  return useQuery({
    queryKey: qk.admin.report(date),
    queryFn: () =>
      api<DailyReport>("/admin/reports/daily", { query: { date } }),
  });
}

export const downloadDailyReport = (date: string) =>
  downloadFile("/admin/reports/daily", `lunchshare-daily-${date}.csv`, {
    date,
    format: "csv",
  });

export type AuditQuery = DateRangeQuery & {
  action?: string;
  actorEnrollId?: string;
};
export function useAuditLogs(params: AuditQuery) {
  return useQuery({
    queryKey: qk.admin.audit(params),
    queryFn: () =>
      api<Paginated<AuditLog>>("/admin/audit-logs", { query: { ...params } }),
    placeholderData: keepPreviousData,
  });
}
