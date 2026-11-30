import { PresencesPage } from "@/features/staff/presences/presences-page";
import { accountMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => accountMetadata("account-title", "account-description");

const Page = () => <PresencesPage />;

export default Page;