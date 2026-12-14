/** Client-side synced state for a Courier entity. */
export class SyncedCourier {
    constructor(entityId) {
        this._posX = 0;
        this._posY = 0;
        this._posZ = 0;
        this._revision = 0;
        this._mine = false;
        this._heading = 0;
        this._resetId = 0;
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
    get mine() {
        return this._mine;
    }
    get heading() {
        return this._heading;
    }
    get resetId() {
        return this._resetId;
    }
    /** Applies a full state snapshot (used on join / world state). */
    applyState(s) {
        this._posX = s.posX;
        this._posY = s.posY;
        this._posZ = s.posZ;
        this._revision = Number(s.revision);
        this._mine = s.mine;
        this._heading = s.heading;
        this._resetId = s.resetId;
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
        if (d.mine !== undefined)
            this._mine = d.mine;
        if (d.heading !== undefined)
            this._heading = d.heading;
        if (d.resetId !== undefined)
            this._resetId = d.resetId;
    }
}
