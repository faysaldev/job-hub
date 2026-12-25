import type { ReactNode } from "react";
import Link from "next/link";
import { Check, Clock } from "lucide-react";
import StageLine from "@/src/components/common/StageLine";
import NoticePage, { IconRing } from "@/src/components/feedback/NoticePage";
import PublicPage from "@/src/components/public/PublicPage";
import { Button } from "@/src/components/ui/button";

/** The page after applying, with or without a payment. The application itself has been sent in every case. */
export default function ApplicationResult({ waiting, title, children, extra }: { waiting?: boolean; title: string; children: ReactNode; extra?: ReactNode }) {
  return (
    <PublicPage className="bg-canvas"><div className="jh-rise">
      <NoticePage small picture={<IconRing icon={waiting ? Clock : Check} tone={waiting ? "warn" : "ok"} />} title={title}
        extra={<>{extra}<div className="w-full max-w-140 rounded-2xl border border-line bg-white p-6 text-left"><StageLine at={0} /></div></>}
        actions={<><Button asChild><Link href="/job-seeker/applications">Follow your application</Link></Button><Button asChild variant="outline"><Link href="/job">Find more jobs</Link></Button></>}><div role="status">{children}</div></NoticePage>
    </div></PublicPage>
  );
}
