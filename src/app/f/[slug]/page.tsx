import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ReportContent } from "@/components/ReportContent";

export const metadata: Metadata = { robots: { index: false, follow: false } };
export const instant = false;

export default async function FamilySharePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const share = await prisma.familyShare.findUnique({
    where: { slug },
    include: { report: { include: { order: true } } },
  });
  if (!share || share.revoked) notFound();

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <ReportContent report={share.report} order={share.report.order} readOnly />
    </main>
  );
}
