package com.clipsync.model;

import java.time.Instant;

public record DeviceInfo(
    String clientId,
    String displayName,
    String ipAddress,
    int port,
    boolean connected,
    Instant connectedAt,
    Instant lastActivity,
    long messagesSent,
    long messagesReceived,
    long bytesSent,
    long bytesReceived
) {}
