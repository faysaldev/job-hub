import type { ComponentType } from "react";
import Accounts from "@/src/components/admin/Accounts";
import AuditTrail from "@/src/components/admin/AuditTrail";
import Companies from "@/src/components/admin/Companies";
import Invoices from "@/src/components/admin/Invoices";
import Jobs from "@/src/components/admin/Jobs";
import Reports from "@/src/components/admin/Reports";
import Reviews from "@/src/components/admin/Reviews";
import StripeEvents from "@/src/components/admin/StripeEvents";
import Subscriptions from "@/src/components/admin/Subscriptions";
import Support from "@/src/components/admin/Support";
import type { RecordKind } from "@/src/redux/features/operations/operationsApi";

const PAGES: Record<RecordKind, ComponentType> = { users: Accounts, companies: Companies, jobs: Jobs, reports: Reports, reviews: Reviews, support: Support, subscriptions: Subscriptions, invoices: Invoices, "stripe-events": StripeEvents, audit: AuditTrail };
/** The page of one list. Which lists there are is written in lib/adminRecords.ts. */
export default function AdminRecords({ kind }: { kind: RecordKind }) { const Page = PAGES[kind]; return <Page />; }
