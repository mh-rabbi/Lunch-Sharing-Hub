"use client";

// TEMPORARY component gallery (Phase F2). Delete in Phase F8.
import { useState } from "react";
import { toast } from "sonner";
import { DeadlineBadge } from "@/components/brand/DeadlineBadge";
import { MealTicket, MealTicketSkeleton } from "@/components/brand/MealTicket";
import { StatGrid, StatTile } from "@/components/brand/StatTile";
import { Calendar } from "@/components/calendar/Calendar";
import { AppShell } from "@/components/shell/AppShell";
import { EMPLOYEE_NAV } from "@/components/shell/nav";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Button, buttonClass } from "@/components/ui/Button";
import {
  Card,
  EmptyState,
  PageTitle,
  SectionTitle,
} from "@/components/ui/Card";
import { DataTable, Pagination } from "@/components/ui/DataTable";
import {
  Checkbox,
  Field,
  Input,
  PasswordInput,
  Select,
  Textarea,
} from "@/components/ui/Field";
import { Modal, ModalActions } from "@/components/ui/Modal";
import type { CalendarDay } from "@/types/api";

const t = (hhmm: string) => `2026-11-30T${hhmm}:00+06:00`;
const P = (enrollId: string, name: string) => ({ enrollId, name });

const days: CalendarDay[] = Array.from({ length: 30 }, (_, i) => {
  const date = `2026-11-${String(i + 1).padStart(2, "0")}`;
  const any = i % 7 !== 4 && i % 7 !== 5 && i % 5 !== 0;
  const booked = any && i % 4 !== 0;
  return {
    date,
    shared: any ? 5 : 0,
    booked: booked ? 4 : 0,
    available: any ? 1 : 0,
    cancelled: 0,
    hasShared: any,
    hasBooked: booked,
  };
});

const rows = [
  {
    id: "1001",
    name: "Farhana Rahman",
    email: "farhana@neoscoder.com",
    active: true,
    admin: true,
  },
  {
    id: "1007",
    name: "Sadia Islam",
    email: "sadia@neoscoder.com",
    active: true,
  },
  {
    id: "1029",
    name: "Tasnim Akter",
    email: "tasnim@neoscoder.com",
    active: false,
  },
];

