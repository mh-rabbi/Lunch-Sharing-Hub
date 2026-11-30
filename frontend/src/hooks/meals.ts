"use client";

import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { usePollingInterval } from "@/lib/auth/AuthProvider";
import { qk } from "@/lib/query-keys";
import type {
  Booking,
  BookingStatus,
  DateRangeQuery,
  EmployeeDashboard,
  Meal,
  MealDetail,
  MealStatus,
  Paginated,
  TodayMeals,
} from "@/types/api";
import { useInvalidateMeals } from "./invalidate";

// ---- polled ----
export function useTodayMeals() {
  const interval = usePollingInterval();
  return useQuery({
    queryKey: qk.todayMeals,
    queryFn: () => api<TodayMeals>("/meals/today"),
    refetchInterval: interval,
  });
}

export function useEmployeeDashboard() {
  const interval = usePollingInterval();
  return useQuery({
    queryKey: qk.dashboard,
    queryFn: () => api<EmployeeDashboard>("/dashboard/me"),
    refetchInterval: interval,
  });
}

// ---- lists / detail ----
export type MySharesQuery = DateRangeQuery & { status?: MealStatus };
export function useMyShares(params: MySharesQuery) {
  return useQuery({
    queryKey: qk.myShares(params),
    queryFn: () =>
      api<Paginated<Meal>>("/meals/my-shares", { query: { ...params } }),
    placeholderData: keepPreviousData,
  });
}

export type MyBookingsQuery = DateRangeQuery & { status?: BookingStatus };
export function useMyBookings(params: MyBookingsQuery) {
  return useQuery({
    queryKey: qk.myBookings(params),
    queryFn: () =>
      api<Paginated<Booking>>("/bookings/my", { query: { ...params } }),
    placeholderData: keepPreviousData,
  });
}

export function useMeal(id: string | null) {
  return useQuery({
    queryKey: qk.meal(id ?? ""),
    queryFn: () => api<MealDetail>(`/meals/${id}`),
    enabled: !!id,
  });
}

// ---- mutations (components show toasts; errors via errorMessage()) ----
export function useShareMeal() {
  const invalidate = useInvalidateMeals();
  return useMutation({
    mutationFn: () => api<Meal>("/meals/share", { method: "POST" }),
    onSettled: invalidate,
  });
}

export function useBookMeal() {
  const invalidate = useInvalidateMeals();
  return useMutation({
    mutationFn: (mealShareId: string) =>
      api<Booking>("/bookings", { method: "POST", body: { mealShareId } }),
    // Also refetch on error: MEAL_NOT_AVAILABLE etc. mean the list is stale.
    onSettled: invalidate,
  });
}

export function useCancelBooking() {
  const invalidate = useInvalidateMeals();
  return useMutation({
    mutationFn: (bookingId: string) =>
      api<Booking>(`/bookings/${bookingId}/cancel`, { method: "POST" }),
    onSettled: invalidate,
  });
}
