package com.clipsync.monitor;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentLinkedDeque;
import java.util.concurrent.atomic.AtomicLong;

import org.springframework.stereotype.Service;
import org.springframework.web.socket.WebSocketSession;

import com.clipsync.model.AnalyticsSnapshot;
import com.clipsync.model.ClipboardRecord;
import com.clipsync.model.DeviceInfo;
import com.clipsync.model.NetworkEvent;

@Service
public class MonitorService {

    private static final int MAX_EVENTS = 2000;
    private static final int MAX_MESSAGES = 500;

    private final ConcurrentLinkedDeque<NetworkEvent> events = new ConcurrentLinkedDeque<>();
    private final ConcurrentLinkedDeque<ClipboardRecord> messages = new ConcurrentLinkedDeque<>();
    private final List<WebSocketSession> sessions = Collections.synchronizedList(new ArrayList<>());

    private final AtomicLong messagesSent = new AtomicLong();
    private final AtomicLong messagesReceived = new AtomicLong();
    private final AtomicLong bytesTransferred = new AtomicLong();
    private final AtomicLong connections = new AtomicLong();
    private final AtomicLong disconnections = new AtomicLong();
    private final AtomicLong inboundEvents = new AtomicLong();
    private final AtomicLong outboundEvents = new AtomicLong();
    private final Map<String, TrafficBucket> trafficBuckets = Collections.synchronizedMap(new LinkedHashMap<>());

    public record TrafficBucket(long messages, long bytes) {}

    public NetworkEvent emit(String sourceIp, String destinationIp, int sourcePort, int destinationPort,
            long size, String direction, String eventType, String description, String clientId) {
        NetworkEvent event = new NetworkEvent(
            UUID.randomUUID().toString(),
            Instant.now(),
            sourceIp,
            destinationIp,
            sourcePort,
            destinationPort,
            "TCP",
            size,
            direction,
            eventType,
            description,
            clientId
        );
        events.addLast(event);
        while (events.size() > MAX_EVENTS) {
            events.pollFirst();
        }
        if ("INBOUND".equals(direction)) {
            inboundEvents.incrementAndGet();
        } else if ("OUTBOUND".equals(direction) || "BROADCAST".equals(direction)) {
            outboundEvents.incrementAndGet();
        }
        String minute = event.timestamp().toString().substring(0, 16);
        trafficBuckets.computeIfAbsent(minute, k -> new TrafficBucket(0, 0));
        trafficBuckets.compute(minute, (k, v) -> new TrafficBucket(v.messages() + 1, v.bytes() + size));
        broadcast(event);
        return event;
    }

    public ClipboardRecord recordMessage(ClipboardRecord record) {
        messages.addLast(record);
        while (messages.size() > MAX_MESSAGES) {
            messages.pollFirst();
        }
        messagesSent.incrementAndGet();
        bytesTransferred.addAndGet(record.sizeBytes());
        broadcast(record);
        return record;
    }

    public void incrementReceived(long bytes) {
        messagesReceived.incrementAndGet();
        bytesTransferred.addAndGet(bytes);
    }

    public void incrementConnections() { connections.incrementAndGet(); }
    public void incrementDisconnections() { disconnections.incrementAndGet(); }

    public List<NetworkEvent> getEvents() {
        return new ArrayList<>(events);
    }

    public List<ClipboardRecord> getMessages() {
        List<ClipboardRecord> copy = new ArrayList<>(messages);
        Collections.reverse(copy);
        return copy;
    }

    public long getMessagesSent() { return messagesSent.get(); }
    public long getMessagesReceived() { return messagesReceived.get(); }
    public long getBytesTransferred() { return bytesTransferred.get(); }
    public long getTotalConnections() { return connections.get(); }
    public long getTotalDisconnections() { return disconnections.get(); }
    public long getInboundEvents() { return inboundEvents.get(); }
    public long getOutboundEvents() { return outboundEvents.get(); }

    public void addSession(WebSocketSession session) {
        sessions.add(session);
    }

    public void removeSession(WebSocketSession session) {
        sessions.remove(session);
    }

    public void broadcast(Object payload) {
        synchronized (sessions) {
            for (WebSocketSession session : sessions) {
                if (session.isOpen()) {
                    try {
                        synchronized (session) {
                            session.sendMessage(new org.springframework.web.socket.TextMessage(
                                new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(payload)));
                        }
                    } catch (Exception ignored) {
                        sessions.remove(session);
                    }
                }
            }
        }
    }

    public AnalyticsSnapshot analytics(boolean serverOnline, int tcpPort, int connectedClients, List<DeviceInfo> devices) {
        List<AnalyticsSnapshot.TrafficPoint> points = new ArrayList<>();
        synchronized (trafficBuckets) {
            for (Map.Entry<String, TrafficBucket> entry : trafficBuckets.entrySet()) {
                points.add(new AnalyticsSnapshot.TrafficPoint(entry.getKey(), entry.getValue().messages(), entry.getValue().bytes()));
            }
        }
        List<AnalyticsSnapshot.DeviceActivity> activity = devices.stream()
            .map(d -> new AnalyticsSnapshot.DeviceActivity(d.clientId(), d.displayName(), d.messagesSent(), d.messagesReceived(), d.bytesSent() + d.bytesReceived()))
            .toList();
        Map<String, Long> eventCounts = new LinkedHashMap<>();
        for (NetworkEvent event : events) {
            eventCounts.merge(event.eventType(), 1L, Long::sum);
        }
        return new AnalyticsSnapshot(
            Instant.now(), serverOnline, tcpPort, connectedClients,
            connections.get(), disconnections.get(), messagesSent.get(), messagesReceived.get(),
            bytesTransferred.get(), points, activity, eventCounts, inboundEvents.get(), outboundEvents.get()
        );
    }
}
