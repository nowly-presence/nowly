package main

import (
	"errors"
	"reflect"
	"testing"

	"nowly.client/native/internal/contract"
	"nowly.client/native/internal/discord"
	"nowly.client/native/internal/logging"
)

var errAccessDenied = errors.New(`open \.\pipe\discord-ipc-0: Access is denied.`)

func TestAccessDeniedNotifierWarnsOncePerStreak(t *testing.T) {
	shown := 0
	n := &accessDeniedNotifier{notify: func() error { shown++; return nil }, logger: (*logging.Logger)(nil)}

	n.observe(errors.New("The system cannot find the file specified."))
	n.observe(errAccessDenied)
	n.observe(errAccessDenied)
	if shown != 1 {
		t.Fatalf("warnings shown = %d, want 1", shown)
	}

	n.reset()
	n.observe(errAccessDenied)
	if shown != 2 {
		t.Fatalf("warnings after reset = %d, want 2", shown)
	}
}

func TestDiscordErrorResponseCarriesCodeOnlyForAccessDenied(t *testing.T) {
	denied := discordErrorResponse(errAccessDenied)
	if denied.Code != contract.ErrorDiscordIPCAccessDenied || denied.Error != errAccessDenied.Error() {
		t.Fatalf("unexpected coded response: %+v", denied)
	}
	if other := discordErrorResponse(errors.New("boom")); other.Code != "" {
		t.Fatalf("unexpected code on generic error: %+v", other)
	}
}

type stubManager struct {
	entries  []discord.Entry
	failures map[string]error
}

func (s *stubManager) Apply(entries []discord.Entry) map[string]error {
	s.entries = entries
	return s.failures
}

func TestApplyActivitiesReportsTheFailedApplications(t *testing.T) {
	denied := &accessDeniedNotifier{notify: func() error { return nil }, logger: (*logging.Logger)(nil)}
	activities := []contract.ActivityEntry{{AppID: "1", Presence: contract.PresencePayload{Details: "watching"}}}

	manager := &stubManager{}
	if response := applyActivities(manager, activities, nil, denied); response.Type != contract.ResponseOK {
		t.Fatalf("response = %+v", response)
	}
	if len(manager.entries) != 1 || manager.entries[0].AppID != "1" || manager.entries[0].Activity.Details != "watching" {
		t.Fatalf("entries = %+v", manager.entries)
	}

	manager.failures = map[string]error{"b": errors.New("boom"), "a": errAccessDenied}
	response := applyActivities(manager, activities, nil, denied)
	if response.Type != contract.ResponseError || response.Code != contract.ErrorDiscordIPCAccessDenied {
		t.Fatalf("response = %+v", response)
	}
	if !reflect.DeepEqual(response.FailedAppIDs, []string{"a", "b"}) {
		t.Fatalf("failed = %v", response.FailedAppIDs)
	}
}
