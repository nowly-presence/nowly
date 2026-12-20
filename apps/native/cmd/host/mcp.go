package main

import (
	"nowly.client/native/internal/contract"
	"nowly.client/native/internal/logging"
	"nowly.client/native/internal/mcp"
	nativeprotocol "nowly.client/native/internal/native"
)

type aiHost struct {
	protocol *nativeprotocol.Protocol
	logger   *logging.Logger
	bridge   *mcp.Bridge
	server   *mcp.Server
}

func (a *aiHost) state(running bool, port int, problem string) {
	_ = a.protocol.Write(contract.NativeResponse{
		Type: contract.ResponseAIState,
		AI:   &contract.AIEvent{Running: running, Port: port, Error: problem},
	})
}

func (a *aiHost) stop() {
	if a.server != nil {
		a.server.Stop()
		a.server = nil
	}
	a.bridge.Close()
}

func (a *aiHost) handle(message contract.NativeMessage) {
	command := message.AI
	if command == nil {
		_ = a.protocol.Write(contract.Error("ai payload missing"))
		return
	}

	switch message.Type {
	case contract.MessageAIStart:
		a.stop()
		if command.Token == "" {
			a.state(false, 0, "token missing")
			return
		}
		server := mcp.NewServer(a.bridge, command.Token)
		port, err := server.Start(command.Port)
		if err != nil {
			a.logger.Printf("ai: cannot listen on port %d: %v", command.Port, err)
			a.state(false, 0, err.Error())
			return
		}
		a.server = server
		a.logger.Printf("ai: MCP server listening on 127.0.0.1:%d", port)
		a.state(true, port, "")
	case contract.MessageAIStop:
		a.stop()
		a.state(false, 0, "")
	case contract.MessageAICatalog:
		if err := a.bridge.SetTools(command.Tools); err != nil {
			a.logger.Printf("ai: %v", err)
		}
	case contract.MessageAIScopes:
		a.bridge.SetScopes(command.Scopes)
	case contract.MessageAIResult:
		a.bridge.Resolve(*command)
	}
}
