package discord

import (
	"slices"
	"time"
)

// AllAccounts is the selection that shows the activities on every account.
const AllAccounts = "all"

// Discord ignores handshakes that come too often, so scans stay rare.
const accountScanInterval = 60 * time.Second

// Router sends the activities to the selected Discord accounts. Discord exposes
// one IPC endpoint per signed-in account, in no stable order, so accounts are
// identified by user id. Each targeted account has its own Manager.
type Router struct {
	defaultID string
	discover  func() []Profile
	create    func(account string) *Manager
	release   func()
	now       func() time.Time

	managers  map[string]*Manager
	accounts  []Profile
	selected  string
	scannedAt time.Time
	last      []Entry
}

func NewRouter(defaultID string, logf func(string, ...any)) *Router {
	p := &pool{clientID: defaultID, logf: logf, clients: map[string]*Client{}}
	router := newRouter(defaultID, p.scan, func(account string) *Manager {
		return newManager(defaultID, func(id string) application { return p.app(account, id) })
	})
	router.release = p.close
	return router
}

func newRouter(defaultID string, discover func() []Profile, create func(string) *Manager) *Router {
	return &Router{defaultID: defaultID, discover: discover, create: create, release: func() {}, now: time.Now, managers: map[string]*Manager{}}
}

// targetsFor returns the accounts to use. A single account is used whatever
// the selection says; the empty account means "whichever endpoint answers".
// A selected account that is signed out gets nothing: falling back would show
// the activity on an account the user did not pick.
func targetsFor(selected string, accounts []Profile) []string {
	switch len(accounts) {
	case 0:
		return []string{""}
	case 1:
		return []string{accounts[0].ID}
	}

	ids := make([]string, len(accounts))
	for i, account := range accounts {
		ids[i] = account.ID
	}

	switch {
	case selected == AllAccounts:
		return ids
	case selected == "":
		return ids[:1]
	case slices.Contains(ids, selected):
		return []string{selected}
	default:
		return nil
	}
}

func (r *Router) targets() []string {
	if r.scannedAt.IsZero() || r.now().Sub(r.scannedAt) >= accountScanInterval {
		// A scan that finds nothing keeps the last known accounts: it is more
		// often a handshake Discord did not answer than a closed Discord.
		if found := r.discover(); len(found) > 0 || len(r.managers) == 0 {
			r.accounts = found
		}
		r.scannedAt = r.now()
	}

	targets := targetsFor(r.selected, r.accounts)
	for account, manager := range r.managers {
		if !slices.Contains(targets, account) {
			_ = manager.Clear()
			manager.Close()
			delete(r.managers, account)
		}
	}
	for _, account := range targets {
		if r.managers[account] == nil {
			r.managers[account] = r.create(account)
		}
	}
	return targets
}

// Select changes the targeted accounts and moves the current activities there.
func (r *Router) Select(selected string) {
	if selected == r.selected {
		return
	}

	r.selected = selected
	r.scannedAt = time.Time{}
	if r.last != nil {
		r.Apply(r.last)
	}
}

// Accounts lists the signed-in accounts found by the last scan.
func (r *Router) Accounts() []Profile { return r.accounts }

func (r *Router) Connect() error {
	var err error
	targets := r.targets()
	for _, account := range targets {
		if connectErr := r.managers[account].Connect(); connectErr != nil {
			err = connectErr
			r.scannedAt = time.Time{}
		}
	}
	return err
}

func (r *Router) Connected() bool {
	for _, manager := range r.managers {
		if manager.Connected() {
			return true
		}
	}
	return false
}

// Profile is the default account: the first signed-in account, whatever the
// selection. Extensions before 2.9.0 only read this one, as they did when the
// host used the first endpoint that answered.
func (r *Router) Profile() *Profile {
	if len(r.accounts) > 0 {
		return &r.accounts[0]
	}
	if manager := r.managers[""]; manager != nil {
		return manager.Profile()
	}
	return nil
}

func (r *Router) Apply(entries []Entry) map[string]error {
	r.last = entries
	failures := map[string]error{}
	targets := r.targets()
	for _, account := range targets {
		for appID, err := range r.managers[account].Apply(entries) {
			failures[appID] = err
		}
	}
	if len(failures) > 0 {
		r.scannedAt = time.Time{}
	}
	return failures
}

func (r *Router) Clear() error {
	r.last = nil
	var err error
	targets := r.targets()
	for _, account := range targets {
		if clearErr := r.managers[account].Clear(); clearErr != nil {
			err = clearErr
			r.scannedAt = time.Time{}
		}
	}
	return err
}

func (r *Router) Close() {
	for account, manager := range r.managers {
		manager.Close()
		delete(r.managers, account)
	}
	r.release()
}
