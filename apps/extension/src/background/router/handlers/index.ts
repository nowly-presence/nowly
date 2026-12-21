import { handleNowlySession, handleResolveSyncChoice, handleSignOutAccount, handleStartAccountConnect, handleStopAccountSync, handleSyncAccount } from "@/background/router/handlers/account.handlers";
import { handleClearActivityMessage, handleDebug, handleActivityUpdateMessage, handleSetPresencePause } from "@/background/router/handlers/activity.handlers";
import { handleGetAnalyticsConsent, handleSetAnalyticsConsent, handleRecordExtensionActive, handleGetRuntimeLogs, handleClearRuntimeLogs } from "@/background/router/handlers/privacy.handlers";
import { handleAiCommand } from "@/background/router/handlers/builder.handlers";
import { handleCreatorDismissSubmission, handleCreatorExtract, handleCreatorFetchSubmissions, handleCreatorGetAccount, handleCreatorHighlight, handleCreatorListPublished, handleCreatorLoadPublished, handleCreatorPickCancel, handleCreatorPickStart, handleCreatorProbePublished, handleCreatorProbePage, handleCreatorSubmit, handleCreatorSyncDrafts, handleCreatorTestActivity, handleTestSubmission, handleEditSubmission, handleCreatorSendProposal } from "@/background/router/handlers/creator.handlers";
import { handleGetRecap, handleMarkRecapSeen } from "@/background/router/handlers/recap.handlers";
import { handleGetDiagnostic } from "@/background/router/handlers/diagnostics.handlers";
import { handleGetUserScriptsStatus } from "@/background/router/handlers/native.handlers";
import { handleBulkToggle, handleBulkUninstall, handleClearSnooze, handleFetchCatalog, handleGetInstallQueue, handleGetPresenceEngagement, handleGetPresences, handleInstall, handleInstallFromApi, handleInstallLocalZip, handleSetPresenceLike, handleSetPresenceSettings, handleSetSchedule, handleSnooze, handleToggle, handleUninstall, handleUpdate } from "@/background/router/handlers/presences.handlers";
import { handleGetSettings, handleResetLocalData, handleResetOnboardingForDev, handleSetSettings } from "@/background/router/handlers/settings.handlers";
import { handleReportCreate, handleReportIdentity, handleReportList, handleReportReply, handleReportSetClosed, handleReportThread } from "@/background/router/handlers/reports.handlers";
import { handleDeleteDeviceData, handleExportDeviceData, handleGetOnboarding, handleGetTabState, handleReportPresence, handleSetOnboarding, handleSetTabMuted, handleSyncPresenceScripts } from "@/background/router/handlers/extra.handlers";
import { handleDeleteCustomActivity, handleGetCustomImages, handleSaveCustomActivity, handleSetCustomActivityActive, handleUploadCustomImage } from "@/background/router/handlers/custom-activity.handlers";
import { handleCheckDiscordMember, handleRecordUsageDay, handleSnoozeSupportPrompt } from "@/background/router/handlers/support.handlers";
import type { HandlerRegistry } from "@/background/router/router";
import { handleRefreshAnnouncements, handleMarkAnnouncement } from "@/background/router/handlers/announcements.handlers";
import { handleAcceptLegalDocuments, handleCheckLegalDocuments, handleGetLegalState } from "@/background/router/handlers/legal.handlers";
import { applyPublication, publicationStatus } from "@/background/services/activity-publications";
import { getOwnedPublication, publishActivity } from "@/background/services/activity-publication-publisher";
import { fetchSubmissionDetail } from "@/background/services/submission-api";
import { getCustomActivityDeletionPlan } from "@/background/services/custom-activity-deletion-plan";
import { claimCosmetic, fetchOfferStates, redeemCode, refreshCurrentOffers, syncCosmeticLocker } from "@/background/services/cosmetics";

import { checkPopupFrame } from "@/background/services/popup-frame";
import { getAccountSnapshot } from "@/background/services/account-sync";
import { getCurrentActivity, getDebug, getPresenceSettings } from "@/background/storage/presences.store";
import { getAnnouncementsSnapshot } from "@/background/services/announcements";
import { getExtensionBlockSnapshot } from "@/background/services/extension-blocks";
import { getCustomActivities } from "@/background/storage/custom-activities.store";
import { resolveCustomActivityDetection } from "@/background/services/custom-activity-detection";
import { acknowledgeDiscordIpcIssue, reconnectNative, refreshNativeStatus, restartNative, selectNativeAccount } from "@/background/services/native";
import { checkUpdates, drainInstallQueue } from "@/background/managers/presence-manager";

