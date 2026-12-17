package contract

const (
	HostName          = "nowly.client"
	InstallFolderName = "NowlyClient"
	DiscordClientID   = "1510223984392671302"
)

var HostVersion = "0.0.0-dev"

type MessageType string

const (
	MessagePing          MessageType = "PING"
	MessageSetActivity   MessageType = "SET_ACTIVITY"
	MessageClearActivity MessageType = "CLEAR_ACTIVITY"
	MessageSetActivities MessageType = "SET_ACTIVITIES"
)

type ErrorCode string

const (
	ErrorDiscordIPCAccessDenied ErrorCode = "DISCORD_IPC_ACCESS_DENIED"
)

type ResponseType string

const (
	ResponsePong      ResponseType = "PONG"
	ResponseConnected ResponseType = "CONNECTED"
	ResponseOK        ResponseType = "OK"
	ResponseError     ResponseType = "ERROR"
)

type NativeMessage struct {
	Type       MessageType      `json:"type"`
	Presence   *PresencePayload `json:"presence,omitempty"`
	Activities []ActivityEntry  `json:"activities,omitempty"`
	// Account is the Discord user id to show activities on, "all", or "" for
	// no preference. Absent keeps the current selection.
	Account *string `json:"account,omitempty"`
}

// ActivityEntry is one activity of SET_ACTIVITIES, shown under its application.
type ActivityEntry struct {
	AppID    string          `json:"appId"`
	Presence PresencePayload `json:"presence"`
}

type PresenceButton struct {
	Label string `json:"label"`
	URL   string `json:"url"`
}

type PresencePayload struct {
	Name              string           `json:"name,omitempty"`
	Details           string           `json:"details,omitempty"`
	State             string           `json:"state,omitempty"`
	DetailsURL        string           `json:"detailsUrl,omitempty"`
	StateURL          string           `json:"stateUrl,omitempty"`
	StartTime         int64            `json:"startTime,omitempty"`
	EndTime           int64            `json:"endTime,omitempty"`
	LargeImage        string           `json:"largeImage,omitempty"`
	LargeText         string           `json:"largeText,omitempty"`
	SmallImage        string           `json:"smallImage,omitempty"`
	SmallText         string           `json:"smallText,omitempty"`
	Type              int              `json:"type,omitempty"`
	StatusDisplayType *int             `json:"statusDisplayType,omitempty"`
	Buttons           []PresenceButton `json:"buttons,omitempty"`
}

type NativeResponse struct {
	Type      ResponseType    `json:"type"`
	Connected bool            `json:"connected,omitempty"`
	Discord   bool            `json:"discordConnected,omitempty"`
	Status    string          `json:"status,omitempty"`
	Version   string          `json:"version,omitempty"`
	Latest    string          `json:"latestVersion,omitempty"`
	Update    bool            `json:"updateAvailable,omitempty"`
	Profile   *DiscordProfile `json:"profile,omitempty"`
	Code      ErrorCode       `json:"code,omitempty"`
	Error     string          `json:"error,omitempty"`
	// MultiActivity tells the extension that SET_ACTIVITIES is understood.
	MultiActivity bool     `json:"multiActivity,omitempty"`
	FailedAppIDs  []string `json:"failedAppIds,omitempty"`
	// Accounts lists the Discord accounts signed in on this device.
	Accounts []DiscordProfile `json:"accounts,omitempty"`
}

type DiscordProfile struct {
	ID         string `json:"id"`
	Username   string `json:"username"`
	GlobalName string `json:"globalName,omitempty"`
	Avatar     string `json:"avatar,omitempty"`
}

func Pong(connected bool, discordConnected bool, status string, profile *DiscordProfile) NativeResponse {
	return NativeResponse{Type: ResponsePong, Connected: connected, Discord: discordConnected, Status: status, Version: HostVersion, Profile: profile, MultiActivity: true}
}

func Connected() NativeResponse {
	return NativeResponse{Type: ResponseConnected, Version: HostVersion, MultiActivity: true}
}

func OK() NativeResponse {
	return NativeResponse{Type: ResponseOK}
}

func Error(message string) NativeResponse {
	return NativeResponse{Type: ResponseError, Error: message}
}

func ErrorWithCode(code ErrorCode, message string) NativeResponse {
	return NativeResponse{Type: ResponseError, Code: code, Error: message}
}
