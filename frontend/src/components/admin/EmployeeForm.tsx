"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Modal, ModalActions } from "@/components/ui/Modal";
import { useCreateEmployee, useUpdateEmployee } from "@/hooks/admin";
import { errorCode, errorMessage, messageFor } from "@/lib/api/errors";
import { employeeSchema, type EmployeeInput } from "@/lib/validation";
import type { Employee } from "@/types/api";

const FIELD_FOR: Record<string, keyof EmployeeInput> = {
  DUPLICATE_ENROLL_ID: "enrollId",
  DUPLICATE_EMAIL: "email",
};

/**
 * Add / Edit employee (name, email, Enroll ID only — no password field anywhere).
 * Render with a `key` so the form resets per employee.
 */
export function EmployeeFormModal({
  open,
  onOpenChange,
  employee,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Present = edit, absent = create. */
  employee?: Employee;
}) {
  const create = useCreateEmployee();
  const update = useUpdateEmployee();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<EmployeeInput>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      name: employee?.name ?? "",
      email: employee?.email ?? "",
      enrollId: employee?.enrollId ?? "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (employee) {
        await update.mutateAsync({ id: employee.id, ...values });
        toast("Employee updated.");
      } else {
        await create.mutateAsync(values);
        toast("Employee created.");
      }
      onOpenChange(false);
    } catch (e) {
      const code = errorCode(e);
      const field = code ? FIELD_FOR[code] : undefined;
      if (field)
        setError(field, { message: messageFor(code!) }, { shouldFocus: true });
      else toast(errorMessage(e));
    }
  });

  return (
    <Modal
      open={open}
      onOpenChange={(o) => !isSubmitting && onOpenChange(o)}
      title={employee ? "Edit employee" : "Add employee"}
    >
      <form onSubmit={onSubmit} noValidate className="mt-2">
        <Field label="Employee name" error={errors.name?.message}>
          <Input autoComplete="off" {...register("name")} />
        </Field>
        <Field label="Email" error={errors.email?.message}>
          <Input type="email" autoComplete="off" {...register("email")} />
        </Field>
        <Field
          label="Enroll ID"
          error={errors.enrollId?.message}
          hint={employee ? "Changing it changes how they sign in." : undefined}
        >
          <Input
            className="font-mono"
            autoComplete="off"
            {...register("enrollId")}
          />
        </Field>
        {!employee && (
          <p className="mt-2.5 text-[13px] text-muted">
            A default password is assigned automatically. They must change it at
            first sign-in.
          </p>
        )}
        <ModalActions>
          <Button type="submit" pending={isSubmitting}>
            {isSubmitting
              ? "Saving…"
              : employee
                ? "Save changes"
                : "Create employee"}
          </Button>
          <Button
            variant="ghost"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
        </ModalActions>
      </form>
    </Modal>
  );
}
