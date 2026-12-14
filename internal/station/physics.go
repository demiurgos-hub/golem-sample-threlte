package station

import (
	_ "embed"
	"encoding/json"
	"fmt"
	"log"
	"math"

	"github.com/demiurgos-hub/golem-engine/golem"
	p "github.com/demiurgos-hub/golem-engine/golem/physics3d"
	"github.com/demiurgos-hub/golem-engine/golem/physics3d/box3d"
	gen "golem-sample-threlte/internal/generated"
)

//go:embed layout.json
var layoutData []byte

type point [3]float32

func (a point) vec() p.Vec3 { return p.Vec3{X: a[0], Y: a[1], Z: a[2]} }

type block struct {
	Name               string
	At, Size, Rotation point
}
type layout struct {
	Blocks                      []block
	Switches                    map[string]point
	Lift, Parcel, Cradle, Spawn point
	Rise, Reach                 float32
}

type Station struct {
	*gen.Runtime
	plan                 layout
	world                *box3d.World
	lift                 *gen.SyncedLift
	parcel               *gen.SyncedParcel
	bot                  *maintenance
	car, cargo           p.BodyHandle
	sensor, caseCollider p.ColliderHandle
	capsule              p.ShapeHandle
	players              map[int64]*pilot
	rate                 int
	elapsed              float64
	entries              int
}

func Open(rt *gen.Runtime, rate int) (*Station, error) {
	c := p.DefaultConfig()
	c.TickRate, c.Substeps = rate, 4
	// Use endpoint contacts for this wide catch. At 80 substeps/s the
	// parcel moves a fraction of its width per substep. Continuous rotational
	// sensor sweeps can exhaust the v0.1.0 backend's interval budget.
	c.Continuous = false
	world, err := box3d.New(c)
	if err != nil {
		return nil, err
	}
	f := &Station{Runtime: rt, world: world, rate: rate, players: make(map[int64]*pilot)}
	if err = json.Unmarshal(layoutData, &f.plan); err != nil {
		return nil, err
	}
	if err = rt.Server.SetPhysicsWorld(world); err != nil {
		return nil, err
	}
	if err = f.build(); err != nil {
		return nil, err
	}
	if err = f.startBot(); err != nil {
		return nil, err
	}
	if err = rt.Server.OnPhysicsContact(f.contacts); err != nil {
		return nil, err
	}
	rt.Server.OnConnect(func(s *golem.Session) {
		if err := f.join(s); err != nil {
			log.Print("spawn: ", err)
			s.Close()
		}
	})
	// SpawnAvatar owns removal of the entity, attachment and body.
	rt.Server.OnDisconnect(func(s *golem.Session) { delete(f.players, s.ID) })
	rt.Server.OnTick(f.tick)
	f.bind()
	return f, nil
}

func (f *Station) box(d p.BodyDesc, size point, offset float32, kind string) (p.BodyHandle, p.ColliderHandle, error) {
	var empty p.ColliderHandle
	shape, err := f.world.CreateShape(p.ShapeDesc{Kind: p.Box, HalfExtents: size.vec().Mul(.5)})
	if err != nil {
		return p.BodyHandle{}, empty, err
	}
	h, err := f.world.CreateBody(d)
	if err != nil {
		return h, empty, err
	}
	c := p.DefaultCollider(h, shape)
	c.LocalPose.Position.Y = offset
	switch kind {
	case "sensor":
		c.Roles = p.Roles{Sensor: true}
		c.Filter.Mask = 2
	case "chute", "side":
		c.Material.Friction = .045
		c.Material.FrictionCombine = p.Minimum
	case "parcel":
		c.Filter.Category = 2
		c.Material.Friction = .35
	case "catch":
		c.Material.Friction = .12
		c.Material.FrictionCombine = p.Minimum
	case "stop", "cushion":
		c.Material.Friction = .9
		c.Material.FrictionCombine = p.Maximum
	}
	collider, err := f.world.CreateCollider(c)
	return h, collider, err
}

