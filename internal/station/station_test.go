package station

import (
	"context"
	"math"
	"testing"
	"time"

	"github.com/demiurgos-hub/golem-engine/golem"
	p "github.com/demiurgos-hub/golem-engine/golem/physics3d"
	gen "golem-sample-threlte/internal/generated"
)

// A tick barrier gives assertions exclusive access between real physics frames.
type advance func(int)

func simulate(t *testing.T, run func(*testing.T, *Station, *pilot, advance)) {
	t.Helper()
	s, rt := gen.NewServer(golem.ServerConfig{TickRate: 20})
	f, err := Open(rt, 20)
	if err != nil {
		t.Fatal(err)
	}
	if err = f.join(&golem.Session{ID: 99}); err != nil {
		t.Fatal(err)
	}
	ctx, cancel := context.WithTimeout(t.Context(), 45*time.Second)
	parked, next, done := make(chan struct{}), make(chan struct{}), make(chan error, 1)
	s.OnTickEnd(func(uint64, time.Duration) {
		select {
		case parked <- struct{}{}:
		case <-ctx.Done():
			return
		}
		select {
		case <-next:
		case <-ctx.Done():
		}
	})
	go func() { done <- s.Run(ctx); close(done) }()
	defer func() { cancel(); <-done }()
	wait := func() {
		select {
		case <-parked:
		case err := <-done:
			t.Fatalf("server exited: %v", err)
		case <-ctx.Done():
			t.Fatal(ctx.Err())
		}
	}
	frames := func(n int) {
		for range n {
			select {
			case next <- struct{}{}:
			case <-ctx.Done():
				t.Fatal(ctx.Err())
			}
			wait()
		}
	}
	wait()
	frames(10)
	run(t, f, f.players[99], frames)
}

func near(t *testing.T, actual, expected, tol float32) {
	t.Helper()
	if !p.Finite(actual) || math.Abs(float64(actual-expected)) > float64(tol) {
		t.Fatalf("got %.4f, expected %.4f ±%.3f", actual, expected, tol)
	}
}

func ride(t *testing.T, f *Station, pl *pilot, frames advance) {
	a := pl.avatar
	if ok, _ := f.requestLift(a, "upper"); ok {
		t.Fatal("remote switch")
	}
	if ok, reason := f.requestLift(a, "car"); !ok {
		t.Fatal(reason)
	}
	if ok, _ := f.requestLift(a, "car"); ok {
		t.Fatal("conflicting ride")
	}
	if f.recall() {
		t.Fatal("recall while in transit")
	}
	for i := 0; i < 9; i++ {
		frames(10)
		_, y, _ := a.Position3D()
		_, by, _ := f.parcel.Position3D()
		near(t, y, f.height()+.7, .04)
		near(t, by, f.height()+.36, .04)
	}
	near(t, f.height(), 2.5, .002)
	if f.lift.Phase() != "Upper" {
		t.Fatal(f.lift.Phase())
	}
}

func TestRideAndReturn(t *testing.T) {
	simulate(t, func(t *testing.T, f *Station, pl *pilot, frames advance) {
		ride(t, f, pl, frames)
		before := f.world.Metrics()
		for i := 1; i <= 2; i++ {
			if ok, msg := f.nudge(pl.avatar); !ok {
				t.Fatal(msg)
			}
			frames(90)
			if !f.lift.Occupied() || f.entries != i {
				t.Fatalf("arrival %d, entries %d", i, f.entries)
			}
			checkCatch(t, f)
			if i == 1 {
				at := p.Identity()
				at.Position = f.plan.Cradle.vec()
				at.Position.Y = f.height() + .72
				if err := f.Server.TeleportPhysics(pl.avatar.EntityID(), at); err != nil {
					t.Fatal(err)
				}
				if f.recall() {
					t.Fatal("recall into occupied cradle")
				}
				if !f.recover(pl) {
					t.Fatal("recover from cradle")
				}
			}
			if !f.recall() {
				t.Fatal("recall")
			}
			frames(6)
			if f.lift.Occupied() {
				t.Fatal("stale sensor")
			}
		}
		if !f.recover(pl) {
			t.Fatal("recover")
		}
		frames(10)
		after := f.world.Metrics()
		if before.Bodies != after.Bodies || before.Colliders != after.Colliders {
			t.Fatal("leaked bodies")
		}
		if ok, reason := f.requestLift(pl.avatar, "car"); !ok {
			t.Fatal(reason)
		}
		frames(95)
		near(t, f.height(), 0, .002)
		_, y, _ := pl.avatar.Position3D()
		near(t, y, .7, .04)
	})
}

