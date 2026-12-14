import type { CourierState, CourierDelta } from "./entities_pb.js";
/** Client-side synced state for a Courier entity. */
export declare class SyncedCourier {
    readonly entityId: number;
    private _posX;
    private _posY;
    private _posZ;
    private _revision;
    private _mine;
    private _heading;
    private _resetId;
    constructor(entityId: number);
    get posX(): number;
    get posY(): number;
    get posZ(): number;
    get revision(): number;
    get mine(): boolean;
    get heading(): number;
    get resetId(): number;
    /** Applies a full state snapshot (used on join / world state). */
    applyState(s: CourierState): void;
    /** Applies a delta update (only present fields are overwritten). */
    applyDelta(d: CourierDelta): void;
}
