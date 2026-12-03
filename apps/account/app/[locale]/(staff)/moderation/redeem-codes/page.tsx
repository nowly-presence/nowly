import { RedeemCodesPage } from "@/features/staff/redeem-codes/redeem-codes-page";
import { accountMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => accountMetadata("account-title", "account-description");

const Page = () => <RedeemCodesPage />;

export default Page;