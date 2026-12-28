// Local test harness: the real plugin, scheduler and AI, with no database or production calls.
package main

import (
	"context"
	"encoding/json"
	"fmt"
	"net"
	"net/http"
	"os"
	"sync"
	"time"

	"github.com/gorilla/websocket"
	"github.com/nciyuan9264/game-platform/internal/contracts"
	"github.com/nciyuan9264/game-platform/internal/game"
	"github.com/nciyuan9264/game-platform/internal/plugins/cantstop"
)

const human = "preview-player"

func main() {
	addr := os.Getenv("CANTSTOP_PREVIEW_ADDR")
	if addr == "" {
		addr = "127.0.0.1:0"
	}
	host, _, err := net.SplitHostPort(addr)
	if err != nil || host != "127.0.0.1" {
		panic("preview must bind to localhost")
	}
	listener, err := net.Listen("tcp", addr)
	if err != nil {
		panic(err)
	}
	mux := http.NewServeMux()
	mux.HandleFunc("/ws", serve)
	fmt.Printf("CANTSTOP_PREVIEW_WS=ws://%s/ws\n", listener.Addr())
	if err = http.Serve(listener, mux); err != nil {
		panic(err)
	}
}

func serve(w http.ResponseWriter, request *http.Request) {
	conn, err := (&websocket.Upgrader{CheckOrigin: func(*http.Request) bool { return true }}).Upgrade(w, request, nil)
	if err != nil {
		return
	}
	defer conn.Close()
	ctx, cancel := context.WithCancel(request.Context())
	defer cancel()
	p := cantstop.Definition()
	var state game.State
	for seed := uint64(1); seed < 100; seed++ {
		state, err = p.Engine.InitRoom(ctx, game.RoomConfig{RoomID: "PREVIEW-CANTSTOP", GameType: "cantstop", OwnerPlayerID: human, OwnerUserID: human, MaxPlayers: 4, RandomSeed: seed})
		if err != nil {
			return
		}
		for _, setup := range []struct {
			kind    string
			payload any
		}{{"connect", nil}, {"match_add_ai", map[string]any{"seatIndex": 1}}, {"match_begin", nil}, {"game_ready", nil}} {
			_, _ = p.Engine.ApplyCommand(ctx, state, contracts.RoomCommand{RoomID: "PREVIEW-CANTSTOP", MatchID: "preview-cantstop-r1", PlayerID: human, UserID: human, Type: setup.kind, Payload: setup.payload, SentAt: time.Now().UTC()})
		}
		if state.(*cantstop.State).CurrentPlayer == human && state.(*cantstop.State).Status == cantstop.StatusRoll {
			break
		}
	}
	var mu sync.Mutex
	seq := int64(1)
	apply := func(id, kind string, payload any) (game.ApplyResult, error) {
		return p.Engine.ApplyCommand(ctx, state, contracts.RoomCommand{RoomID: "PREVIEW-CANTSTOP", MatchID: "preview-cantstop-r1", PlayerID: id, UserID: id, Type: kind, Payload: payload, SentAt: time.Now().UTC()})
	}
	send := func() error {
		view, e := p.Engine.BuildPlayerView(ctx, state, game.ViewRequest{RoomID: "PREVIEW-CANTSTOP", PlayerID: human, MatchID: "preview-cantstop-r1", Seq: seq, PlayerProfiles: map[string]game.PlayerProfile{human: {DisplayName: "预览玩家"}}})
		if e != nil {
			return e
		}
		return conn.WriteJSON(map[string]any{"schemaVersion": 2, "type": "ROOM_SYNC", "roomID": "PREVIEW-CANTSTOP", "matchID": "preview-cantstop-r1", "seq": seq, "view": map[string]any{"cantstop": view}})
	}
	if send() != nil {
		return
	}
	var queue func([]game.AIRequest)
	queue = func(requests []game.AIRequest) {
		for _, req := range requests {
			req := req
			time.AfterFunc(req.Delay, func() {
				if ctx.Err() != nil {
					return
				}
				mu.Lock()
				defer mu.Unlock()
				command, e := p.AI.Decide(ctx, req)
				if e != nil {
					return
				}
				out, e := apply(command.PlayerID, command.Type, command.Payload)
				if e == nil {
					seq++
					if send() != nil {
						cancel()
						return
					}
					queue(out.AIRequests)
				}
			})
		}
	}
	go func() {
		ticker := time.NewTicker(100 * time.Millisecond)
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case now := <-ticker.C:
				mu.Lock()
				scheduled, _ := p.Scheduler.PendingCommands(ctx, state)
				for _, command := range scheduled {
					if !now.Before(command.ExecuteAt) {
						out, e := apply(command.PlayerID, command.Type, command.Payload)
						if e == nil {
							seq++
							if send() != nil {
								cancel()
							}
							queue(out.AIRequests)
						}
					}
				}
				mu.Unlock()
			}
		}
	}()
	variants := map[string]string{"game_roll_dice": "rollDice", "game_advance": "advance", "game_bank": "bank", "game_next_turn": "nextTurn"}
	for {
		var command struct {
			Type      string                                `json:"type"`
			CommandID string                                `json:"commandID"`
			Payload   map[string]map[string]json.RawMessage `json:"payload"`
		}
		if conn.ReadJSON(&command) != nil {
			return
		}
		mu.Lock()
		var payload any
		if raw := command.Payload["cantstop"][variants[command.Type]]; len(raw) > 0 {
			_ = json.Unmarshal(raw, &payload)
		}
		out, e := apply(human, command.Type, payload)
		if e == nil {
			seq++
		}
		message := ""
		if e != nil {
			message = e.Error()
		}
		_ = conn.WriteJSON(map[string]any{"schemaVersion": 2, "type": "COMMAND_RESULT", "roomID": "PREVIEW-CANTSTOP", "matchID": "preview-cantstop-r1", "seq": seq, "commandID": command.CommandID, "accepted": e == nil, "message": message})
		if e == nil {
			_ = send()
			queue(out.AIRequests)
		}
		mu.Unlock()
	}
}
