FROM golang:1.26-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY *.go ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /world .

FROM scratch
COPY --from=build /usr/local/go/LICENSE /licenses/go.txt
COPY --from=build /go/pkg/mod/github.com/gorilla/websocket@*/LICENSE /licenses/websocket.txt
COPY --from=build /world /world
USER 65532:65532
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 CMD ["/world", "healthcheck"]
ENTRYPOINT ["/world"]
