package station

import (
	"math"
	"testing"

	p "github.com/demiurgos-hub/golem-engine/golem/physics3d"
)

func TestMaintenancePatrol(t *testing.T) {
	simulate(t, func(t *testing.T, f *Station, pl *pilot, frames advance) {
		e := f.bot.model
		if e.Activity() != "Waving" {
			t.Fatalf("first approach: %s", e.Activity())
		}
		waveEnded, waited, crossed := false, false, false
		visits := 0
		for range 156 {
			x, y, z := e.Position3D()
			if e.ResetId() != 0 || f.lift.Trip() != 0 {
				t.Fatal("bot fell or sent the car")
			}
			if e.Activity() != "Waving" {
				waveEnded = true
			} else if waveEnded {
				t.Fatal("repeated greeting on the same approach")
			}
			switch e.Activity() {
			case "Waiting":
				waited = true
				near(t, x, float32(berth.x), .14)
				near(t, z, float32(berth.z), .14)
			case "Patrolling":
				if e.Route() == "Catwalk" && z < -2.5 && y > 1 && y < 2.5 && len(e.PathXz()) >= 2 {
					crossed = true
				}
			case "Inspecting":
				if len(e.PathXz()) != 0 {
					t.Fatal("stale route on arrival")
				}
				target := rounds[visits%len(rounds)]
				if e.Destination() != target.name {
					break
				}
				near(t, x, float32(target.x), .14)
				near(t, z, float32(target.z), .14)
				visits++
				if visits > len(rounds) {
					if !waited || !crossed {
						t.Fatal("missed lift timeout or catwalk")
					}
					return
				}
			}
			frames(5)
		}
		t.Fatalf("unfinished patrol after %d inspections, %s toward %s", visits, e.Activity(), e.Destination())
	})
}

func TestMaintenanceLift(t *testing.T) {
	simulate(t, func(t *testing.T, f *Station, pl *pilot, frames advance) {
		e := f.bot.model
		riding := false
		for range 75 {
			_, y, _ := e.Position3D()
			if e.ResetId() != 0 {
				t.Fatal("bot fell")
			}
			switch e.Activity() {
			case "Waiting":
				if ok, reason := f.requestLift(pl.avatar, "car"); !ok {
					t.Fatal(reason)
				}
			case "Riding":
				riding = true
				near(t, y, f.height()+.5, .04)
				_, py, _ := pl.avatar.Position3D()
				near(t, py, f.height()+.7, .04)
				x, cy, z := f.parcel.Position3D()
				near(t, cy, f.height()+.36, .04)
				near(t, x, f.plan.Cradle[0], .04)
				near(t, z, f.plan.Cradle[2], .04)
			case "Inspecting":
				if riding && e.Destination() == rounds[1].name && e.Route() == "Lift" {
					near(t, y, f.plan.Rise+.5, .04)
					return
				}
			}
			frames(5)
		}
		t.Fatal("never reached lamp by lift")
	})
}

func TestMaintenanceDetour(t *testing.T) {
	simulate(t, func(t *testing.T, f *Station, pl *pilot, frames advance) {
		// Move the courier into the straight line between the bot and the drums.
		at := p.Identity()
		at.Position = p.Vec3{X: -3.45, Y: .72, Z: .15}
		if err := f.Server.TeleportPhysics(pl.avatar.EntityID(), at); err != nil {
			t.Fatal(err)
		}
		e := f.bot.model
		detour := false
		for range 100 {
			x, _, z := e.Position3D()
			if math.Hypot(float64(x-at.Position.X), float64(z-at.Position.Z)) < .55 {
				t.Fatal("crossed courier")
			}
			if len(e.PathXz()) >= 4 {
				detour = true
			}
			if e.Activity() == "Inspecting" && e.Destination() == rounds[0].name && detour {
				return
			}
			frames(1)
		}
		t.Fatal("no detour to drums", e.Activity(), e.PathXz())
	})
}
