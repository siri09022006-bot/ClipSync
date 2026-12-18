package com.clipsync.monitor;

import java.time.Instant;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.clipsync.model.AnalyticsSnapshot;
import com.clipsync.model.ClipboardRecord;
import com.clipsync.model.DeviceInfo;
import com.clipsync.model.NetworkEvent;
import com.clipsync.server.TcpServer;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class MonitorController {

    private final TcpServer tcpServer;
    private final MonitorService monitorService;

    public MonitorController(TcpServer tcpServer, MonitorService monitorService) {
        this.tcpServer = tcpServer;
        this.monitorService = monitorService;
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        return Map.of(
            "status", tcpServer.isRunning() ? "ONLINE" : "OFFLINE",
            "serverName", "ClipSync Central TCP Server",
            "tcpPort", tcpServer.getPort(),
            "connectedClients", tcpServer.getConnectedCount(),
            "timestamp", Instant.now().toString(),
            "uptimeSeconds", 0
        );
    }

    @GetMapping("/clients")
    public java.util.List<DeviceInfo> clients() {
        return tcpServer.getDevices();
    }

    @GetMapping("/monitor/events")
    public java.util.List<NetworkEvent> events() {
        java.util.List<NetworkEvent> result = new java.util.ArrayList<>(monitorService.getEvents());
        java.util.Collections.reverse(result);
        return result;
    }

    @GetMapping("/analytics")
    public AnalyticsSnapshot analytics() {
        return monitorService.analytics(tcpServer.isRunning(), tcpServer.getPort(),
            tcpServer.getConnectedCount(), tcpServer.getDevices());
    }

    @GetMapping("/messages")
    public java.util.List<ClipboardRecord> messages() {
        return monitorService.getMessages();
    }

    @GetMapping("/stats")
    public Map<String, Object> stats() {
        return Map.of(
            "messagesSent", monitorService.getMessagesSent(),
            "messagesReceived", monitorService.getMessagesReceived(),
            "bytesTransferred", monitorService.getBytesTransferred(),
            "totalConnections", monitorService.getTotalConnections(),
            "totalDisconnections", monitorService.getTotalDisconnections(),
            "inboundEvents", monitorService.getInboundEvents(),
            "outboundEvents", monitorService.getOutboundEvents(),
            "connectedClients", tcpServer.getConnectedCount()
        );
    }

    @PostMapping("/send")
    public ResponseEntity<Map<String, Object>> send(@RequestBody Map<String, String> payload) {
        String content = payload.get("content");
        String target = payload.getOrDefault("targetId", "ALL");
        boolean sent = content != null && !content.isBlank() && tcpServer.sendFromDashboard(content, target);
        return ResponseEntity.ok(Map.of("success", sent));
    }

    @GetMapping("/clients/{id}/disconnect")
    public ResponseEntity<Map<String, Object>> disconnect(@PathVariable String id) {
        tcpServer.shutdownClient(id);
        return ResponseEntity.ok(Map.of("success", true, "clientId", id));
    }
}
