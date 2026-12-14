package station

import (
	"math"
	"slices"

	"github.com/demiurgos-hub/golem-engine/golem"
	p "github.com/demiurgos-hub/golem-engine/golem/physics3d"
	gen "golem-sample-threlte/internal/generated"
)

type inspection struct {
	name   string
	x, z   float64
	facing float32
}

var rounds = []inspection{
	{"Cable drums", -4.35, .45, -1.03},
	{"Upper lamp", 3.9, -2.55, .86},
	{"Wind rotor", -5.25, -3.15, math.Pi},
}
var berth = inspection{"Lift", -.15, -1.05, .45}
var botStart = p.Vec3{X: -2.7, Y: .52, Z: .15}

type maintenance struct {
	model                                *gen.SyncedMaintenanceBot
	body                                 p.BodyHandle
	agent                                golem.NavAgent
	nav                                  deckNav
	stop                                 int
	boarding, started                    bool
	wave, inspect, wait, replan, blocked float64
}

// The nav agent plans in X/Z. Feed its horizontal steps into the character
// controller so the accepted 3D pose always comes from the physics world.
func (b *maintenance) Position() (float32, float32) { x, _, z := b.model.Position3D(); return x, z }
func (b *maintenance) SetPosition(x, z float32) {
	_, y, _ := b.model.Position3D()
	b.model.SetPosition3D(x, y, z)
}

func (f *Station) startBot() error {
	e := gen.NewSyncedMaintenanceBot(botStart.X, botStart.Y, botStart.Z, "Idle", rounds[0].name, "Lower deck", nil, .4, 0)
	if err := f.Server.CreateEntity(e); err != nil {
		return err
	}
	shape, err := f.world.CreateShape(p.ShapeDesc{Kind: p.Capsule, Radius: .21, PointA: p.Vec3{Y: -.29}, PointB: p.Vec3{Y: .29}})
	if err != nil {
		return err
	}
	d := p.DefaultBody(p.DrivenCharacter)
	d.Owner, d.Pose.Position, d.Mass = e.EntityID(), botStart, 8
	d.Controller = p.DefaultCharacterController(d.Mode)
	body, err := f.world.CreateBody(d)
	if err != nil {
		return err
	}
	c := p.DefaultCollider(body, shape)
	// Share terrain and moving supports. Avoid couriers and cargo by
	// steering, so an NPC can never push a player or dispatch D-07.
	c.Filter.Category, c.Filter.Mask = 8, 1
	c.Material.Friction = .15
	if _, err = f.world.CreateCollider(c); err != nil {
		return err
	}
	if err = f.Server.AttachPhysics(d.Owner, body, golem.PhysicsAttachmentConfig{}); err != nil {
		return err
	}
	b := &maintenance{model: e, body: body, nav: deckNav{station: f}, agent: golem.NavAgent{Speed: 1.75, StoppingDistance: .055}}
	f.bot = b
	f.Server.SetNavBackend(&b.nav)
	b.agent.Bind(b)
	return nil
}

func (b *maintenance) state(activity string) {
	if b.model.Activity() != activity {
		b.model.SetActivity(activity)
	}
}

func (b *maintenance) route(route string) {
	if b.model.Route() != route {
		b.model.SetRoute(route)
	}
}

func (b *maintenance) clearPath() {
	b.agent.ResetPath()
	b.nav.path = nil
	b.replan = 0
}

// Publish the very same bends the agent is following, dropping each as
// it is reached. The plan draws the first segment from the live pose.
func (b *maintenance) syncPath() {
	next, ok := b.agent.NextWaypoint()
	for len(b.nav.path) > 0 && (!ok || b.nav.path[0] != next) {
		b.nav.path = b.nav.path[1:]
	}
	path := make([]float32, 0, len(b.nav.path)*2)
	for _, p := range b.nav.path {
		path = append(path, float32(p.X), float32(p.Y))
	}
	if !slices.Equal(path, b.model.PathXz()) {
		b.model.SetPathXz(path)
	}
}

func (f *Station) updateBot(dt float64) error {
	b := f.bot
	e := b.model
	x, y, z := e.Position3D()
	if y < -2 {
		pose := p.Identity()
		pose.Position = botStart
		if err := f.Server.TeleportPhysics(e.EntityID(), pose); err != nil {
			return err
		}
		if err := f.world.SetVelocity(b.body, p.Vec3{}, p.Vec3{}); err != nil {
			return err
		}
		e.SetResetId(e.ResetId() + 1)
		b.clearPath()
		b.stop, b.boarding, b.inspect, b.wait, b.wave = 0, false, 0, 0, 0
		b.blocked = 0
		e.SetDestination(rounds[0].name)
		b.route("Lower deck")
		x, y, z = e.Position3D()
	}
	v := b.steer(f, dt, float64(x), float64(y), float64(z))
	b.syncPath()
	return f.Server.SetPhysicsControllerVelocity(e.EntityID(), v)
}

