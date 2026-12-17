package discord

import (
	"reflect"
	"testing"
)

const (
	mainAccount  = "504392983244832780"
	otherAccount = "927843025567232050"
)

func TestTargetsFor(t *testing.T) {
	both := []Profile{{ID: otherAccount}, {ID: mainAccount}}
	cases := []struct {
		name     string
		selected string
		accounts []Profile
		want     []string
	}{
		{"discord closed", mainAccount, nil, []string{""}},
		{"single account ignores the selection", mainAccount, both[:1], []string{otherAccount}},
		{"no selection takes the first", "", both, []string{otherAccount}},
		{"selection wins over slot order", mainAccount, both, []string{mainAccount}},
		{"all", AllAccounts, both, []string{otherAccount, mainAccount}},
		{"signed out selection gets nothing", "111111111111111111", both, nil},
	}
	for _, c := range cases {
		if got := targetsFor(c.selected, c.accounts); !reflect.DeepEqual(got, c.want) {
			t.Errorf("%s: got %v, want %v", c.name, got, c.want)
		}
	}
}

func TestSelectMovesTheActivitiesToTheNewAccount(t *testing.T) {
	calls := &[]string{}
	router := newRouter(defaultApp,
		func() []Profile { return []Profile{{ID: otherAccount}, {ID: mainAccount}} },
		func(account string) *Manager {
			return newManager(defaultApp, func(id string) application {
				return &fakeApp{id: account, calls: calls}
			})
		})

	router.Select(mainAccount)
	router.Apply(entries(defaultApp))
	expectCalls(t, calls, "set "+mainAccount)

	router.Select(otherAccount)
	expectCalls(t, calls, "clear "+mainAccount, "close "+mainAccount, "set "+otherAccount)

	router.Select(AllAccounts)
	expectCalls(t, calls, "set "+otherAccount, "set "+mainAccount)

	if err := router.Clear(); err != nil {
		t.Fatal(err)
	}
	expectCalls(t, calls, "clear "+otherAccount, "clear "+mainAccount)
}

func TestProfileIsTheFirstAccountWhateverTheSelection(t *testing.T) {
	router := newRouter(defaultApp,
		func() []Profile { return []Profile{{ID: otherAccount}, {ID: mainAccount}} },
		func(account string) *Manager {
			return newManager(defaultApp, func(id string) application { return &fakeApp{id: account, calls: &[]string{}} })
		})
	router.Select(mainAccount)
	router.Connect()
	if p := router.Profile(); p == nil || p.ID != otherAccount {
		t.Fatalf("got %v, want the first account", p)
	}
}
