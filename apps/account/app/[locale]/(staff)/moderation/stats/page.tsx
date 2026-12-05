import { StatsPage } from "@/features/staff/stats/stats-page";
import { accountMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => accountMetadata("account-title", "account-description");

const Page = () => <StatsPage />;

export default Page;