func (b *maintenance) advance(f *Station) {
	b.clearPath()
	b.stop = (b.stop + 1) % len(rounds)
	b.model.SetDestination(rounds[b.stop].name)
	// Try the lift after inspecting the drums. A blocked or skipped
	// inspection never sends us back across the catwalk to board.
	b.boarding = b.stop == 1 && b.inspect > 0 && f.lift.Phase() == "Lower"
	b.wait, b.blocked, b.inspect = 0, 0, 0
	b.state("Patrolling")
	switch {
	case b.boarding:
		b.route("Lift")
		b.state("Boarding")
	case b.stop == 0:
		b.route("Lower deck")
	default:
		b.route("Catwalk")
	}
}

func (b *maintenance) steer(f *Station, dt, x, y, z float64) p.Vec3 {
	var idle p.Vec3
	if !b.started && len(f.players) == 0 {
		return idle
	}
	b.started = true
	onCar := math.Abs(x) < float64(f.plan.Lift[0])/2 && math.Abs(z) < float64(f.plan.Lift[2])/2
	if onCar && f.moving() {
		b.clearPath()
		b.boarding = false
		b.wait, b.wave = 0, 0
		b.route("Lift")
		b.state("Riding")
		return idle
	}
	if (b.boarding && f.lift.Phase() != "Lower") || (b.model.Activity() == "Riding" && f.lift.Phase() == "Lower") {
		b.abandonLift()
	}
	b.greet(f, x, y, z)
	if b.wave > 0 {
		b.wave -= dt
		b.replan = 0
		b.state("Waving")
		return idle
	}

	target := rounds[b.stop]
	if b.boarding {
		target = berth
	}
	if math.Hypot(target.x-x, target.z-z) < .13 {
		b.clearPath()
		if b.model.Heading() != target.facing {
			b.model.SetHeading(target.facing)
		}
		if b.boarding {
			b.state("Waiting")
			b.wait += dt
			if b.wait >= 4 {
				b.abandonLift()
			}
			return idle
		}
		b.state("Inspecting")
		b.inspect += dt
		if b.inspect < 2 {
			return idle
		}
		b.advance(f)
		return idle
	}

	b.replan -= dt
	if b.replan <= 0 {
		b.replan = .3
		if !b.agent.SetDestination(f.Server, target.x, target.z) && b.boarding {
			b.abandonLift()
			return idle
		}
	}
	if !b.agent.HasPath() {
		b.state("Yielding")
		b.blocked += dt
		if b.blocked >= 3 {
			b.advance(f)
		}
		return idle
	}
	b.blocked = 0
	if b.boarding {
		b.state("Boarding")
	} else {
		b.state("Patrolling")
	}
	nx, nz := b.agent.Step(dt, x, z)
	dx, dz := nx-x, nz-z
	if math.Hypot(dx, dz) > .001 {
		b.model.SetHeading(float32(math.Atan2(dx, dz)))
	}
	return p.Vec3{X: float32(dx / dt), Z: float32(dz / dt)}
}

func (b *maintenance) abandonLift() {
	b.boarding = false
	b.route("Catwalk")
	b.state("Patrolling")
	b.clearPath()
}

// Greet the nearest new arrival once. A wider exit radius prevents
// repeated greetings while working next to the same courier.
func (b *maintenance) greet(f *Station, x, y, z float64) {
	var visitor *pilot
	nearest := 2.0
	var angle float64
	for _, pl := range f.players {
		px, py, pz := pl.avatar.Position3D()
		dx, dz := float64(px)-x, float64(pz)-z
		d := math.Hypot(dx, dz)
		if d > 3.65 || math.Abs(float64(py)-y) > 1.4 {
			pl.greeted = false
		}
		if !pl.greeted && d < nearest && math.Abs(float64(py)-y) < 1.1 && b.wave <= 0 {
			visitor, nearest, angle = pl, d, math.Atan2(dx, dz)
		}
	}
	if visitor != nil {
		visitor.greeted = true
		b.wave = 1.45
		b.model.SetHeading(float32(angle))
	}
}