export default function DevKit() {
  const [modal, setModal] = useState(false);
  const [month, setMonth] = useState("2026-11");
  const [sel, setSel] = useState<string | null>("2026-11-30");
  const [page, setPage] = useState(1);

  return (
    <AppShell items={EMPLOYEE_NAV}>
      <div className="flex flex-wrap items-end justify-between gap-2.5">
        <div>
          <div className="text-[13px] text-muted">
            Monday, 30 November 2026 ·{" "}
            <span className="font-mono">ID 1018</span>
          </div>
          <PageTitle>Good morning, Rafi.</PageTitle>
        </div>
        <DeadlineBadge open deadline="13:45" />
      </div>

      <StatGrid>
        <StatTile value={2} label="Available meals" />
        <StatTile value={4} label="Booked meals" />
        <StatTile value={0} label="My shared meal" />
        <StatTile value={1} label="My booking" />
      </StatGrid>

      <div className="grid items-start gap-5 md:grid-cols-[1.4fr_1fr]">
        <div className="grid gap-4">
          <Card tone="forest">
            <h3 className="text-[26px]">Skipping lunch today?</h3>
            <p className="mt-2 mb-4 text-on-dark-muted">
              Share your meal so a colleague can enjoy it.
            </p>
            <Button variant="primary">Share my meal</Button>
          </Card>
          <SectionTitle className="mt-2">Available now</SectionTitle>
          <MealTicket
            owner={P("1011", "Mehedi Hasan")}
            status="AVAILABLE"
            listedAt={t("10:05")}
            action={<Button size="sm">Book</Button>}
          />
          <MealTicket
            owner={P("1025", "Nusrat Jahan")}
            status="AVAILABLE"
            listedAt={t("10:18")}
            action={
              <Button size="sm" disabled>
                Book
              </Button>
            }
          />
          <MealTicket
            owner={P("1018", "Rafi Chowdhury")}
            status="AVAILABLE"
            label="Your meal"
            title="Shared at 11:20 AM"
            badge={<Badge tone="available">Waiting for a booker</Badge>}
            meta="Shared meals can't be withdrawn. You'll see the booker here."
            mine
          />
          <MealTicket
            owner={P("1007", "Sadia Islam")}
            status="BOOKED"
            listedAt={t("09:42")}
            booker={P("1032", "Imran Hossain")}
          />
          <MealTicket
            owner={P("1015", "Anika Rahman")}
            status="CANCELLED"
            meta={
              <>
                Booker <span className="font-mono">1036</span> Kabir Mia ·
                “Employee left early”
              </>
            }
          />
          <MealTicketSkeleton />
          <EmptyState>
            All shared meals are booked. Check back before 1:45 PM.
          </EmptyState>
        </div>

        <div className="grid gap-4">
          <Card>
            <div className="flex justify-between">
              <b>My booking</b>
              <StatusBadge status="CONFIRMED" />
            </div>
            <MealTicket
              className="my-3.5"
              owner={P("1011", "Mehedi Hasan")}
              status="BOOKED"
              label="Collect for"
              meta="Booked 30 Nov, 11:20 AM"
              badge={null}
            />
            <Button variant="danger" size="sm">
              Cancel booking
            </Button>
            <p className="mt-2 text-[13px] text-muted">
              You can cancel until 12:00 PM.
            </p>
          </Card>
          <Card>
            <Calendar
              month={month}
              days={month === "2026-11" ? days : undefined}
              selected={sel}
              today="2026-11-30"
              onSelect={setSel}
              onMonthChange={setMonth}
            />
          </Card>
        </div>
      </div>

      <SectionTitle className="mt-10 mb-3">Buttons &amp; badges</SectionTitle>
      <Card className="flex flex-wrap items-center gap-2">
        <Button>Forest</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="danger">Danger</Button>
        <Button pending>Signing in…</Button>
        <Button size="sm">Small</Button>
        <a href="#" className={buttonClass("ghost", "sm")}>
          Link as button
        </a>
        <StatusBadge status="AVAILABLE" />
        <StatusBadge status="BOOKED" />
        <StatusBadge status="CANCELLED" />
        <Badge>Admin</Badge>
        <DeadlineBadge open={false} deadline="13:45" />
      </Card>

      <div className="mt-6 rounded-frame bg-forest bloom-dark p-[18px]">
        <div className="grid gap-3 md:grid-cols-2">
          <MealTicket
            variant="dark"
            owner={P("1007", "Sadia Islam")}
            status="AVAILABLE"
            listedAt={t("09:42")}
          />
          <MealTicket
            variant="dark"
            owner={P("1029", "Tasnim Akter")}
            status="BOOKED"
            booker={P("1040", "Arif Khan")}
          />
          <Button variant="primary" className="self-start justify-self-start">
            Get started
          </Button>
          <Card className="glass-dark text-on-dark">
            <Calendar
              month="2026-11"
              days={days}
              variant="dark"
              showLegend={false}
            />
          </Card>
        </div>
      </div>

      <SectionTitle className="mt-10 mb-3">Form</SectionTitle>
      <Card className="max-w-[440px]">
        <Field label="Enroll ID" error="Enter your Enroll ID.">
          <Input inputMode="numeric" placeholder="e.g. 1018" />
        </Field>
        <Field label="Password">
          <PasswordInput autoComplete="current-password" />
        </Field>
        <Field label="Reason (required)" hint="3–500 characters.">
          <Textarea rows={3} />
        </Field>
        <Field label="Action">
          <Select>
            <option>All actions</option>
          </Select>
        </Field>
        <Checkbox
          label="Keep me signed in on this device (7 days)"
          defaultChecked
        />
        <div className="mt-[18px] flex flex-wrap gap-2">
          <Button onClick={() => setModal(true)}>Open modal</Button>
          <Button variant="ghost" onClick={() => toast("Meal shared.")}>
            Show toast
          </Button>
        </div>
      </Card>

      <SectionTitle className="mt-10 mb-3">Table</SectionTitle>
      <DataTable
        caption="Employees"
        rowKey={(r) => r.id}
        rows={rows}
        columns={[
          {
            key: "id",
            header: "Enroll ID",
            cell: (r) => <b className="font-mono">{r.id}</b>,
          },
          {
            key: "name",
            header: "Name",
            cell: (r) => (
              <>
                {r.name} {r.admin && <Badge>Admin</Badge>}
              </>
            ),
          },
          { key: "email", header: "Email", cell: (r) => r.email },
          {
            key: "status",
            header: "Status",
            cell: (r) => (
              <Badge tone={r.active ? "booked" : "cancelled"}>
                {r.active ? "Active" : "Inactive"}
              </Badge>
            ),
          },
        ]}
      />
      <Pagination page={page} limit={20} total={45} onPageChange={setPage} />
      <DataTable
        className="mt-4"
        rowKey={(r: { id: string }) => r.id}
        rows={undefined}
        loading
        columns={[
          { key: "a", header: "Loading", cell: () => null },
          { key: "b", header: "State", cell: () => null },
        ]}
      />

      <Modal
        open={modal}
        onOpenChange={setModal}
        title="Cancel booking"
        description="The meal for owner 1011 returns to available."
      >
        <Field label="Reason (required)" error="Enter at least 3 characters.">
          <Textarea rows={3} />
        </Field>
        <ModalActions>
          <Button variant="danger">Cancel booking</Button>
          <Button variant="ghost" onClick={() => setModal(false)}>
            Keep booking
          </Button>
        </ModalActions>
      </Modal>
    </AppShell>
  );
}
