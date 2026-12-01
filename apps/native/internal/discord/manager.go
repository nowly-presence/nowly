package discord

import (
	"errors"
	"regexp"
	"sort"
)

// MaxActivities bounds the IPC connections held at once, one per application.
const MaxActivities = 5

var (
	applicationID = regexp.MustCompile(`^\d{17,20}$`)

	errInvalidApplication  = errors.New("invalid discord application id")
	errTooManyApplications = errors.New("too many simultaneous activities")
)

// Entry is the activity to show under one Discord application.
type Entry struct {
	AppID    string
	Activity Activity
}

type application interface {
	Connect() error
	Connected() bool
	Profile() *Profile
	SetActivity(Activity) error
	ClearActivity() error
	Close()
}

// Manager keeps one IPC connection per application: Discord shows one activity
// per connected application. The default application stays connected to report
// the Discord status and profile.
type Manager struct {
	defaultID     string
	create        func(string) application
	apps          map[string]application
	defaultActive bool
}

func NewManager(defaultID string, logf func(string, ...any)) *Manager {
	return newManager(defaultID, func(id string) application { return NewClient(id, logf) })
}

func newManager(defaultID string, create func(string) application) *Manager {
	return &Manager{
		defaultID: defaultID,
		create:    create,
		apps:      map[string]application{defaultID: create(defaultID)},
	}
}

func (m *Manager) Connect() error    { return m.apps[m.defaultID].Connect() }
func (m *Manager) Connected() bool   { return m.apps[m.defaultID].Connected() }
func (m *Manager) Profile() *Profile { return m.apps[m.defaultID].Profile() }

// Apply makes Discord show exactly the listed activities and returns the
// failures by application id. One failing application leaves the others alone.
func (m *Manager) Apply(entries []Entry) map[string]error {
	failures := map[string]error{}
	listed := map[string]bool{}
	var wanted []Entry

	for _, entry := range entries {
		switch {
		case !applicationID.MatchString(entry.AppID):
			failures[entry.AppID] = errInvalidApplication
		case listed[entry.AppID]:
		case len(wanted) == MaxActivities:
			failures[entry.AppID] = errTooManyApplications
		default:
			listed[entry.AppID] = true
			wanted = append(wanted, entry)
		}
	}

	m.retire(listed)

	if !listed[m.defaultID] && m.defaultActive {
		if err := m.clearDefault(); err != nil {
			failures[m.defaultID] = err
		}
	}

	for _, entry := range wanted {
		app, known := m.apps[entry.AppID]
		if !known {
			app = m.create(entry.AppID)
			m.apps[entry.AppID] = app
		}
		if err := app.SetActivity(entry.Activity); err != nil {
			failures[entry.AppID] = err
			continue
		}
		if entry.AppID == m.defaultID {
			m.defaultActive = true
		}
	}

	return failures
}

// Clear removes every activity.
func (m *Manager) Clear() error {
	m.retire(nil)
	return m.clearDefault()
}

func (m *Manager) Close() {
	for _, id := range m.others(nil) {
		m.apps[id].Close()
		delete(m.apps, id)
	}
	m.apps[m.defaultID].Close()
}

func (m *Manager) clearDefault() error {
	err := m.apps[m.defaultID].ClearActivity()
	if err == nil {
		m.defaultActive = false
	}
	return err
}

// retire clears and disconnects the applications that are no longer wanted.
// Closing the connection removes the activity even when clearing fails.
func (m *Manager) retire(keep map[string]bool) {
	for _, id := range m.others(keep) {
		app := m.apps[id]
		if app.Connected() {
			_ = app.ClearActivity()
		}
		app.Close()
		delete(m.apps, id)
	}
}

func (m *Manager) others(keep map[string]bool) []string {
	var ids []string
	for id := range m.apps {
		if id != m.defaultID && !keep[id] {
			ids = append(ids, id)
		}
	}
	sort.Strings(ids)
	return ids
}
