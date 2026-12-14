package station

import (
	"math"
	"slices"

	"github.com/demiurgos-hub/golem-engine/golem"
)

// There is one walkable surface per X/Z cell. The lift connects to just
// one landing when docked. Box3D resolves height, including the incline.
const spacing = .15

type cell struct{ x, z int }

func index(x, z float64) cell {
	return cell{int(math.Round(x / spacing)), int(math.Round(z / spacing))}
}
func (c cell) point() golem.NavPoint {
	return golem.NavPoint{X: float64(c.x) * spacing, Y: float64(c.z) * spacing}
}

type deckNav struct {
	station *Station
	path    []golem.NavPoint
}

// Inset the walking lanes from the open edges, ballast and rail ends.
// Adjacent lanes overlap at the walkable seams, including the narrow turn
// behind the cable drums. Never connect the chute to the walking surface.
func (n *deckNav) lanes() map[cell]bool {
	f := n.station
	floor := make(map[cell]bool, 1300)
	lane := func(left, right, back, front float64) {
		for x := int(math.Ceil(left / spacing)); x <= int(math.Floor(right/spacing)); x++ {
			for z := int(math.Ceil(back / spacing)); z <= int(math.Floor(front/spacing)); z++ {
				floor[cell{x, z}] = true
			}
		}
	}
	edge := float64(f.plan.Lift[0]) / 2
	lane(-5.95, -edge-.25, -1.98, 1.9) // lower
	lane(-5.95, -5.08, -3.9, -1.8)     // west
	lane(-5.4, 2.85, -3.9, -2.62)      // catwalk
	lane(edge+.25, 4.4, -3.9, -2.4)    // upper
	lane(2.7, 2.87, -2.85, 1.3)        // clear the counterweight
	lane(edge+.25, 2.87, -.8, 1.3)
	switch f.lift.Phase() {
	case "Lower":
		lane(-edge-.5, edge-.3, -1.18, 1.25)
	case "Upper":
		lane(-edge+.3, edge+.5, -1.18, 1.25)
	}
	exclude := func(cx, cz, rx, rz float64) {
		a, b := index(cx-rx, cz-rz), index(cx+rx, cz+rz)
		for x := a.x; x <= b.x; x++ {
			for z := a.z; z <= b.z; z++ {
				delete(floor, cell{x, z})
			}
		}
	}
	for _, b := range f.plan.Blocks {
		if b.Name == "drum" {
			exclude(float64(b.At[0]), float64(b.At[2]), float64(b.Size[0])/2+.24, float64(b.Size[2])/2+.22)
		}
	}
	for _, at := range f.plan.Switches {
		exclude(float64(at[0]), float64(at[2]), .32, .32)
	}
	x, _, z := f.parcel.Position3D()
	exclude(float64(x), float64(z), .87, .76)
	for _, pl := range f.players {
		x, _, z := pl.avatar.Position3D()
		exclude(float64(x), float64(z), .62, .62)
	}
	return floor
}

// FindPath implements Golem's navigation backend for the maintenance patrol.
// Search four neighbours, then remove intermediate cells on clear sight lines.
func (n *deckNav) FindPath(x0, z0, x1, z1 float64) ([]golem.NavPoint, bool) {
	n.path = nil
	walk := n.lanes()
	start, goal := index(x0, z0), index(x1, z1)
	// A courier can step right into our lane. Allow an exit from their
	// personal space, but never route through them from the other side.
	if !walk[start] {
		nearest := math.Inf(1)
		for c := range walk {
			p := c.point()
			d := math.Hypot(p.X-x0, p.Y-z0)
			if d < nearest {
				nearest, start = d, c
			}
		}
		if nearest > .95 {
			return nil, false
		}
	}
	if !walk[goal] {
		return nil, false
	}
	queue := []cell{start}
	prev := map[cell]cell{start: start}
	for len(queue) > 0 {
		c := queue[0]
		queue = queue[1:]
		if c == goal {
			break
		}
		for _, d := range []cell{{1, 0}, {-1, 0}, {0, 1}, {0, -1}} {
			next := cell{c.x + d.x, c.z + d.z}
			if _, seen := prev[next]; !seen && walk[next] {
				prev[next] = c
				queue = append(queue, next)
			}
		}
	}
	if _, ok := prev[goal]; !ok {
		return nil, false
	}
	line := []cell{goal}
	for c := goal; c != start; {
		c = prev[c]
		line = append(line, c)
	}
	slices.Reverse(line)
	path := []golem.NavPoint{{X: x0, Y: z0}}
	if math.Hypot(start.point().X-x0, start.point().Y-z0) > .12 {
		path = append(path, start.point())
	}
	for i := 0; i < len(line)-1; {
		j := len(line) - 1
		for j > i+1 && !clearLine(walk, line[i], line[j]) {
			j--
		}
		path = append(path, line[j].point())
		i = j
	}
	target := golem.NavPoint{X: x1, Y: z1}
	if len(path) == 1 {
		path = append(path, target)
	} else {
		path[len(path)-1] = target
	}
	n.path = path[1:]
	return path, true
}

func clearLine(walk map[cell]bool, a, b cell) bool {
	dx, dz := b.x-a.x, b.z-a.z
	steps := 3 * max(int(math.Abs(float64(dx))), int(math.Abs(float64(dz))))
	last := a
	for i := 1; i <= steps; i++ {
		t := float64(i) / float64(steps)
		c := cell{a.x + int(math.Round(float64(dx)*t)), a.z + int(math.Round(float64(dz)*t))}
		if !walk[c] || !walk[cell{c.x, last.z}] || !walk[cell{last.x, c.z}] {
			return false
		}
		last = c
	}
	return true
}
