import type { SyncedEntity } from "./EntityManager.js";
import type { EntityManagerLike, Unsubscribe } from "golem-engine";
import type { ArrivalEvent, DecisionEvent } from "./events_pb.js";
import { ServerEvent } from "./events_pb.js";
/** Manages server-to-client events and dispatches incoming ServerEvent messages. */
export declare class EventManager {
    private _entities;
    private _onArrival;
    private _onDecision;
    constructor(entities: EntityManagerLike);
    /** Register a handler for the global Arrival event. Returns an unsubscribe function. */
    onArrival(fn: (e: ArrivalEvent) => void): () => void;
    /** Register a handler for the session Decision event. Returns an unsubscribe function. */
    onDecision(fn: (e: DecisionEvent) => void): () => void;
    /** Subscribe to every entity-targeted event in schema order. */
    subscribeEntityEvents(dispatch: (entity: SyncedEntity, eventName: string, event: unknown) => void): Unsubscribe;
    /** Process a decoded ServerEvent from the server. */
    applyUpdate(update: ServerEvent): void;
    /** @internal — decode and dispatch a raw ServerEvent frame. */
    applyRaw(bytes: Uint8Array): void;
}
