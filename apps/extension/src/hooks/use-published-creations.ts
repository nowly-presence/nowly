import { useEffect, useState } from "react";
import { sendMessage } from "@/lib/messages";

export type PublishedCreation = {
  slug: string;
  name: string;
};

export const usePublishedCreations = (): PublishedCreation[] => {
  const [items, setItems] = useState<PublishedCreation[]>([]);

  useEffect(() => {
    let active = true;
    void sendMessage("CREATOR_LIST_PUBLISHED")
      .then((value) => {
        if (active) setItems(value);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  return items;
};