func (f *Station) build() error {
	for _, b := range f.plan.Blocks {
		d := p.DefaultBody(p.Static)
		d.Pose.Position = b.At.vec()
		// Same XYZ Euler order as Three.
		sx, cx := math.Sincos(float64(b.Rotation[0]) / 2)
		sz, cz := math.Sincos(float64(b.Rotation[2]) / 2)
		d.Pose.Rotation = p.Quat{X: float32(sx), W: float32(cx)}.Mul(p.Quat{Z: float32(sz), W: float32(cz)})
		_, c, err := f.box(d, b.Size, 0, b.Name)
		if err != nil {
			return fmt.Errorf("%s: %w", b.Name, err)
		}
		if b.Name == "sensor" {
			f.sensor = c
		}
	}
	var err error
	f.capsule, err = f.world.CreateShape(p.ShapeDesc{Kind: p.Capsule, Radius: .32, PointA: p.Vec3{Y: -.38}, PointB: p.Vec3{Y: .38}})
	if err != nil {
		return err
	}

	f.lift = gen.NewSyncedLift(0, 0, 0, "Lower", false, 0)
	if err = f.Server.CreateEntity(f.lift); err != nil {
		return err
	}
	d := p.DefaultBody(p.Kinematic)
	d.Owner = f.lift.EntityID()
	f.car, _, err = f.box(d, f.plan.Lift, -f.plan.Lift[1]/2, "car")
	if err != nil {
		return err
	}
	if err = f.Server.AttachPhysics(d.Owner, f.car, golem.PhysicsAttachmentConfig{}); err != nil {
		return err
	}

	at := f.plan.Cradle.vec()
	f.parcel = gen.NewSyncedParcel(at.X, at.Y, at.Z, 0, 0, 0, 1, 0)
	if err = f.Server.CreateEntity(f.parcel); err != nil {
		return err
	}
	d = p.DefaultBody(p.FreeDynamic)
	d.Owner, d.Pose.Position, d.Mass, d.AngularDamping = f.parcel.EntityID(), at, 3, .18
	f.cargo, f.caseCollider, err = f.box(d, f.plan.Parcel, 0, "parcel")
	if err != nil {
		return err
	}
	return f.Server.AttachPhysics(d.Owner, f.cargo, golem.PhysicsAttachmentConfig{BindRotation: true})
}

func (f *Station) contacts(events []p.ContactEvent) {
	for _, e := range events {
		a, b := e.Pair.A, e.Pair.B
		if !(a == f.sensor && b == f.caseCollider || b == f.sensor && a == f.caseCollider) {
			continue
		}
		switch e.Phase {
		case p.Enter:
			if !f.lift.Occupied() {
				f.lift.SetOccupied(true)
				f.entries++
				if err := f.Events.BroadcastArrival(f.lift.Trip()); err != nil {
					log.Print(err)
				}
			}
		case p.Exit:
			f.lift.SetOccupied(false)
		}
	}
}

func (f *Station) join(sess *golem.Session) error {
	for _, at := range f.berths() {
		if !f.clearBerth(at, nil) {
			continue
		}
		avatar := gen.NewSyncedCourier(at.X, at.Y, at.Z, true, .38, 0)
		if err := f.Server.SpawnAvatar(sess, avatar, golem.AvatarOptions{}); err != nil {
			return err
		}
		d := p.DefaultBody(p.DrivenCharacter)
		d.Owner, d.Pose.Position, d.Mass = avatar.EntityID(), at, 16
		d.Controller = p.DefaultCharacterController(d.Mode)
		body, err := f.world.CreateBody(d)
		if err != nil {
			f.Server.DeleteEntity(d.Owner)
			return err
		}
		c := p.DefaultCollider(body, f.capsule)
		c.Filter.Category = 4
		c.Material.Friction = .2
		if _, err = f.world.CreateCollider(c); err != nil {
			f.Server.DeleteEntity(d.Owner)
			_ = f.world.DestroyBody(body, p.Deleted)
			return err
		}
		if err = f.Server.AttachPhysics(d.Owner, body, golem.PhysicsAttachmentConfig{}); err == nil {
			f.players[sess.ID] = &pilot{avatar: avatar, body: body}
			return nil
		}
		f.Server.DeleteEntity(d.Owner)
		if err = f.world.DestroyBody(body, p.Deleted); err != nil {
			return err
		}
	}
	return fmt.Errorf("no clear berth")
}

// Reserve personal space before requesting exact placement. Coincident
// capsule axes can have no separating normal, even at full overlap.
func (f *Station) clearBerth(at p.Vec3, self *pilot) bool {
	if f.bot != nil {
		x, y, z := f.bot.model.Position3D()
		if abs(y-at.Y) < 1.3 && math.Hypot(float64(x-at.X), float64(z-at.Z)) < .7 {
			return false
		}
	}
	for _, other := range f.players {
		if other == self {
			continue
		}
		x, y, z := other.avatar.Position3D()
		if abs(y-at.Y) < 1.42 && math.Hypot(float64(x-at.X), float64(z-at.Z)) < .88 {
			return false
		}
	}
	x, y, z := f.parcel.Position3D()
	return abs(y-at.Y) > 1.5 || math.Hypot(float64(x-at.X), float64(z-at.Z)) > 1.08
}

