import { FlagsPage } from "@/features/staff/flags/flags-page";
import { accountMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => accountMetadata("account-title", "account-description");

const Page = () => <FlagsPage />;

export default Page;