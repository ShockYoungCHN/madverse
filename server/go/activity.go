package main

import (
	"encoding/json"
	"time"
)

// Match src/presence.js. Zero clears a prop, 12 snack kinds have 256
// bite counts each, and three dances have a 14-bit change token each.
const (
	snackLimit    = 12 * 256
	activityLimit = snackLimit + 3*16384
	danceDuration = 4800 * time.Millisecond
)

func activityCeiling(frame []int) uint16 {
	if frame[5] != 0 || frame[12] != 0 {
		return 0
	}
	x, z := frame[6], frame[7]
	if max(x, -x)+max(z, -z) > 5 {
		return snackLimit
	}
	return activityLimit
}

func (w *world) handleActivity(p *player, data []byte, now time.Time) bool {
	var msg map[string]json.RawMessage
	if json.Unmarshal(data, &msg) != nil || msg["activity"] == nil {
		return false
	}
	var code *uint16
	if len(msg) != 1 || json.Unmarshal(msg["activity"], &code) != nil || code == nil {
		return true
	}
	w.mu.Lock()
	defer w.mu.Unlock()
	if _, active := w.players[p]; !active || p.seq == 0 || *code > p.allowed || *code == p.activity {
		return true
	}
	p.activity = *code
	if p.activity > snackLimit {
		p.danceUntil = now.Add(danceDuration)
	}
	return true
}