func abs(v float32) float32 { return max(v, -v) }

func (f *Station) berths() []p.Vec3 {
	var seats []p.Vec3
	if !f.moving() {
		v := f.plan.Spawn.vec()
		v.Y += f.height()
		seats = append(seats, v, p.Vec3{X: -1.51, Y: v.Y, Z: 1.08})
	}
	for _, x := range []float32{-2.45, -3.45, -4.45} {
		for _, z := range []float32{0, 1, -1} {
			seats = append(seats, p.Vec3{X: x, Y: .72, Z: z})
		}
	}
	return seats
}

func (f *Station) height() float32 { _, h, _ := f.lift.Position3D(); return h }
func (f *Station) moving() bool {
	return f.lift.Phase() == "Ascending" || f.lift.Phase() == "Descending"
}

const travelSeconds = 4.0

// The engine advances this kinematic support and resolves passenger contacts.
// Supply only its vertical velocity, calculated from accepted height each tick.
func (f *Station) drive(dt float64) error {
	if !f.moving() {
		return nil
	}
	goingUp := f.lift.Phase() == "Ascending"
	if f.elapsed >= travelSeconds {
		if goingUp {
			f.lift.SetPhase("Upper")
		} else {
			f.lift.SetPhase("Lower")
		}
		return f.world.SetVelocity(f.car, p.Vec3{}, p.Vec3{})
	}
	f.elapsed = min(travelSeconds, f.elapsed+dt)
	t := f.elapsed / travelSeconds
	target := f.plan.Rise * float32(t*t*(3-2*t))
	if !goingUp {
		target = f.plan.Rise - target
	}
	return f.world.SetVelocity(f.car, p.Vec3{Y: (target - f.height()) / float32(dt)}, p.Vec3{})
}

func (f *Station) tick(dt float64, s *golem.Server) {
	if err := f.drive(dt); err != nil {
		log.Print(err)
	}
	if err := f.updateBot(dt); err != nil {
		log.Print("maintenance: ", err)
	}
	for _, pl := range f.players {
		_, y, _ := pl.avatar.Position3D()
		if y < -2 {
			f.recover(pl)
		}
		if s.Tick()-pl.lastMove > uint64(f.rate/3) && pl.moving {
			pl.moving = false
			if err := s.SetPhysicsControllerVelocity(pl.avatar.EntityID(), p.Vec3{}); err != nil {
				log.Print(err)
			}
		}
	}
	_, y, _ := f.parcel.Position3D()
	if y < -2 && !f.moving() {
		f.recall()
	}
}

func (f *Station) recover(pl *pilot) bool {
	for _, v := range f.berths() {
		if !f.clearBerth(v, pl) {
			continue
		}
		target := p.Identity()
		target.Position = v
		id := pl.avatar.EntityID()
		if f.Server.TeleportPhysics(id, target) != nil {
			continue
		}
		if err := f.world.SetVelocity(pl.body, p.Vec3{}, p.Vec3{}); err != nil {
			log.Print(err)
			return false
		}
		if err := f.Server.SetPhysicsControllerVelocity(id, p.Vec3{}); err != nil {
			log.Print(err)
			return false
		}
		pl.moving = false
		pl.avatar.SetResetId(pl.avatar.ResetId() + 1)
		return true
	}
	return false
}

func (f *Station) recall() bool {
	if f.moving() {
		return false
	}
	target := p.Identity()
	target.Position = f.plan.Cradle.vec()
	target.Position.Y += f.height()
	for _, other := range f.players {
		x, y, z := other.avatar.Position3D()
		d := target.Position.Sub(p.Vec3{X: x, Y: y, Z: z})
		if abs(d.X) < f.plan.Parcel[0]/2+.34 && abs(d.Z) < f.plan.Parcel[2]/2+.34 && abs(d.Y) < f.plan.Parcel[1]/2+.72 {
			return false
		}
	}
	if f.Server.TeleportPhysics(f.parcel.EntityID(), target) != nil {
		return false
	}
	if err := f.world.SetVelocity(f.cargo, p.Vec3{}, p.Vec3{}); err != nil {
		log.Print(err)
		return false
	}
	f.parcel.SetResetId(f.parcel.ResetId() + 1)
	return true
}
