export declare class ArrivalEvent {
    trip: number;
    static encode(m: ArrivalEvent): Uint8Array;
    static decode(b: Uint8Array): ArrivalEvent;
}
export declare class DecisionEvent {
    serial: number;
    accepted: boolean;
    reason: string;
    trip: number;
    static encode(m: DecisionEvent): Uint8Array;
    static decode(b: Uint8Array): DecisionEvent;
}
export declare class ServerEvent {
    arrival?: ArrivalEvent;
    decision?: DecisionEvent;
    static decode(b: Uint8Array): ServerEvent;
}
