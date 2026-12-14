import type { EntityUpdate } from "./entities_pb.js";
import { SyncedCourier } from "./CourierSynced.js";
import { SyncedLift } from "./LiftSynced.js";
import { SyncedMaintenanceBot } from "./MaintenanceBotSynced.js";
import { SyncedParcel } from "./ParcelSynced.js";
export type SyncedEntity = SyncedCourier | SyncedLift | SyncedMaintenanceBot | SyncedParcel;
/** Manages all synced entities and dispatches incoming EntityUpdate messages. */
export declare class EntityManager {
    private _entities;
    private _lastRevisions;
    /** Compact records that arrived before their entity's spawn, in hold order. */
    private _heldCompact;
    private _heldCount;
    /** Advanced by clear() so a callback that clears stops a replay. */
    private _clearEpoch;
    /** Entities whose evicted records still need a full state of at least `revision`. */
    private _pendingResync;
    private _onResyncNeeded;
    private _onSpawn;
    private _onUpdate;
    private _onRemove;
    private _courierCtor;
    private _liftCtor;
    private _maintenanceBotCtor;
    private _parcelCtor;
    get(entityId: number): SyncedEntity | undefined;
    getAll(): ReadonlyMap<number, SyncedEntity>;
    /** Return the Courier entity with the given id, if present. */
    getCourier(entityId: number): SyncedCourier | undefined;
    /** Return the Lift entity with the given id, if present. */
    getLift(entityId: number): SyncedLift | undefined;
    /** Return the MaintenanceBot entity with the given id, if present. */
    getMaintenanceBot(entityId: number): SyncedMaintenanceBot | undefined;
    /** Return the Parcel entity with the given id, if present. */
    getParcel(entityId: number): SyncedParcel | undefined;
    /** Register a spawn listener. Returns an unsubscribe function. */
    onSpawn(fn: (entity: SyncedEntity) => void): () => void;
    /** Register an update listener. Returns an unsubscribe function. */
    onUpdate(fn: (entity: SyncedEntity) => void): () => void;
    /** Register a removal listener. Returns an unsubscribe function. */
    onRemove(fn: (entityId: number) => void): () => void;
    /**
     * Register a listener fired with an entity id when the compact records held
     * for that entity are evicted before its spawn arrived. Those datagrams were
     * already acknowledged, so the server will not resend them; GameClient
     * registers a listener that requests a full state of the entity. The manager
     * remembers the request until a full state at least as new as the evicted
     * records applies, or the entity is removed or cleared; when a full state for
     * it is rejected as stale (a newer datagram overtook it), the listeners fire
     * again, at most three times. Returns an unsubscribe function.
     */
    onResyncNeeded(fn: (entityId: number) => void): () => void;
    /**
     * Remove every known entity, fire onRemove for each, and clear revision
     * tracking. Call on disconnect / before reconnect so stale sprites cannot
     * linger when remove frames were lost with the transport.
     */
    clear(): void;
    /**
     * Register a custom subclass for Courier entity logic.
     * Phaser presentation should use an entity-view registry instead.
     */
    registerCourier(ctor: new (entityId: number) => SyncedCourier): void;
    /**
     * Register a custom subclass for Lift entity logic.
     * Phaser presentation should use an entity-view registry instead.
     */
    registerLift(ctor: new (entityId: number) => SyncedLift): void;
    /**
     * Register a custom subclass for MaintenanceBot entity logic.
     * Phaser presentation should use an entity-view registry instead.
     */
    registerMaintenanceBot(ctor: new (entityId: number) => SyncedMaintenanceBot): void;
    /**
     * Register a custom subclass for Parcel entity logic.
     * Phaser presentation should use an entity-view registry instead.
     */
    registerParcel(ctor: new (entityId: number) => SyncedParcel): void;
    /**
     * Process a decoded EntityUpdate from the server.
     * Creates, updates, or removes entities and fires the appropriate callback.
     */
    applyUpdate(update: EntityUpdate): void;
    /**
     * Process a compact datagram state record. A record for an entity that is not
     * known yet is held until its full state arrives, because datagrams can
     * overtake the reliable stream that carries the spawn.
     */
    applyCompactUpdate(frame: Uint8Array): void;
    private _removeEntity;
    /**
     * Keep a copy of frame until the entity spawns. At the cap, evict every record
     * of the entity held longest (Map insertion order) and report it for a resync.
     */
    private _holdCompact;
    /**
     * Request a resync again when a full state for an entity with a pending
     * resync is rejected as stale, up to maxResyncRetries times.
     */
    private _staleFullState;
    /** Forget a pending resync once a full state at least as new as the evicted records applied. */
    private _appliedFullState;
    private _dropHeldCompact;
    /**
     * Apply records held for a newly spawned entity; older ones fail the revision
     * check. A callback that calls clear() stops the replay.
     */
    private _replayHeldCompact;
    private _isStale;
    private _applyStateCourier;
    private _applyDeltaCourier;
    private _applyStateLift;
    private _applyDeltaLift;
    private _applyStateMaintenanceBot;
    private _applyDeltaMaintenanceBot;
    private _applyStateParcel;
    private _applyDeltaParcel;
}
/** Build a Move command targeting the given entity. */
export declare function buildMoveCommand(entityId: number, dx: number, dz: number): {
    move: {
        entityId: number;
        dx: number;
        dz: number;
    };
};
/** Build a Nudge command targeting the given entity. */
export declare function buildNudgeCommand(entityId: number, serial: number): {
    nudge: {
        entityId: number;
        serial: number;
    };
};
/** Build a Recall command targeting the given entity. */
export declare function buildRecallCommand(entityId: number, station: string, serial: number): {
    recall: {
        entityId: number;
        station: string;
        serial: number;
    };
};
/** Build a Recover command targeting the given entity. */
export declare function buildRecoverCommand(entityId: number, serial: number): {
    recover: {
        entityId: number;
        serial: number;
    };
};
/** Build a RequestLift command targeting the given entity. */
export declare function buildRequestLiftCommand(entityId: number, station: string, serial: number): {
    requestLift: {
        entityId: number;
        station: string;
        serial: number;
    };
};
