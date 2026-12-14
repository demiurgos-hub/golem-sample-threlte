package station

import (
	"log"
	"math"

	p "github.com/demiurgos-hub/golem-engine/golem/physics3d"
	gen "golem-sample-threlte/internal/generated"
)

type pilot struct {
	avatar               *gen.SyncedCourier
	body                 p.BodyHandle
	lastMove, nextAction uint64
	moving, greeted      bool
	serial               int32
}

func (f *Station) bind() {
	r := f.Commands
	r.OnMove(f.move)
	r.OnRequestLift(func(id int64, a *gen.SyncedCourier, c *gen.RequestLiftCommand) {
		f.action(id, a, c.Serial, func() (bool, string) { return f.requestLift(a, c.Station) })
	})
	r.OnRecall(func(id int64, a *gen.SyncedCourier, c *gen.RecallCommand) {
		f.action(id, a, c.Serial, func() (bool, string) {
			if !f.inReach(a, c.Station) {
				return false, "Move closer to a switch"
			}
			if f.moving() {
				return false, "Wait for the lift"
			}
			if !f.recall() {
				return false, "Clear the striped cradle"
			}
			return true, "D-07 recalled"
		})
	})
	r.OnRecover(func(id int64, a *gen.SyncedCourier, c *gen.RecoverCommand) {
		f.action(id, a, c.Serial, func() (bool, string) {
			if !f.recover(f.players[id]) {
				return false, "No clear berth"
			}
			return true, "Courier reset"
		})
	})
	r.OnNudge(func(id int64, a *gen.SyncedCourier, c *gen.NudgeCommand) {
		f.action(id, a, c.Serial, func() (bool, string) { return f.nudge(a) })
	})
	r.BindAllHandlers(nil)
}

// The generated router checks ownership before invoking any callback.
func (f *Station) action(id int64, a *gen.SyncedCourier, serial int32, apply func() (bool, string)) {
	pl := f.players[id]
	if pl == nil || pl.avatar != a || serial <= pl.serial {
		return
	}
	pl.serial = serial
	tick := f.Server.Tick()
	accepted, message := false, "Switch cooling down"
	if tick >= pl.nextAction {
		pl.nextAction = tick + uint64(max(1, f.rate/5))
		accepted, message = apply()
	}
	if err := f.Events.SendDecision(id, serial, accepted, message, f.lift.Trip()); err != nil {
		log.Print(err)
	}
}

func (f *Station) move(id int64, a *gen.SyncedCourier, c *gen.MoveCommand) {
	pl := f.players[id]
	v := p.Vec3{X: c.Dx, Z: c.Dz}
	tick := f.Server.Tick()
	if pl == nil || pl.avatar != a || !v.Valid() || v.Length() > 1.001 {
		return
	}
	// Never discard a release, even if press and release arrive in one tick.
	if v.Length() > 0 && pl.lastMove == tick && pl.moving {
		return
	}
	if err := f.Server.SetPhysicsControllerVelocity(a.EntityID(), v.Mul(3.1)); err != nil {
		log.Print(err)
		return
	}
	pl.lastMove, pl.moving = tick, v.Length() > 0
	if pl.moving {
		a.SetHeading(float32(math.Atan2(float64(v.X), float64(v.Z))))
	}
}

func (f *Station) inReach(a *gen.SyncedCourier, station string) bool {
	at, ok := f.plan.Switches[station]
	if !ok {
		return false
	}
	x, y, z := a.Position3D()
	if station == "car" {
		at[1] += f.height()
	}
	delta := p.Vec3{X: x, Y: y, Z: z}.Sub(at.vec())
	return delta.Length() <= f.plan.Reach && delta.Y > -.55 && delta.Y < .55
}

func (f *Station) requestLift(a *gen.SyncedCourier, station string) (bool, string) {
	if !f.inReach(a, station) {
		return false, "Out of switch range"
	}
	if f.moving() {
		return false, "Lift in transit"
	}
	atTop := f.lift.Phase() == "Upper"
	// A remote landing calls the car. A docked switch sends it away.
	phase := "Ascending"
	if atTop {
		phase = "Descending"
	}
	f.elapsed = 0
	f.lift.SetTrip(f.lift.Trip() + 1)
	f.lift.SetPhase(phase)
	return true, phase
}

func (f *Station) nudge(a *gen.SyncedCourier) (bool, string) {
	if f.lift.Phase() != "Upper" {
		return false, "Take the lift up first"
	}
	x, y, z := a.Position3D()
	bx, by, bz := f.parcel.Position3D()
	center := p.Vec3{X: bx, Y: by, Z: bz}
	if center.Sub(p.Vec3{X: x, Y: y, Z: z}).Length() > 2.15 || by < f.plan.Rise || bx > 3.18 || bx < -.2 || math.Abs(float64(bz)) > .76 {
		return false, "Stand near D-07 at the top"
	}
	// A shorter push near the lip keeps the case in the trough. Never
	// stack impulses when both riders press Space together.
	body, err := f.world.Body(f.cargo)
	if err != nil || body.LinearVelocity.Length() > 3.5 {
		return false, "D-07 already moving"
	}
	push := 16 - 3.25*max(0, bx-f.plan.Cradle[0])
	if err := f.world.ApplyImpulse(f.cargo, p.Vec3{X: push, Y: 1.6}, center.Add(p.Vec3{Y: .24, Z: .035})); err != nil {
		return false, "Push unavailable"
	}
	return true, "D-07 released"
}