func TestPush(t *testing.T) {
	simulate(t, func(t *testing.T, f *Station, pl *pilot, frames advance) {
		ride(t, f, pl, frames)
		// Hold screen-right for one second. No impulse command yet.
		for i := 0; i < 5; i++ {
			f.move(99, pl.avatar, &gen.MoveCommand{Dx: .970137, Dz: -.242556})
			frames(4)
		}
		x, _, _ := pl.avatar.Position3D()
		bx, _, _ := f.parcel.Position3D()
		if bx < 2.1 || x < 1.92 {
			t.Fatal("blocked at seam")
		}
		frames(30)
		x, _, _ = pl.avatar.Position3D()
		if x > 4 {
			t.Fatal("stale input")
		}
		if ok, reason := f.nudge(pl.avatar); !ok {
			t.Fatal(reason)
		}
		frames(95)
		if !f.lift.Occupied() || f.entries != 1 {
			t.Fatal("push from landing missed catch", f.entries)
		}
		checkCatch(t, f)
	})
}

func checkCatch(t *testing.T, f *Station) {
	t.Helper()
	state, err := f.world.Body(f.cargo)
	if err != nil {
		t.Fatal(err)
	}
	t.Logf("case at %+v, speed %.3f m/s", state.Pose.Position, state.LinearVelocity.Length())
	if state.Pose.Position.X < 7.1 || state.LinearVelocity.Length() > .1 {
		t.Fatal("case did not settle by stop")
	}
}

func TestCatwalk(t *testing.T) {
	simulate(t, func(t *testing.T, f *Station, pl *pilot, frames advance) {
		at := p.Identity()
		at.Position = p.Vec3{X: -5.28, Y: .72, Z: -3.3}
		if err := f.Server.TeleportPhysics(pl.avatar.EntityID(), at); err != nil {
			t.Fatal(err)
		}
		for _, dir := range []float32{1, -1} {
			for i := 0; i < 23; i++ {
				f.move(99, pl.avatar, &gen.MoveCommand{Dx: dir})
				frames(3)
				x, _, _ := pl.avatar.Position3D()
				if dir == 1 && x > 2.65 || dir == -1 && x < -5.08 {
					break
				}
			}
			f.move(99, pl.avatar, &gen.MoveCommand{})
			frames(6)
			x, y, _ := pl.avatar.Position3D()
			if dir == 1 {
				if x < 2.1 {
					t.Fatal("uphill seam", x, y)
				}
				near(t, y, 3.2, .045)
			} else {
				if x > -4.7 {
					t.Fatal("downhill seam", x, y)
				}
				near(t, y, .7, .045)
			}
		}
	})
}

func TestFallsAndInvalidInput(t *testing.T) {
	simulate(t, func(t *testing.T, f *Station, pl *pilot, frames advance) {
		f.move(99, pl.avatar, &gen.MoveCommand{Dx: float32(math.NaN())})
		f.move(99, pl.avatar, &gen.MoveCommand{Dz: 3})
		if pl.moving {
			t.Fatal("invalid intent accepted")
		}
		before := f.world.Metrics()
		for i, id := range []int64{pl.avatar.EntityID(), f.parcel.EntityID(), f.bot.model.EntityID()} {
			at := p.Identity()
			at.Position = p.Vec3{X: float32(12 + i*2), Y: 1}
			if err := f.Server.TeleportPhysics(id, at); err != nil {
				t.Fatal(err)
			}
		}
		frames(40)
		if pl.avatar.ResetId() != 1 || f.parcel.ResetId() != 1 || f.bot.model.ResetId() != 1 {
			t.Fatal("fall recovery")
		}
		after := f.world.Metrics()
		if before.Bodies != after.Bodies || before.Colliders != after.Colliders {
			t.Fatal("leaked bodies after falling")
		}
	})
}
