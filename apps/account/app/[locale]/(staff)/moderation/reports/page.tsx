import { ReportsPage } from "@/features/staff/reports/reports-page";
import { accountMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => accountMetadata("account-title", "account-description");

const Page = () => <ReportsPage />;

export default Page;