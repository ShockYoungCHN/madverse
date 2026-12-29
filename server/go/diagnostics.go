package main

import (
	"errors"
	"log/slog"
	"net/http"
	"os"
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

// A check must still finish if the simulation is stuck holding world.mu.
// Only completed broadcasts count, including ticks with an empty campus.
const stallAfter = 5 * time.Second

type diagnostics struct {
	mu                sync.Mutex
	lastTick          time.Time
	maxGap            time.Duration
	online, connected int
	events            map[string]int
}

func (d *diagnostics) tick(now time.Time, online int) {
	d.mu.Lock()
	if !d.lastTick.IsZero() {
		d.maxGap = max(d.maxGap, now.Sub(d.lastTick))
	}
	d.lastTick, d.online = now, online
	d.mu.Unlock()
}

func (d *diagnostics) healthy() bool {
	d.mu.Lock()
	defer d.mu.Unlock()
	return time.Since(d.lastTick) < stallAfter
}

// Keys come from fixed server-side reasons only. Never log raw socket
// errors: they can include remote addresses or client-supplied close text.
func (d *diagnostics) record(event string, delta int) {
	d.mu.Lock()
	defer d.mu.Unlock()
	if d.events == nil {
		d.events = make(map[string]int)
	}
	d.events[event]++
	d.connected += delta
}

func (d *diagnostics) reject(reason string) {
	d.record("reject_"+reason, 0)
	slog.Debug("world_reject", "reason", reason)
}

func (d *diagnostics) report() {
	d.mu.Lock()
	events, connected, online := d.events, d.connected, d.online
	age := time.Since(d.lastTick)
	maxGap := max(d.maxGap, age)
	d.events, d.maxGap = nil, 0
	d.mu.Unlock()

	if age >= stallAfter {
		slog.Warn("world_stalled", "tick_age_ms", age.Milliseconds(), "connected", connected, "events", events)
	} else if connected > 0 || len(events) > 0 {
		slog.Info("world_summary", "connected", connected, "online", online, "max_tick_gap_ms", maxGap.Milliseconds(), "events", events)
	}
}

func readReason(err error) string {
	switch {
	case websocket.IsCloseError(err, websocket.CloseNormalClosure, websocket.CloseGoingAway, websocket.CloseNoStatusReceived):
		return "client_close"
	case errors.Is(err, websocket.ErrReadLimit):
		return "message_too_large"
	case os.IsTimeout(err):
		return "read_timeout"
	case websocket.IsCloseError(err, websocket.CloseAbnormalClosure):
		return "connection_lost"
	default:
		return "read_error"
	}
}

// The scratch image has no shell or curl. Probe the same 204 as the game.
func probe(port string) bool {
	client := http.Client{
		Timeout:       2 * time.Second,
		CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
	}
	res, err := client.Get("http://127.0.0.1:" + port + "/healthz")
	if err != nil {
		return false
	}
	defer res.Body.Close()
	return res.StatusCode == http.StatusNoContent
}
