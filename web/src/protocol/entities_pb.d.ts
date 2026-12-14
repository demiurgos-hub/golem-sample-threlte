export declare class CourierState {
    entityId: number;
    posX: number;
    posY: number;
    posZ: number;
    revision: number;
    mine: boolean;
    heading: number;
    resetId: number;
    static encode(m: CourierState): Uint8Array;
    static decode(b: Uint8Array): CourierState;
}
export declare class CourierDelta {
    entityId: number;
    posX?: number;
    posY?: number;
    posZ?: number;
    revision: number;
    mine?: boolean;
    heading?: number;
    resetId?: number;
    static encode(m: CourierDelta): Uint8Array;
    static decode(b: Uint8Array): CourierDelta;
}
export declare class LiftState {
    entityId: number;
    posX: number;
    posY: number;
    posZ: number;
    revision: number;
    phase: string;
    occupied: boolean;
    trip: number;
    static encode(m: LiftState): Uint8Array;
    static decode(b: Uint8Array): LiftState;
}
export declare class LiftDelta {
    entityId: number;
    posX?: number;
    posY?: number;
    posZ?: number;
    revision: number;
    phase?: string;
    occupied?: boolean;
    trip?: number;
    static encode(m: LiftDelta): Uint8Array;
    static decode(b: Uint8Array): LiftDelta;
}
export declare class MaintenanceBotState {
    entityId: number;
    posX: number;
    posY: number;
    posZ: number;
    revision: number;
    activity: string;
    destination: string;
    route: string;
    pathXz: number[];
    heading: number;
    resetId: number;
    static encode(m: MaintenanceBotState): Uint8Array;
    static decode(b: Uint8Array): MaintenanceBotState;
}
export declare class MaintenanceBotDelta {
    entityId: number;
    posX?: number;
    posY?: number;
    posZ?: number;
    revision: number;
    activity?: string;
    destination?: string;
    route?: string;
    pathXz?: number[];
    heading?: number;
    resetId?: number;
    static encode(m: MaintenanceBotDelta): Uint8Array;
    static decode(b: Uint8Array): MaintenanceBotDelta;
}
export declare class ParcelState {
    entityId: number;
    posX: number;
    posY: number;
    posZ: number;
    revision: number;
    qX: number;
    qY: number;
    qZ: number;
    qW: number;
    resetId: number;
    static encode(m: ParcelState): Uint8Array;
    static decode(b: Uint8Array): ParcelState;
}
export declare class ParcelDelta {
    entityId: number;
    posX?: number;
    posY?: number;
    posZ?: number;
    revision: number;
    qX?: number;
    qY?: number;
    qZ?: number;
    qW?: number;
    resetId?: number;
    static encode(m: ParcelDelta): Uint8Array;
    static decode(b: Uint8Array): ParcelDelta;
}
export declare class EntityRemoved {
    entityId: number;
    revision: number;
    static encode(m: EntityRemoved): Uint8Array;
    static decode(b: Uint8Array): EntityRemoved;
}
export declare class EntityUpdate {
    courierState?: CourierState;
    courierDelta?: CourierDelta;
    liftState?: LiftState;
    liftDelta?: LiftDelta;
    maintenanceBotState?: MaintenanceBotState;
    maintenanceBotDelta?: MaintenanceBotDelta;
    parcelState?: ParcelState;
    parcelDelta?: ParcelDelta;
    entityRemoved?: EntityRemoved;
    static decode(b: Uint8Array): EntityUpdate;
}
export declare class MoveCommand {
    entityId: number;
    dx: number;
    dz: number;
    static encode(m: MoveCommand): Uint8Array;
}
export declare class NudgeCommand {
    entityId: number;
    serial: number;
    static encode(m: NudgeCommand): Uint8Array;
}
export declare class RecallCommand {
    entityId: number;
    station: string;
    serial: number;
    static encode(m: RecallCommand): Uint8Array;
}
export declare class RecoverCommand {
    entityId: number;
    serial: number;
    static encode(m: RecoverCommand): Uint8Array;
}
export declare class RequestLiftCommand {
    entityId: number;
    station: string;
    serial: number;
    static encode(m: RequestLiftCommand): Uint8Array;
}
export declare class ClientMessage {
    move?: MoveCommand;
    nudge?: NudgeCommand;
    recall?: RecallCommand;
    recover?: RecoverCommand;
    requestLift?: RequestLiftCommand;
    static encode(m: ClientMessage): Uint8Array;
}
export declare class ClientPacket {
    static encode(frames: Uint8Array[]): Uint8Array;
}
