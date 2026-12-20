import { CreatorTab } from "@/features/creator/tab";
import { useActivitiesTab } from "@/features/custom-activity/use-activities-tab";

export const CreateTab = () => <CreatorTab activities={useActivitiesTab()} />;