import { AnnouncementsPage } from "@/features/staff/announcements/announcements-page";
import { accountMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => accountMetadata("account-title", "account-description");

const Page = () => <AnnouncementsPage />;

export default Page;