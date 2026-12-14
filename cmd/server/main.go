package main

import (
	"context"
	"log"
	"os"

	"github.com/demiurgos-hub/golem-engine/golem"
	"github.com/demiurgos-hub/golem-engine/golem/host"
	"golem-sample-threlte/internal/generated"
	"golem-sample-threlte/internal/station"
)

func main() {
	const addr = "127.0.0.1:8112"
	httpAddr := os.Getenv("GOLEM_HTTP_ADDR")
	if httpAddr == "" {
		httpAddr = addr
	}
	cfg, opts := host.LocalDevelopment(golem.ServerConfig{Addr: addr, TickRate: 20, Transport: golem.TransportWebTransport}, generated.HostOptions{Name: "Sky Foundry", HTTPAddr: httpAddr, AssetsDir: "web/dist"})
	if os.Getenv("GOLEM_SNAPSHOT_DIR") != "" {
		log.Fatal("Sky Foundry is ephemeral. Unset GOLEM_SNAPSHOT_DIR.")
	}
	_, runtime := generated.NewServer(cfg)
	opts.AfterRestore = func(bool) error {
		_, err := station.Open(runtime, cfg.TickRate)
		if err == nil {
			log.Printf("Sky Foundry • http://%s", httpAddr)
		}
		return err
	}
	if err := runtime.Host(context.Background(), opts); err != nil {
		log.Fatal(err)
	}
}
