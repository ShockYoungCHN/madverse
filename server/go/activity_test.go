package main

import (
	"encoding/json"
	"testing"
	"time"
)

func TestActivityInput(t *testing.T) {
	w := &world{players: make(map[*player]struct{})}
	p := w.join(1)
	now := time.Now()
	set := func(text string, want uint16) {
		t.Helper()
		if !w.handleActivity(p, []byte(text), now) || p.activity != want {
			t.Fatalf("input %s, got %d want %d", text, p.activity, want)
		}
	}
	const dance = `{"activity":52224}`
	set(dance, 0)
	w.move(p, pose(1, 0, 0, 0))
	set(dance, 52224)
	for _, bad := range []string{`null`, `-1`, `1.2`, `65536`, `52225`, `"1"`, `[]`, `0,"extra":3`} {
		set(`{"activity":`+bad+`}`, 52224)
	}
	if w.handleActivity(p, []byte(`{"chat":"Hello"}`), now) || len(p.chat) > 0 {
		t.Fatal("activity changed chat")
	}
	step := pose(2, 100, 0, 0)
	step[6], step[7] = -4, 2
	w.move(p, step)
	set(dance, 0)
	set(`{"activity":3072}`, 3072)
	step[0], step[5] = 3, 1
	w.move(p, step)
	set(`{"activity":1}`, 0)
	step[0], step[5], step[12] = 4, 0, 2
	w.move(p, append(step, 0, 0, 0, 0, 0))
	set(`{"activity":1}`, 0)
	w.move(p, pose(5, 0, 0, 0))
	set(`{"activity":1}`, 1)
	set(`{"activity":0}`, 0)
	w.leave(p)
	set(dance, 0)
}

func TestActivityDelivery(t *testing.T) {
	w := &world{players: make(map[*player]struct{})}
	a, b := w.join(2), w.join(2)
	w.move(a, pose(1, 0, 0, 0))
	w.move(b, pose(1, 100, 0, 0))
	now := time.Now()
	want := func(p *player, expected string) {
		t.Helper()
		packet := queuedPacket(t, p.out)
		var data struct{ Activities json.RawMessage }
		if json.Unmarshal(packet, &data) != nil || string(data.Activities) != expected {
			t.Fatalf("want activities %q in %s", expected, packet)
		}
	}
	w.broadcast(now)
	want(a, "{}")
	want(b, "{}")
	w.handleActivity(b, []byte(`{"activity":1025}`), now)
	w.broadcast(now)
	// Keep the receiver backed up while the bite count changes.
	w.handleActivity(b, []byte(`{"activity":1026}`), now)
	w.broadcast(now)
	want(a, `{"2":1025}`)
	w.broadcast(now)
	want(a, `{"2":1026}`)
	w.broadcast(now.Add(tick))
	if len(a.out) != 0 || len(b.out) != 0 || b.seq != 1 {
		t.Fatal("idle or echo traffic")
	}
	w.move(b, pose(2, radius+1, 0, 0))
	w.broadcast(now)
	want(a, "")
	w.move(b, pose(3, 100, 0, 0))
	w.broadcast(now)
	want(a, `{"2":1026}`)
	const dance = `{"activity":3073}`
	w.handleActivity(b, []byte(dance), now)
	w.broadcast(now)
	want(a, `{"2":3073}`)
	w.handleActivity(b, []byte(dance), now.Add(time.Second))
	w.broadcast(now.Add(danceDuration - time.Millisecond))
	if len(a.out) != 0 {
		t.Fatal("early expiry or duplicate")
	}
	w.broadcast(now.Add(danceDuration))
	want(a, `{"2":0}`)
}
