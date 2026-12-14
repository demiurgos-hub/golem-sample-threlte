/** Client-side synced state for a MaintenanceBot entity. */
export class SyncedMaintenanceBot {
    constructor(entityId) {
        this._posX = 0;
        this._posY = 0;
        this._posZ = 0;
        this._revision = 0;
        this._activity = "";
        this._destination = "";
        this._route = "";
        this._pathXz = [];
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
    get activity() {
        return this._activity;
    }
    get destination() {
        return this._destination;
    }
    get route() {
        return this._route;
    }
    get pathXz() {
        return this._pathXz;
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
        this._activity = s.activity;
        this._destination = s.destination;
        this._route = s.route;
        this._pathXz = s.pathXz;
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
        if (d.activity !== undefined)
            this._activity = d.activity;
        if (d.destination !== undefined)
            this._destination = d.destination;
        if (d.route !== undefined)
            this._route = d.route;
        if (d.pathXz !== undefined)
            this._pathXz = d.pathXz;
        if (d.heading !== undefined)
            this._heading = d.heading;
        if (d.resetId !== undefined)
            this._resetId = d.resetId;
    }
}
