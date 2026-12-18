package com.clipsync.model;

import java.time.Instant;

public record ClipboardRecord(
    String id,
    String senderId,
    String senderName,
    String targetId,
    String content,
    Instant timestamp,
    long sizeBytes
) {}
