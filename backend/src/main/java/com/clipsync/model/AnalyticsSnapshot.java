package com.clipsync.model;

import java.time.Instant;
import java.util.List;
import java.util.Map;

public record AnalyticsSnapshot(
    Instant timestamp,
    boolean serverOnline,
    int tcpPort,
    int connectedClients,
    long totalConnections,
    long totalDisconnections,
    long messagesSent,
    long messagesReceived,
    long bytesTransferred,
    List<TrafficPoint> trafficOverTime,
    List<DeviceActivity> clientActivity,
    Map<String, Long> eventTypeCounts,
    long inboundEvents,
    long outboundEvents
) {
    public record TrafficPoint(String time, long messages, long bytes) {}
    public record DeviceActivity(String clientId, String displayName, long sent, long received, long bytes) {}
}
