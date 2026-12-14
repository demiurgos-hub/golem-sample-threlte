import type { MaintenanceBotState, MaintenanceBotDelta } from "./entities_pb.js";
/** Client-side synced state for a MaintenanceBot entity. */
export declare class SyncedMaintenanceBot {
    readonly entityId: number;
    private _posX;
    private _posY;
    private _posZ;
    private _revision;
    private _activity;
    private _destination;
    private _route;
    private _pathXz;
    private _heading;
    private _resetId;
    constructor(entityId: number);
    get posX(): number;
    get posY(): number;
    get posZ(): number;
    get revision(): number;
    get activity(): string;
    get destination(): string;
    get route(): string;
    get pathXz(): number[];
    get heading(): number;
    get resetId(): number;
    /** Applies a full state snapshot (used on join / world state). */
    applyState(s: MaintenanceBotState): void;
    /** Applies a delta update (only present fields are overwritten). */
    applyDelta(d: MaintenanceBotDelta): void;
}