export const buildHandlerRegistry = (): HandlerRegistry => ({
  GET_ACTIVITY_PUBLICATION_STATUS: (payload) => publicationStatus(payload),
  GET_OWN_ACTIVITY_PUBLICATION: ({ id }) => getOwnedPublication(id),
  GET_CUSTOM_ACTIVITY_DELETION_PLAN: ({ id }) => getCustomActivityDeletionPlan(id),
  APPLY_ACTIVITY_PUBLICATION: (payload) => applyPublication(payload),
  PUBLISH_CUSTOM_ACTIVITY: ({ id, baseRevision, unpublish }) => publishActivity(id, baseRevision, unpublish),
  SUBMISSION_GET_DETAIL: ({ id }) => fetchSubmissionDetail(id),
  COSMETIC_OFFER_STATES: ({ keys }) => fetchOfferStates(keys),
  COSMETIC_CLAIM: ({ key }) => claimCosmetic(key),
  COSMETIC_REDEEM: ({ code }) => redeemCode(code),
  COSMETIC_CURRENT: () => refreshCurrentOffers(),
  COSMETIC_SYNC: () => syncCosmeticLocker(),
  CHECK_POPUP_FRAME: ({ key }, sender) => checkPopupFrame(key, sender),
  GET_EXTENSION_BLOCK: getExtensionBlockSnapshot,
  GET_ANNOUNCEMENTS: getAnnouncementsSnapshot,
  REFRESH_ANNOUNCEMENTS: handleRefreshAnnouncements,
  MARK_ANNOUNCEMENT: handleMarkAnnouncement,
  GET_LEGAL_STATE: handleGetLegalState,
  CHECK_LEGAL_DOCUMENTS: handleCheckLegalDocuments,
  ACCEPT_LEGAL_DOCUMENTS: handleAcceptLegalDocuments,
  GET_PRESENCES: handleGetPresences,
  SET_NATIVE_ACCOUNT: ({ account }) => selectNativeAccount(account),
  GET_NATIVE_STATUS: refreshNativeStatus,
  GET_USER_SCRIPTS_STATUS: handleGetUserScriptsStatus,
  GET_DIAGNOSTIC: handleGetDiagnostic,
  CONNECT_NATIVE: reconnectNative,
  RESTART_NATIVE: restartNative,
  ACKNOWLEDGE_DISCORD_IPC_ISSUE: acknowledgeDiscordIpcIssue,
  GET_CURRENT_ACTIVITY: getCurrentActivity,
  GET_DEBUG: getDebug,
  TOGGLE_PRESENCE: handleToggle,
  UNINSTALL_PRESENCE: handleUninstall,
  BULK_TOGGLE_PRESENCE: handleBulkToggle,
  BULK_UNINSTALL_PRESENCE: handleBulkUninstall,
  ACTIVITY_UPDATE: handleActivityUpdateMessage,
  CLEAR_ACTIVITY: handleClearActivityMessage,
  INSTALL_PRESENCE: handleInstall,
  UPDATE_PRESENCE: handleUpdate,
  INSTALL_PRESENCE_FROM_API: handleInstallFromApi,
  INSTALL_LOCAL_PRESENCE_ZIP: handleInstallLocalZip,
  FETCH_PRESENCE_CATALOG: handleFetchCatalog,
  GET_PRESENCE_ENGAGEMENT: handleGetPresenceEngagement,
  SET_PRESENCE_LIKE: handleSetPresenceLike,
  SET_PRESENCE_PAUSE: handleSetPresencePause,
  GET_INSTALL_QUEUE: handleGetInstallQueue,
  RETRY_INSTALL_QUEUE: drainInstallQueue,
  CHECK_UPDATES: checkUpdates,
  GET_SETTINGS: handleGetSettings,
  SET_SETTINGS: handleSetSettings,
  GET_ANALYTICS_CONSENT: handleGetAnalyticsConsent,
  SET_ANALYTICS_CONSENT: handleSetAnalyticsConsent,
  GET_RECAP: handleGetRecap,
  MARK_RECAP_SEEN: handleMarkRecapSeen,
  RESET_ONBOARDING_FOR_DEV: handleResetOnboardingForDev,
  RESET_LOCAL_DATA: handleResetLocalData,
  GET_PRESENCE_SETTINGS: getPresenceSettings,
  SET_PRESENCE_SETTINGS: handleSetPresenceSettings,
  SNOOZE_PRESENCE: handleSnooze,
  CLEAR_SNOOZE: handleClearSnooze,
  SET_PRESENCE_SCHEDULE: handleSetSchedule,
  GET_RUNTIME_LOGS: handleGetRuntimeLogs,
  CLEAR_RUNTIME_LOGS: handleClearRuntimeLogs,
  RECORD_EXTENSION_ACTIVE: handleRecordExtensionActive,
  DEBUG: handleDebug,
  GET_ONBOARDING: handleGetOnboarding,
  SET_ONBOARDING: handleSetOnboarding,
  GET_TAB_STATE: handleGetTabState,
  SET_TAB_MUTED: handleSetTabMuted,
  REPORT_PRESENCE: handleReportPresence,
  REPORT_CREATE: handleReportCreate,
  REPORT_IDENTITY: handleReportIdentity,
  REPORT_LIST: handleReportList,
  REPORT_THREAD: handleReportThread,
  REPORT_REPLY: handleReportReply,
  REPORT_SET_CLOSED: handleReportSetClosed,
  EXPORT_DEVICE_DATA: handleExportDeviceData,
  CREATOR_PICK_START: handleCreatorPickStart,
  CREATOR_PICK_CANCEL: handleCreatorPickCancel,
  CREATOR_EXTRACT: handleCreatorExtract,
  CREATOR_PROBE_PAGE: handleCreatorProbePage,
  CREATOR_HIGHLIGHT: handleCreatorHighlight,
  CREATOR_TEST_ACTIVITY: handleCreatorTestActivity,
  TEST_SUBMISSION: handleTestSubmission,
  EDIT_SUBMISSION: handleEditSubmission,
  CREATOR_SEND_PROPOSAL: handleCreatorSendProposal,
  CREATOR_GET_ACCOUNT: handleCreatorGetAccount,
  CREATOR_SUBMIT: handleCreatorSubmit,
  CREATOR_PROBE_PUBLISHED: handleCreatorProbePublished,
  CREATOR_LOAD_PUBLISHED: handleCreatorLoadPublished,
  CREATOR_FETCH_SUBMISSIONS: handleCreatorFetchSubmissions,
  CREATOR_DISMISS_SUBMISSION: handleCreatorDismissSubmission,
  CREATOR_LIST_PUBLISHED: handleCreatorListPublished,
  CREATOR_SYNC_DRAFTS: handleCreatorSyncDrafts,
  AI_COMMAND: handleAiCommand,
  DELETE_DEVICE_DATA: handleDeleteDeviceData,
  SYNC_PRESENCE_SCRIPTS: handleSyncPresenceScripts,
  GET_CUSTOM_ACTIVITIES: getCustomActivities,
  GET_CUSTOM_ACTIVITY_DETECTION: resolveCustomActivityDetection,
  SAVE_CUSTOM_ACTIVITY: handleSaveCustomActivity,
  DELETE_CUSTOM_ACTIVITY: handleDeleteCustomActivity,
  SET_CUSTOM_ACTIVITY_ACTIVE: handleSetCustomActivityActive,
  UPLOAD_CUSTOM_IMAGE: handleUploadCustomImage,
  GET_CUSTOM_IMAGES: handleGetCustomImages,
  GET_ACCOUNT: getAccountSnapshot,
  START_ACCOUNT_CONNECT: handleStartAccountConnect,
  NOWLY_SESSION: handleNowlySession,
  SYNC_ACCOUNT: handleSyncAccount,
  RESOLVE_SYNC_CHOICE: handleResolveSyncChoice,
  SIGN_OUT_ACCOUNT: handleSignOutAccount,
  STOP_ACCOUNT_SYNC: handleStopAccountSync,
  RECORD_USAGE_DAY: handleRecordUsageDay,
  SNOOZE_SUPPORT_PROMPT: handleSnoozeSupportPrompt,
  CHECK_DISCORD_MEMBER: handleCheckDiscordMember
});