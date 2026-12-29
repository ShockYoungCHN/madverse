package main

import (
	"encoding/json"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"
)

func chatText(data []byte) string {
	var message map[string]string
	if !utf8.Valid(data) || json.Unmarshal(data, &message) != nil || len(message) != 1 {
		return ""
	}
	text := message["chat"]
	for _, r := range text {
		if unicode.IsControl(r) || unicode.Is(unicode.Bidi_Control, r) || r == '\u2028' || r == '\u2029' {
			return ""
		}
	}
	text = strings.TrimSpace(text)
	if utf8.RuneCountInString(text) > 160 {
		return ""
	}
	return text
}

// A slow reader may miss messages. Never block the world or keep history.
func (p *player) queueChat(data []byte) {
	select {
	case p.chat <- data:
	default:
	}
}

func (w *world) chat(p *player, data []byte, now time.Time) {
	text := chatText(data)
	w.mu.Lock()
	defer w.mu.Unlock()
	if _, active := w.players[p]; !active {
		return
	}
	if p.seq == 0 || text == "" {
		p.queueChat([]byte(`{"chatError":"invalid"}`))
		return
	}
	if now.Before(p.nextChat) || now.Before(w.chatWindow[0]) {
		p.queueChat([]byte(`{"chatError":"rate"}`))
		return
	}
	p.nextChat = now.Add(2 * time.Second)
	copy(w.chatWindow[:], w.chatWindow[1:])
	w.chatWindow[len(w.chatWindow)-1] = now.Add(time.Second)
	// Chat spans the campus, including people outside the nearby list.
	var name string
	if p.profile != nil {
		name = p.profile.Name
	}
	message, _ := json.Marshal(struct {
		From int    `json:"from"`
		Chat string `json:"chat"`
		Name string `json:"name,omitempty"`
	}{p.id, text, name})
	for q := range w.players {
		if q.seq != 0 {
			q.queueChat(message)
		}
	}
}
