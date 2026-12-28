import { PullView } from "@/features/staff/pulls/detail";
import { accountMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => accountMetadata("account-title", "account-description");

const Page = async ({ params }: {
  params: Promise<{
    number: string;
  }>;
}) => {
  const { number } = await params;
  return <PullView number={number} />;
};

export default Page;