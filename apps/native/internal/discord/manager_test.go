package discord

import (
	"errors"
	"reflect"
	"strings"
	"testing"
)

const (
	defaultApp = "1510223984392671302"
	firstApp   = "1076862546658738236"
	secondApp  = "222222222222222222"
)

type fakeApp struct {
	id     string
	calls  *[]string
	failed error
}

func (f *fakeApp) record(call string) error {
	*f.calls = append(*f.calls, call+" "+f.id)
	return f.failed
}

func (f *fakeApp) Connect() error             { return f.record("connect") }
func (f *fakeApp) Connected() bool            { return f.failed == nil }
func (f *fakeApp) Profile() *Profile          { return nil }
func (f *fakeApp) SetActivity(Activity) error { return f.record("set") }
func (f *fakeApp) ClearActivity() error       { return f.record("clear") }
func (f *fakeApp) Close()                     { _ = f.record("close") }

func newFakeManager(failures map[string]error) (*Manager, *[]string) {
	calls := &[]string{}
	return newManager(defaultApp, func(id string) application {
		return &fakeApp{id: id, calls: calls, failed: failures[id]}
	}), calls
}

func entries(ids ...string) []Entry {
	list := make([]Entry, len(ids))
	for i, id := range ids {
		list[i] = Entry{AppID: id, Activity: Activity{Details: id}}
	}
	return list
}

func expectCalls(t *testing.T, calls *[]string, want ...string) {
	t.Helper()
	if !reflect.DeepEqual(*calls, append([]string{}, want...)) {
		t.Fatalf("calls = %v, want %v", *calls, want)
	}
	*calls = []string{}
}

func TestApplySetsOneActivityPerApplication(t *testing.T) {
	manager, calls := newFakeManager(nil)

	if failures := manager.Apply(entries(defaultApp, firstApp)); len(failures) != 0 {
		t.Fatalf("failures = %v", failures)
	}
	expectCalls(t, calls, "set "+defaultApp, "set "+firstApp)
}

func TestApplyClearsAndClosesWhatIsNoLongerListed(t *testing.T) {
	manager, calls := newFakeManager(nil)
	manager.Apply(entries(defaultApp, firstApp, secondApp))
	*calls = []string{}

	manager.Apply(entries(secondApp))

	expectCalls(t, calls, "clear "+firstApp, "close "+firstApp, "clear "+defaultApp, "set "+secondApp)

	manager.Apply(entries(secondApp))
	expectCalls(t, calls, "set "+secondApp)
}

func TestClearEmptiesTheDefaultApplicationAndClosesTheOthers(t *testing.T) {
	manager, calls := newFakeManager(nil)
	manager.Apply(entries(firstApp))
	*calls = []string{}

	if err := manager.Clear(); err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	expectCalls(t, calls, "clear "+firstApp, "close "+firstApp, "clear "+defaultApp)
}

func TestApplyKeepsTheOtherActivitiesWhenOneFails(t *testing.T) {
	manager, calls := newFakeManager(map[string]error{firstApp: errors.New("discord handshake failed")})

	failures := manager.Apply(entries(firstApp, secondApp))

	if len(failures) != 1 || failures[firstApp] == nil {
		t.Fatalf("failures = %v", failures)
	}
	expectCalls(t, calls, "set "+firstApp, "set "+secondApp)
}

func TestApplyRefusesInvalidDuplicateAndExcessApplications(t *testing.T) {
	manager, calls := newFakeManager(nil)
	invalid := []string{"", "123", "abcdefghijklmnopqr", " " + firstApp, strings.Repeat("1", 21)}

	failures := manager.Apply(entries(invalid...))

	if len(failures) != len(invalid) {
		t.Fatalf("failures = %v", failures)
	}
	expectCalls(t, calls)

	manager.Apply(entries(firstApp, firstApp))
	expectCalls(t, calls, "set "+firstApp)

	many := []string{firstApp}
	for i := 0; i < MaxActivities; i++ {
		many = append(many, strings.Repeat(string(rune('2'+i)), 18))
	}
	failures = manager.Apply(entries(many...))
	if len(failures) != 1 || failures[many[MaxActivities]] == nil {
		t.Fatalf("failures = %v", failures)
	}
	if len(*calls) != MaxActivities {
		t.Fatalf("calls = %v", *calls)
	}
}

func TestCloseClosesEveryApplication(t *testing.T) {
	manager, calls := newFakeManager(nil)
	manager.Apply(entries(firstApp))
	*calls = []string{}

	manager.Close()

	expectCalls(t, calls, "close "+firstApp, "close "+defaultApp)
}
