package com.clipsync.model;

import java.time.Instant;

public record WireMessage(
    String type,
    String senderId,
    String targetId,
    String content,
    String messageId,
    Instant timestamp,
    String status
) {
    public static WireMessage hello(String senderId, String content) {
        return new WireMessage("HELLO", senderId, "SERVER", content, null, Instant.now(), null);
    }

    public static WireMessage clipboard(String senderId, String targetId, String content, String messageId) {
        return new WireMessage("CLIPBOARD", senderId, targetId, content, messageId, Instant.now(), null);
    }

    public static WireMessage ack(String messageId, String senderId) {
        return new WireMessage("ACK", "SERVER", senderId, null, messageId, Instant.now(), "DELIVERED");
    }

    public static WireMessage error(String message, String targetId) {
        return new WireMessage("ERROR", "SERVER", targetId, message, null, Instant.now(), "ERROR");
    }

    public static WireMessage bye(String senderId) {
        return new WireMessage("BYE", senderId, "SERVER", null, null, Instant.now(), null);
    }
}
