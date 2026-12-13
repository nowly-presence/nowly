import { getCustomActivities } from "@/background/storage/custom-activities.store";
import { checkCustomActivity } from "@/background/services/custom-activity-detection";
import type { Handler } from "@/background/router/router";
import { deleteCustomActivity, getCustomImageData, saveCustomActivity, setActiveCustomActivity, uploadCustomImage } from "@/background/managers/custom-activity-manager";

export const handleSaveCustomActivity: Handler<"SAVE_CUSTOM_ACTIVITY"> = ({ draft, expectedUpdatedAt }) => saveCustomActivity(draft, expectedUpdatedAt);

export const handleDeleteCustomActivity: Handler<"DELETE_CUSTOM_ACTIVITY"> = ({ id }) => deleteCustomActivity(id);

export const handleSetCustomActivityActive: Handler<"SET_CUSTOM_ACTIVITY_ACTIVE"> = async ({ id }) => {
  const state = await getCustomActivities();

  const activity = state.items.find((item) => item.id === id);
  const refused = activity ? await checkCustomActivity(activity) : null;

  return refused ? { ...state, refused } : setActiveCustomActivity(id);
};

export const handleUploadCustomImage: Handler<"UPLOAD_CUSTOM_IMAGE"> = ({ dataUrl }) => uploadCustomImage(dataUrl);

export const handleGetCustomImages: Handler<"GET_CUSTOM_IMAGES"> = ({ hashes }) => getCustomImageData(hashes);