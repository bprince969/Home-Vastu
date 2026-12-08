import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { robots: { index: false, follow: false } };
export const instant = false; // always a fresh DB read behind an unguessable slug
import { prisma } from "@/lib/prisma";
import { ReportContent } from "@/components/ReportContent";
import { ReportOwnerActions } from "@/components/ReportOwnerActions";

export default async function ReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ print?: string; lang?: string }>;
}) {
  const { slug } = await params;
  const { print, lang: langOverride } = await searchParams;
  const isPrint = print === "1";

  const report = await prisma.report.findUnique({ where: { slug }, include: { order: { include: { brokerAccount: true } } } });
  if (!report) notFound();

  // §14 broker/builder plan — a white-labelled report hides our own share/re-score chrome.
  const isBrokerReport = !!report.order.brokerAccount;

  return (
    <main className={`mx-auto max-w-3xl px-4 py-10 ${isPrint ? "print:px-0" : ""}`}>
      {!isPrint && !isBrokerReport ? (
        <div className="mb-10">
          <ReportOwnerActions
            slug={report.slug}
            packageKey={report.order.packageKey}
            rescoreUsed={report.rescoreUsed}
          />
        </div>
      ) : null}
      <ReportContent
        report={report}
        order={report.order}
        isPrint={isPrint}
        langOverride={langOverride}
        brandOverride={report.order.brokerAccount?.brandName}
      />
    </main>
  );
}
