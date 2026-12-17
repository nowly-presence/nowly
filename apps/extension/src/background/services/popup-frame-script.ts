type Frame = HTMLElement & {
  close(): void;
};

export const togglePopupFrame = (src: string): void => {
  const existing = document.getElementById("nowly-popup-frame") as Frame | null;

  if (existing) {
    existing.close();
    return;
  }

  const host = document.createElement("div") as unknown as Frame;
  host.id = "nowly-popup-frame";
  host.style.cssText = "all: initial; position: fixed; top: 10px; right: 10px; z-index: 2147483647;";
  const frame = document.createElement("iframe");
  frame.src = src;
  frame.style.cssText =
    "display: block; width: 400px; height: 580px; max-height: calc(100vh - 20px); border: 0; border-radius: 20px; box-shadow: 0 0 0 1px rgb(0 0 0 / 0.1), 0 18px 50px rgb(0 0 0 / 0.25);";
  host.attachShadow({ mode: "closed" }).append(frame);

  const onMessage = (event: MessageEvent) => {
    if (event.source === frame.contentWindow && event.data?.nowlyPopup === "close") host.close();
  };
  const onDown = (event: Event) => {
    if (event.target !== host) host.close();
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === "Escape") host.close();
  };

  host.close = () => {
    removeEventListener("message", onMessage);
    removeEventListener("mousedown", onDown, true);
    removeEventListener("keydown", onKey, true);
    host.remove();
  };
  addEventListener("message", onMessage);
  addEventListener("mousedown", onDown, true);
  addEventListener("keydown", onKey, true);
  document.documentElement.append(host);
};