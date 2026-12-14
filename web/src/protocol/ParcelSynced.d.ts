import type { ParcelState, ParcelDelta } from "./entities_pb.js";
/** Client-side synced state for a Parcel entity. */
export declare class SyncedParcel {
    readonly entityId: number;
    private _posX;
    private _posY;
    private _posZ;
    private _revision;
    private _qX;
    private _qY;
    private _qZ;
    private _qW;
    private _resetId;
    constructor(entityId: number);
    get posX(): number;
    get posY(): number;
    get posZ(): number;
    get revision(): number;
    get qX(): number;
    get qY(): number;
    get qZ(): number;
    get qW(): number;
    get resetId(): number;
    /** Applies a full state snapshot (used on join / world state). */
    applyState(s: ParcelState): void;
    /** Applies a delta update (only present fields are overwritten). */
    applyDelta(d: ParcelDelta): void;
}
