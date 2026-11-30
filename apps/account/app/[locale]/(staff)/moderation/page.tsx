import { OverviewPage } from "@/features/staff/overview/overview-page";
import { accountMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => accountMetadata("account-title", "account-description");

const Page = () => <OverviewPage />;

export default Page;