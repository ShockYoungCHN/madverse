package main

import (
	"bytes"
	"encoding/json"
	"io"
	"log/slog"
	"net"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/gorilla/websocket"
)

func TestWorldHealth(t *testing.T) {
	w := &world{players: make(map[*player]struct{})}
	s := httptest.NewServer(w.handler(1, "https://game.example"))
	defer s.Close()
	_, port, err := net.SplitHostPort(s.Listener.Addr().String())
	if err != nil {
		t.Fatal(err)
	}
	client := &http.Client{Timeout: 2 * time.Second}
	check := func(healthy bool) {
		t.Helper()
		for path, want := range map[string]int{"/healthz": 204, "/health": 200} {
			if !healthy {
				want = 503
			}
			req, _ := http.NewRequest(http.MethodGet, s.URL+path, nil)
			req.Header.Set("Origin", "https://game.example")
			res, err := client.Do(req)
			if err != nil {
				t.Fatal(err)
			}
			body, err := io.ReadAll(res.Body)
			res.Body.Close()
			wantBody := map[int]string{200: `{"status":"ok"}`, 204: "", 503: `{"status":"unavailable"}`}
			if err != nil || string(body) != wantBody[want] || (want != 204 && res.Header.Get("Content-Type") != "application/json") {
				t.Fatalf("%s expected %q, got %q (%v)", path, wantBody[want], body, err)
			}
			if res.StatusCode != want || res.Header.Get("Cache-Control") != "no-store" || res.Header.Get("Access-Control-Allow-Origin") != "https://game.example" {
				t.Fatalf("%s expected %d, got %d %v", path, want, res.StatusCode, res.Header)
			}
		}
		if probe(port) != healthy {
			t.Errorf("Docker probe disagrees with HTTP, want healthy=%v", healthy)
		}
	}
	check(false) // No broadcast has completed.
	w.broadcast(time.Now())
	check(true) // Empty campus
	if w.join(1) == nil {
		t.Fatal("health consumed a slot")
	}
	w.broadcast(time.Now())
	check(true) // Full campus
	w.diag.tick(time.Now().Add(-stallAfter), 0)
	func() {
		w.mu.Lock()
		defer w.mu.Unlock()
		check(false) // Must answer while the simulation lock is held.
	}()
	w.broadcast(time.Now())
	check(true)
}

func TestReadReason(t *testing.T) {
	for err, want := range map[error]string{
		&websocket.CloseError{Code: websocket.CloseNormalClosure, Text: "private close text"}: "client_close",
		&websocket.CloseError{Code: websocket.CloseAbnormalClosure}:                           "connection_lost",
		websocket.ErrReadLimit:                                "message_too_large",
		&net.OpError{Op: "read", Err: os.ErrDeadlineExceeded}: "read_timeout",
		net.ErrClosed: "read_error",
	} {
		if got := readReason(err); got != want {
			t.Errorf("got %q, want %q", got, want)
		}
	}
}

func TestWorldSummary(t *testing.T) {
	var out bytes.Buffer
	prev := slog.Default()
	defer slog.SetDefault(prev)
	slog.SetDefault(slog.New(slog.NewJSONHandler(&out, nil)))
	var d diagnostics
	d.tick(time.Now().Add(-550*time.Millisecond), 0)
	d.tick(time.Now(), 0)
	d.reject("origin")
	d.reject("origin")
	d.reject("full")
	d.report()
	d.report()
	var entry struct {
		Msg    string
		Events map[string]int
		MaxGap int64 `json:"max_tick_gap_ms"`
	}
	if err := json.Unmarshal(out.Bytes(), &entry); err != nil || entry.Msg != "world_summary" || entry.MaxGap < 550 || entry.Events["reject_origin"] != 2 || entry.Events["reject_full"] != 1 {
		t.Fatalf("expected one aggregate summary, got %s", out.String())
	}
	out.Reset()
	d.tick(time.Now().Add(-stallAfter), 0)
	d.report()
	if !strings.Contains(out.String(), "world_stalled") {
		t.Fatal("missing stall warning")
	}
}

func TestSessionLogs(t *testing.T) {
	var out bytes.Buffer
	prev := slog.Default()
	defer slog.SetDefault(prev)
	slog.SetDefault(slog.New(slog.NewJSONHandler(&out, &slog.HandlerOptions{Level: slog.LevelDebug})))
	w := &world{players: make(map[*player]struct{})}
	const origin = "https://private.example"
	handler := w.handler(1, origin)
	done := make(chan struct{})
	s := httptest.NewServer(http.HandlerFunc(func(rw http.ResponseWriter, r *http.Request) {
		defer close(done)
		handler.ServeHTTP(rw, r)
	}))
	defer s.Close()
	url := "ws" + strings.TrimPrefix(s.URL, "http") + path
	c, _, err := websocket.DefaultDialer.Dial(url, http.Header{"Origin": {origin}})
	if err != nil {
		t.Fatal(err)
	}
	defer c.Close()
	if err := c.WriteJSON(pose(1, 111223, -111224, 0)); err != nil {
		t.Fatal(err)
	}
	if err := c.WriteMessage(websocket.TextMessage, []byte(`{"profile":{"name":"Private Name","character":"m11"}}`)); err != nil {
		t.Fatal(err)
	}
	if err := c.WriteJSON(map[string]string{"chat": "private message"}); err != nil {
		t.Fatal(err)
	}
	bye := websocket.FormatCloseMessage(websocket.CloseNormalClosure, "private reason")
	if err := c.WriteControl(websocket.CloseMessage, bye, time.Now().Add(time.Second)); err != nil {
		t.Fatal(err)
	}
	select {
	case <-done:
	case <-time.After(3 * time.Second):
		t.Fatal("handler failed to finish")
	}
	logs := json.NewDecoder(&out)
	for _, event := range []string{"world_join", "world_leave"} {
		var row map[string]any
		if err := logs.Decode(&row); err != nil {
			t.Fatal(err)
		}
		if row["msg"] != event || row["level"] != "DEBUG" || row["session"] != float64(1) {
			t.Fatalf("unexpected session record %v", row)
		}
		if event == "world_leave" {
			if _, ok := row["duration_ms"].(float64); !ok || row["reason"] != "client_close" {
				t.Fatalf("unexpected leave details %v", row)
			}
			delete(row, "duration_ms")
			delete(row, "reason")
		}
		if len(row) != 4 || row["time"] == nil {
			t.Fatalf("unexpected session log fields %v", row)
		}
	}
	if err := logs.Decode(new(any)); err != io.EOF {
		t.Fatal("unexpected extra log record")
	}
}
