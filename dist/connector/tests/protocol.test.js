"use strict";
// protocol.test.ts — unit tests for the WebSocket framing protocol
Object.defineProperty(exports, "__esModule", { value: true });
const protocol_1 = require("../src/protocol");
describe("protocol serialize/deserialize", () => {
    test("serializes auth message", () => {
        const msg = { type: "auth", apiKey: "ak_test_123", machineId: "machine-abc" };
        const line = (0, protocol_1.serialize)(msg);
        expect(line).toBe('{"type":"auth","apiKey":"ak_test_123","machineId":"machine-abc"}\n');
    });
    test("deserializes auth_ok", () => {
        const line = '{"type":"auth_ok","token":"jwt_abc"}\n';
        const msg = (0, protocol_1.deserialize)(line);
        expect(msg).not.toBeNull();
        expect(msg?.type).toBe("auth_ok");
        if (msg?.type === "auth_ok") {
            expect(msg.token).toBe("jwt_abc");
        }
    });
    test("deserializes job", () => {
        const line = '{"type":"job","jobId":"j1","id":"req_abc","entity":"Customer","op":"Query","params":{"ListID":"80000001"}}\n';
        const msg = (0, protocol_1.deserialize)(line);
        expect(msg?.type).toBe("job");
        if (msg?.type === "job") {
            expect(msg.jobId).toBe("j1");
            expect(msg.entity).toBe("Customer");
            expect(msg.op).toBe("Query");
        }
    });
    test("deserializes ping", () => {
        expect((0, protocol_1.deserialize)('{"type":"ping"}\n')?.type).toBe("ping");
    });
    test("returns null for invalid JSON", () => {
        expect((0, protocol_1.deserialize)("not json\n")).toBeNull();
    });
});
//# sourceMappingURL=protocol.test.js.map