import { BlocksPage } from "@/features/staff/blocks/blocks-page";
import { accountMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => accountMetadata("account-title", "account-description");

const Page = () => <BlocksPage />;

export default Page;