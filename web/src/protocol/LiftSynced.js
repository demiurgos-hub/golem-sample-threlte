/** Client-side synced state for a Lift entity. */
export class SyncedLift {
    constructor(entityId) {
        this._posX = 0;
        this._posY = 0;
        this._posZ = 0;
        this._revision = 0;
        this._phase = "";
        this._occupied = false;
        this._trip = 0;
        this.entityId = entityId;
    }
    get posX() {
        return this._posX;
    }
    get posY() {
        return this._posY;
    }
    get posZ() {
        return this._posZ;
    }
    get revision() {
        return this._revision;
    }
    get phase() {
        return this._phase;
    }
    get occupied() {
        return this._occupied;
    }
    get trip() {
        return this._trip;
    }
    /** Applies a full state snapshot (used on join / world state). */
    applyState(s) {
        this._posX = s.posX;
        this._posY = s.posY;
        this._posZ = s.posZ;
        this._revision = Number(s.revision);
        this._phase = s.phase;
        this._occupied = s.occupied;
        this._trip = s.trip;
    }
    /** Applies a delta update (only present fields are overwritten). */
    applyDelta(d) {
        this._revision = Number(d.revision);
        if (d.posX !== undefined)
            this._posX = d.posX;
        if (d.posY !== undefined)
            this._posY = d.posY;
        if (d.posZ !== undefined)
            this._posZ = d.posZ;
        if (d.phase !== undefined)
            this._phase = d.phase;
        if (d.occupied !== undefined)
            this._occupied = d.occupied;
        if (d.trip !== undefined)
            this._trip = d.trip;
    }
}
