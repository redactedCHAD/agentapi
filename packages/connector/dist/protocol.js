"use strict";
// Protocol types for the WebSocket tunnel framing
// All messages are line-delimited JSON (newline-terminated).
Object.defineProperty(exports, "__esModule", { value: true });
exports.serialize = serialize;
exports.deserialize = deserialize;
/** Serialize a message to a newline-terminated JSON string. */
function serialize(msg) {
    return JSON.stringify(msg) + "\n";
}
/** Parse a received line into a typed message. Returns null on invalid JSON. */
function deserialize(line) {
    try {
        return JSON.parse(line);
    }
    catch {
        return null;
    }
}
//# sourceMappingURL=protocol.js.map