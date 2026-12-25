import { CircleCheck } from "lucide-react";
import ApplicationResult from "@/src/components/jobs/ApplicationResult";

export default function AppliedCancelPage() {
  return <ApplicationResult icon={CircleCheck} title="Your application was sent" next={{ title: "About the payment", items: [
    ["Was my card charged?", "Normally not when you leave the payment page. If you do see a charge, contact us."],
    ["Does the employer see my application?", "Yes, like any other application."],
    ["Can I highlight it later?", "Yes, from My applications, while the job is open."]] }}>You left the payment page, so it is not highlighted. The employer has your application.</ApplicationResult>;
}
