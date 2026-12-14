/** Client-side synced state for a Parcel entity. */
export class SyncedParcel {
    constructor(entityId) {
        this._posX = 0;
        this._posY = 0;
        this._posZ = 0;
        this._revision = 0;
        this._qX = 0;
        this._qY = 0;
        this._qZ = 0;
        this._qW = 0;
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
    get qX() {
        return this._qX;
    }
    get qY() {
        return this._qY;
    }
    get qZ() {
        return this._qZ;
    }
    get qW() {
        return this._qW;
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
        this._qX = s.qX;
        this._qY = s.qY;
        this._qZ = s.qZ;
        this._qW = s.qW;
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
        if (d.qX !== undefined)
            this._qX = d.qX;
        if (d.qY !== undefined)
            this._qY = d.qY;
        if (d.qZ !== undefined)
            this._qZ = d.qZ;
        if (d.qW !== undefined)
            this._qW = d.qW;
        if (d.resetId !== undefined)
            this._resetId = d.resetId;
    }
}
