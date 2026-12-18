package com.clipsync.model;

import java.time.Instant;

public record NetworkEvent(
    String id,
    Instant timestamp,
    String sourceIp,
    String destinationIp,
    int sourcePort,
    int destinationPort,
    String protocol,
    long messageSize,
    String direction,
    String eventType,
    String description,
    String clientId
) {}
