package mcp

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"testing"

	"nowly.client/native/internal/contract"
)

const testToken = "nwl_test"

type fixture struct {
	url    string
	bridge *Bridge
}

func start(t *testing.T) fixture {
	t.Helper()
	var bridge *Bridge
	bridge = NewBridge(func(response contract.NativeResponse) {
		switch response.Type {
		case contract.ResponseAIClient:
			bridge.SetScopes(map[string]bool{"list": true, "edit": false})
		case contract.ResponseAICall:
			go bridge.Resolve(contract.AICommand{CallID: response.AI.CallID, OK: true, Summary: "done " + response.AI.Tool})
		}
	})
	if err := bridge.SetTools(json.RawMessage(`[{"name":"list_presences","description":"d","scope":"list","schema":{"type":"object"}},{"name":"set_color","description":"d","scope":"edit","schema":{"type":"object"}}]`)); err != nil {
		t.Fatal(err)
	}
	server := NewServer(bridge, testToken)
	port, err := server.Start(0)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(server.Stop)
	return fixture{url: fmt.Sprintf("http://127.0.0.1:%d/mcp", port), bridge: bridge}
}

func post(t *testing.T, url string, headers map[string]string, body string) (int, string) {
	t.Helper()
	request, _ := http.NewRequest(http.MethodPost, url, strings.NewReader(body))
	request.Header.Set("Authorization", "Bearer "+testToken)
	for key, value := range headers {
		request.Header.Set(key, value)
	}
	response, err := http.DefaultClient.Do(request)
	if err != nil {
		t.Fatal(err)
	}
	defer response.Body.Close()
	payload, _ := io.ReadAll(response.Body)
	return response.StatusCode, string(payload)
}

func TestRejectsMissingTokenAndForeignOrigin(t *testing.T) {
	f := start(t)
	if status, _ := post(t, f.url, map[string]string{"Authorization": "Bearer wrong"}, `{}`); status != http.StatusForbidden {
		t.Fatalf("wrong token: %d", status)
	}
	if status, _ := post(t, f.url, map[string]string{"Origin": "https://evil.example"}, `{}`); status != http.StatusForbidden {
		t.Fatalf("foreign origin: %d", status)
	}
}

func TestToolsAreListedAlwaysAndCallsFollowScope(t *testing.T) {
	f := start(t)

	_, before := post(t, f.url, nil, `{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"list_presences"}}`)
	if !strings.Contains(before, "waiting for the user") {
		t.Fatalf("expected waiting, got %s", before)
	}

	post(t, f.url, nil, `{"jsonrpc":"2.0","id":2,"method":"initialize","params":{"protocolVersion":"2025-06-18","clientInfo":{"name":"Claude Code"}}}`)

	_, list := post(t, f.url, nil, `{"jsonrpc":"2.0","id":3,"method":"tools/list"}`)
	if !strings.Contains(list, "list_presences") || !strings.Contains(list, "set_color") {
		t.Fatalf("tools must always be listed: %s", list)
	}

	_, called := post(t, f.url, nil, `{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"list_presences"}}`)
	if !strings.Contains(called, "done list_presences") || !strings.Contains(called, `"isError":false`) {
		t.Fatalf("call failed: %s", called)
	}

	_, blocked := post(t, f.url, nil, `{"jsonrpc":"2.0","id":5,"method":"tools/call","params":{"name":"set_color"}}`)
	if !strings.Contains(blocked, "did not allow") {
		t.Fatalf("edit should be blocked: %s", blocked)
	}
}

func TestNotificationGetsNoBody(t *testing.T) {
	f := start(t)
	status, body := post(t, f.url, nil, `{"jsonrpc":"2.0","method":"notifications/initialized"}`)
	if status != http.StatusAccepted || body != "" {
		t.Fatalf("got %d %q", status, body)
	}
}
