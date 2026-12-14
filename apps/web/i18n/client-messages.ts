// Namespaces only read by Server Components: kept out of the HTML sent to the browser.
// client-messages.test.ts fails if a useTranslations() call needs one of them.
export const SERVER_ONLY_NAMESPACES = [
  "account-section",
  "custom-activity-section",
  "metadata",
  "legal",
  "platforms",
  "steps",
  "cta",
  "features",
  "privacy-section",
  "faq",
  "open-source",
  "community",
  "authorPage",
  "brandingPage",
  "statusPage",
  "pages",
  "roadmapPage",
  "not-found",
  "privacy-page",
  "tos-page",
  "legal-notice-page",
  "cookies-page",
  "faqPage",
  "ads",
  "guidesPage",
  "aboutPage",
  "profilePage"
];

export const toClientMessages = <T extends Record<string, unknown>>(messages: T) =>
  Object.fromEntries(Object.entries(messages).filter(([namespace]) => !SERVER_ONLY_NAMESPACES.includes(namespace)));