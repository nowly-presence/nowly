import { CosmeticsPage } from "@/features/staff/cosmetics/cosmetics-page";
import { accountMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => accountMetadata("account-title", "account-description");

const Page = () => <CosmeticsPage />;

export default Page;