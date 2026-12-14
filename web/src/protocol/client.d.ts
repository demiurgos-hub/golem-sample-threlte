import { GameClient } from "golem-engine";
export type { EntityLifecycle } from "golem-engine";
import { EntityManager } from "./EntityManager.js";
import { EventManager } from "./EventManager.js";
export { buildMoveCommand } from "./EntityManager.js";
export { buildNudgeCommand } from "./EntityManager.js";
export { buildRecallCommand } from "./EntityManager.js";
export { buildRecoverCommand } from "./EntityManager.js";
export { buildRequestLiftCommand } from "./EntityManager.js";
export { EventManager } from "./EventManager.js";
/** GameClient with the generated managers exposed as concrete types. */
export type Client = GameClient & {
    readonly entities: EntityManager;
    readonly events: EventManager;
};
/** Build and send a Move command using the default reliable delivery mode. */
export declare function sendMove(client: GameClient, entityId: number, dx: number, dz: number): void;
/** Build and send a Move command using reliable ordered delivery. */
export declare function sendMoveOrdered(client: GameClient, entityId: number, dx: number, dz: number): void;
/** Build and send a Nudge command using the default reliable delivery mode. */
export declare function sendNudge(client: GameClient, entityId: number, serial: number): void;
/** Build and send a Nudge command using reliable ordered delivery. */
export declare function sendNudgeOrdered(client: GameClient, entityId: number, serial: number): void;
/** Build and send a Recall command using the default reliable delivery mode. */
export declare function sendRecall(client: GameClient, entityId: number, station: string, serial: number): void;
/** Build and send a Recall command using reliable ordered delivery. */
export declare function sendRecallOrdered(client: GameClient, entityId: number, station: string, serial: number): void;
/** Build and send a Recover command using the default reliable delivery mode. */
export declare function sendRecover(client: GameClient, entityId: number, serial: number): void;
/** Build and send a Recover command using reliable ordered delivery. */
export declare function sendRecoverOrdered(client: GameClient, entityId: number, serial: number): void;
/** Build and send a RequestLift command using the default reliable delivery mode. */
export declare function sendRequestLift(client: GameClient, entityId: number, station: string, serial: number): void;
/** Build and send a RequestLift command using reliable ordered delivery. */
export declare function sendRequestLiftOrdered(client: GameClient, entityId: number, station: string, serial: number): void;
/** Create a Client wired to the generated EntityManager and protobuf codec. */
export declare function createClient(): Client;
