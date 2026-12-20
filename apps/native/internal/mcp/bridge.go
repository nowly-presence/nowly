package mcp

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"sync"

	"nowly.client/native/internal/contract"
)

var (
	ErrNotAuthorized = errors.New("waiting for the user to allow this connection in the Nowly side panel")
	ErrDenied        = errors.New("the user denied this connection")
	ErrScope         = errors.New("the user did not allow this kind of tool")
	ErrClosed        = errors.New("the Nowly extension disconnected")
)

type Tool struct {
	Name        string          `json:"name"`
	Description string          `json:"description"`
	Scope       string          `json:"scope"`
	Schema      json.RawMessage `json:"schema"`
}

type Result struct {
	OK      bool
	Summary string
	Data    json.RawMessage
	Image   string
	Error   string
}

type Bridge struct {
	mu      sync.Mutex
	emit    func(contract.NativeResponse)
	tools   []Tool
	scopes  map[string]bool
	decided bool
	client  string
	pending map[string]chan Result
	seq     int
}

func NewBridge(emit func(contract.NativeResponse)) *Bridge {
	return &Bridge{emit: emit, pending: map[string]chan Result{}}
}

func (b *Bridge) SetTools(raw json.RawMessage) error {
	var tools []Tool
	if err := json.Unmarshal(raw, &tools); err != nil {
		return fmt.Errorf("decode tools: %w", err)
	}
	b.mu.Lock()
	b.tools = tools
	b.mu.Unlock()
	return nil
}

func (b *Bridge) Tools() []Tool {
	b.mu.Lock()
	defer b.mu.Unlock()
	return append([]Tool(nil), b.tools...)
}

func (b *Bridge) Hello(client string) {
	b.mu.Lock()
	changed := client != b.client
	b.client = client
	if changed {
		b.decided = false
		b.scopes = nil
	}
	b.mu.Unlock()
	if changed {
		b.emit(contract.NativeResponse{Type: contract.ResponseAIClient, AI: &contract.AIEvent{Client: client}})
	}
}

func (b *Bridge) SetScopes(scopes map[string]bool) {
	b.mu.Lock()
	b.scopes = scopes
	b.decided = scopes != nil
	b.mu.Unlock()
}

func (b *Bridge) authorize(tool string) error {
	b.mu.Lock()
	defer b.mu.Unlock()
	if !b.decided {
		return ErrNotAuthorized
	}
	granted := false
	for _, ok := range b.scopes {
		granted = granted || ok
	}
	if !granted {
		return ErrDenied
	}
	for _, entry := range b.tools {
		if entry.Name == tool {
			if !b.scopes[entry.Scope] {
				return ErrScope
			}
			return nil
		}
	}
	return fmt.Errorf("unknown tool %q", tool)
}

func (b *Bridge) Call(ctx context.Context, tool string, input json.RawMessage) (Result, error) {
	if err := b.authorize(tool); err != nil {
		return Result{}, err
	}

	b.mu.Lock()
	b.seq++
	id := fmt.Sprintf("c%d", b.seq)
	done := make(chan Result, 1)
	b.pending[id] = done
	b.mu.Unlock()

	b.emit(contract.NativeResponse{Type: contract.ResponseAICall, AI: &contract.AIEvent{CallID: id, Tool: tool, Input: input}})

	defer func() {
		b.mu.Lock()
		delete(b.pending, id)
		b.mu.Unlock()
	}()

	select {
	case result, open := <-done:
		if !open {
			return Result{}, ErrClosed
		}
		return result, nil
	case <-ctx.Done():
		return Result{}, ctx.Err()
	}
}

func (b *Bridge) Resolve(command contract.AICommand) {
	b.mu.Lock()
	done, found := b.pending[command.CallID]
	b.mu.Unlock()
	if found {
		done <- Result{OK: command.OK, Summary: command.Summary, Data: command.Data, Image: command.Image, Error: command.Error}
	}
}

func (b *Bridge) Close() {
	b.mu.Lock()
	defer b.mu.Unlock()
	for id, done := range b.pending {
		close(done)
		delete(b.pending, id)
	}
	b.decided = false
	b.scopes = nil
	b.client = ""
}
