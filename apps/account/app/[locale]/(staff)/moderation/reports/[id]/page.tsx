import { ReportDetailPage } from "@/features/staff/reports/report-detail-page";
import { accountMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => accountMetadata("account-title", "account-description");

const Page = async ({ params }: {
  params: Promise<{
    id: string;
  }>;
}) => {
  const { id } = await params;

  return <ReportDetailPage id={id} />;
};

export default Page;