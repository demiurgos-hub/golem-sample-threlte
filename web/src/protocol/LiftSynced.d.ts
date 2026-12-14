import type { LiftState, LiftDelta } from "./entities_pb.js";
/** Client-side synced state for a Lift entity. */
export declare class SyncedLift {
    readonly entityId: number;
    private _posX;
    private _posY;
    private _posZ;
    private _revision;
    private _phase;
    private _occupied;
    private _trip;
    constructor(entityId: number);
    get posX(): number;
    get posY(): number;
    get posZ(): number;
    get revision(): number;
    get phase(): string;
    get occupied(): boolean;
    get trip(): number;
    /** Applies a full state snapshot (used on join / world state). */
    applyState(s: LiftState): void;
    /** Applies a delta update (only present fields are overwritten). */
    applyDelta(d: LiftDelta): void;
}
