package mcp

import (
	"context"
	"crypto/subtle"
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"net/http"
	"strings"
	"time"

	"nowly.client/native/internal/contract"
)

const (
	callTimeout     = 2 * time.Minute
	maxBodyBytes    = 1 << 20
	latestProtocol  = "2025-06-18"
	serverName      = "nowly"
	instructions    = "Nowly builds Discord Rich Presence drafts in the user's Presence creator. Call get_started first: it explains the tools and the workflow. Use open_page to visit the real site before writing selectors."
	codeParse       = -32700
	codeMethod      = -32601
	codeParams      = -32602
	loopbackAddress = "127.0.0.1"
)

var supportedProtocols = []string{latestProtocol, "2025-03-26", "2024-11-05"}

type rpcRequest struct {
	ID     json.RawMessage `json:"id"`
	Method string          `json:"method"`
	Params json.RawMessage `json:"params"`
}

type rpcError struct {
	Code    int    `json:"code"`
	Message string `json:"message"`
}

type rpcResponse struct {
	JSONRPC string          `json:"jsonrpc"`
	ID      json.RawMessage `json:"id"`
	Result  any             `json:"result,omitempty"`
	Error   *rpcError       `json:"error,omitempty"`
}

type Server struct {
	bridge   *Bridge
	token    string
	http     *http.Server
	listener net.Listener
}

func NewServer(bridge *Bridge, token string) *Server {
	return &Server{bridge: bridge, token: token}
}

func (s *Server) Start(port int) (int, error) {
	listener, err := net.Listen("tcp", fmt.Sprintf("%s:%d", loopbackAddress, port))
	if err != nil {
		return 0, err
	}
	s.listener = listener
	mux := http.NewServeMux()
	mux.HandleFunc("/mcp", s.handle)
	s.http = &http.Server{Handler: mux, ReadHeaderTimeout: 10 * time.Second}
	go func() { _ = s.http.Serve(listener) }()
	return listener.Addr().(*net.TCPAddr).Port, nil
}

func (s *Server) Stop() {
	if s.http != nil {
		ctx, cancel := context.WithTimeout(context.Background(), time.Second)
		defer cancel()
		_ = s.http.Shutdown(ctx)
		s.http = nil
	}
}

func loopbackHost(host string) bool {
	name, _, err := net.SplitHostPort(host)
	if err != nil {
		name = host
	}
	return name == loopbackAddress || name == "localhost" || name == "[::1]" || name == "::1"
}

func (s *Server) allowed(r *http.Request) bool {
	if !loopbackHost(r.Host) {
		return false
	}
	if origin := r.Header.Get("Origin"); origin != "" {
		host := strings.TrimPrefix(strings.TrimPrefix(origin, "http://"), "https://")
		if !loopbackHost(host) {
			return false
		}
	}
	given := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")
	return subtle.ConstantTimeCompare([]byte(given), []byte(s.token)) == 1
}

func reply(w http.ResponseWriter, id json.RawMessage, result any, failure *rpcError) {
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(rpcResponse{JSONRPC: "2.0", ID: id, Result: result, Error: failure})
}

func (s *Server) handle(w http.ResponseWriter, r *http.Request) {
	if !s.allowed(r) {
		http.Error(w, "forbidden", http.StatusForbidden)
		return
	}
	if r.Method != http.MethodPost {
		w.Header().Set("Allow", http.MethodPost)
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var request rpcRequest
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, maxBodyBytes)).Decode(&request); err != nil {
		reply(w, nil, nil, &rpcError{Code: codeParse, Message: "invalid JSON"})
		return
	}
	if len(request.ID) == 0 {
		w.WriteHeader(http.StatusAccepted)
		return
	}

	switch request.Method {
	case "initialize":
		s.initialize(w, request)
	case "ping":
		reply(w, request.ID, map[string]any{}, nil)
	case "tools/list":
		s.list(w, request)
	case "tools/call":
		s.call(r.Context(), w, request)
	default:
		reply(w, request.ID, nil, &rpcError{Code: codeMethod, Message: "method not found"})
	}
}

func (s *Server) initialize(w http.ResponseWriter, request rpcRequest) {
	var params struct {
		ProtocolVersion string `json:"protocolVersion"`
		ClientInfo      struct {
			Name string `json:"name"`
		} `json:"clientInfo"`
	}
	_ = json.Unmarshal(request.Params, &params)

	version := latestProtocol
	for _, supported := range supportedProtocols {
		if supported == params.ProtocolVersion {
			version = supported
		}
	}
	name := strings.TrimSpace(params.ClientInfo.Name)
	if name == "" {
		name = "MCP client"
	}
	s.bridge.Hello(name)

	reply(w, request.ID, map[string]any{
		"protocolVersion": version,
		"capabilities":    map[string]any{"tools": map[string]any{"listChanged": false}},
		"serverInfo":      map[string]any{"name": serverName, "version": contract.HostVersion},
		"instructions":    instructions,
	}, nil)
}

func (s *Server) list(w http.ResponseWriter, request rpcRequest) {
	tools := []map[string]any{}
	for _, tool := range s.bridge.Tools() {
		tools = append(tools, map[string]any{"name": tool.Name, "description": tool.Description, "inputSchema": tool.Schema})
	}
	reply(w, request.ID, map[string]any{"tools": tools}, nil)
}

func textResult(text string, failed bool) map[string]any {
	return map[string]any{"content": []map[string]any{{"type": "text", "text": text}}, "isError": failed}
}

func (s *Server) call(ctx context.Context, w http.ResponseWriter, request rpcRequest) {
	var params struct {
		Name      string          `json:"name"`
		Arguments json.RawMessage `json:"arguments"`
	}
	if err := json.Unmarshal(request.Params, &params); err != nil || params.Name == "" {
		reply(w, request.ID, nil, &rpcError{Code: codeParams, Message: "name is required"})
		return
	}
	if len(params.Arguments) == 0 {
		params.Arguments = json.RawMessage("{}")
	}

	ctx, cancel := context.WithTimeout(ctx, callTimeout)
	defer cancel()

	result, err := s.bridge.Call(ctx, params.Name, params.Arguments)
	if err != nil {
		message := err.Error()
		if errors.Is(err, context.DeadlineExceeded) {
			message = "the Nowly extension did not answer in time"
		}
		reply(w, request.ID, textResult(message, true), nil)
		return
	}
	if !result.OK {
		reply(w, request.ID, textResult(result.Error, true), nil)
		return
	}

	text := result.Summary
	if len(result.Data) > 0 && string(result.Data) != "null" {
		text += "\n" + string(result.Data)
	}
	outcome := textResult(text, false)
	if result.Image != "" {
		outcome["content"] = append(outcome["content"].([]map[string]any), map[string]any{"type": "image", "data": result.Image, "mimeType": "image/jpeg"})
	}
	reply(w, request.ID, outcome, nil)
}
