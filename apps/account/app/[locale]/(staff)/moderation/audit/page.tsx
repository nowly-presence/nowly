import { AuditPage } from "@/features/staff/audit/audit-page";
import { accountMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => accountMetadata("account-title", "account-description");

const Page = () => <AuditPage />;

export default Page;