import { UsersPage } from "@/features/staff/users/users-page";
import { accountMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => accountMetadata("account-title", "account-description");

const Page = () => <UsersPage />;

export default Page;