import { ReviewBoard } from "@/features/staff/review/review-board";
import { accountMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => accountMetadata("account-title", "account-description");

const Page = () => <ReviewBoard />;

export default Page;