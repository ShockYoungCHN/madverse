package main

import (
	"strings"
	"testing"
	"time"
)

func TestChatText(t *testing.T) {
	for _, bad := range []string{
		`{"chat": ""}`, `{"chat":"   "}`, `{"chat":false}`, `{"chat":null}`, `{"Chat":"test"}`,
		`{"chat":"ok","from":4}`, `{"chat":"ok"}{}`, `{"chat":"a\nb"}`, `{"chat":"a\u0000b"}`,
		`{"chat":"a\u2028b"}`, `{"chat":"a\u2029b"}`, `{"chat":"a\u202eb"}`, `{"chat":"a\u2066b"}`,
		`{"chat":"` + strings.Repeat("🌊", 161) + `"}`, `{"chat":"` + "\xff" + `"}`,
	} {
		if chatText([]byte(bad)) != "" {
			t.Errorf("accepted %q", bad)
		}
	}
}

func TestChatLimits(t *testing.T) {
	w := &world{players: make(map[*player]struct{})}
	now := time.Now()
	var senders []*player
	for i := range 11 {
		p := w.join(12)
		w.move(p, pose(1, 0, 0, i))
		senders = append(senders, p)
	}
	waiting := w.join(12)
	say := func(p *player, offset time.Duration) {
		w.chat(p, []byte(`{"chat":"hi"}`), now.Add(offset))
	}
	for _, p := range senders {
		say(p, 0)
	}
	a, b := senders[0], senders[10]
	if len(a.chat) != 10 || len(b.chat) != 11 || len(waiting.chat) != 0 {
		t.Fatal("global limit, sender-only errors or pre-join filtering failed")
	}
	for range 10 {
		<-b.chat
	}
	if string(<-b.chat) != `{"chatError":"rate"}` {
		t.Fatal("eleventh message must be throttled")
	}
	say(a, time.Second)
	say(b, time.Second)
	say(a, 2*time.Second)
	if len(b.chat) != 2 || len(a.chat) != 13 {
		t.Fatal("expected global recovery after 1s and sender recovery after 2s")
	}
	w.leave(a)
	say(a, 4*time.Second)
	if len(b.chat) != 2 {
		t.Fatal("departed player still broadcasting")
	}
	// Leave some chat inboxes full. Movement must continue to reach them.
	for i := range 20 {
		say(b, time.Duration(4+i*2)*time.Second)
	}
	w.broadcast(now)
	if len(b.chat) != cap(b.chat) {
		t.Fatal("expected a full inbox")
	}
	checkView(t, b, 10)
}
