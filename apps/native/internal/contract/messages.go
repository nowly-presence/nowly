package contract

import "encoding/json"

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
	MessageAIStart       MessageType = "AI_START"
	MessageAIStop        MessageType = "AI_STOP"
	MessageAICatalog     MessageType = "AI_CATALOG"
	MessageAIScopes      MessageType = "AI_SCOPES"
	MessageAIResult      MessageType = "AI_RESULT"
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
	ResponseAIState   ResponseType = "AI_STATE"
	ResponseAIClient  ResponseType = "AI_CLIENT"
	ResponseAICall    ResponseType = "AI_CALL"
)

type NativeMessage struct {
	Type       MessageType      `json:"type"`
	Presence   *PresencePayload `json:"presence,omitempty"`
	Activities []ActivityEntry  `json:"activities,omitempty"`
	// Account is the Discord user id to show activities on, "all", or "" for
	// no preference. Absent keeps the current selection.
	Account *string    `json:"account,omitempty"`
	AI      *AICommand `json:"ai,omitempty"`
}

// AICommand carries the AI_* messages sent by the extension.
type AICommand struct {
	Port    int             `json:"port,omitempty"`
	Token   string          `json:"token,omitempty"`
	Tools   json.RawMessage `json:"tools,omitempty"`
	Scopes  map[string]bool `json:"scopes,omitempty"`
	CallID  string          `json:"callId,omitempty"`
	OK      bool            `json:"ok,omitempty"`
	Summary string          `json:"summary,omitempty"`
	Data    json.RawMessage `json:"data,omitempty"`
	Image   string          `json:"image,omitempty"`
	Error   string          `json:"error,omitempty"`
}

// AIEvent carries the AI_* responses sent to the extension.
type AIEvent struct {
	Running bool            `json:"running,omitempty"`
	Port    int             `json:"port,omitempty"`
	Error   string          `json:"error,omitempty"`
	Client  string          `json:"client,omitempty"`
	CallID  string          `json:"callId,omitempty"`
	Tool    string          `json:"tool,omitempty"`
	Input   json.RawMessage `json:"input,omitempty"`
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
	AI       *AIEvent         `json:"ai,omitempty"`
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
