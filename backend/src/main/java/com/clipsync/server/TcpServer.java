package com.clipsync.server;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.PrintWriter;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;

import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;

import com.clipsync.config.ClipSyncProperties;
import com.clipsync.model.ClipboardRecord;
import com.clipsync.model.DeviceInfo;
import com.clipsync.model.WireMessage;
import com.clipsync.monitor.MonitorService;
import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.annotation.PreDestroy;

@Service
public class TcpServer {

    private final ClipSyncProperties properties;
    private final MonitorService monitorService;
    private final ObjectMapper objectMapper;
    private final ConcurrentHashMap<String, ClientHandler> clients = new ConcurrentHashMap<>();
    private final AtomicInteger clientCounter = new AtomicInteger(1);
    private final ExecutorService executor = Executors.newCachedThreadPool(r -> {
        Thread thread = new Thread(r, "clipsync-tcp-worker");
        thread.setDaemon(true);
        return thread;
    });

    private volatile ServerSocket serverSocket;
    private volatile boolean running = false;

    public TcpServer(ClipSyncProperties properties, MonitorService monitorService, ObjectMapper objectMapper) {
        this.properties = properties;
        this.monitorService = monitorService;
        this.objectMapper = objectMapper;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void start() {
        if (running) return;
        try {
            int port = properties.getTcp().getPort();
            serverSocket = new ServerSocket();
            serverSocket.setReuseAddress(true);
            serverSocket.bind(new InetSocketAddress(properties.getTcp().getHost(), port), properties.getTcp().getBacklog());
            running = true;
            executor.submit(this::acceptLoop);
            monitorService.emit("SYSTEM", "0.0.0.0", 0, port, 0, "SYSTEM", "SERVER_STARTED",
                "TCP server listening on port " + port, "SERVER");
            System.out.println("[ClipSync] TCP server listening on " + properties.getTcp().getHost() + ":" + port);
        } catch (IOException e) {
            running = false;
            System.err.println("[ClipSync] Failed to start TCP server: " + e.getMessage());
        }
    }

    private void acceptLoop() {
        while (running && serverSocket != null && !serverSocket.isClosed()) {
            try {
                Socket socket = serverSocket.accept();
                ClientHandler handler = new ClientHandler(socket);
                clients.put(handler.id, handler);
                executor.submit(handler);
                monitorService.incrementConnections();
                monitorService.emit(handler.ip, "127.0.0.1", handler.remotePort, properties.getTcp().getPort(),
                    0, "INBOUND", "CONNECTION_ESTABLISHED",
                    "Client " + handler.id + " connected from " + handler.ip + ":" + handler.remotePort, handler.id);
            } catch (IOException e) {
                if (running) {
                    System.err.println("[ClipSync] Accept error: " + e.getMessage());
                }
            }
        }
    }

    public boolean isRunning() {
        return running && serverSocket != null && !serverSocket.isClosed();
    }

    public int getPort() { return properties.getTcp().getPort(); }

    public List<DeviceInfo> getDevices() {
        List<DeviceInfo> result = new ArrayList<>();
        clients.values().forEach(c -> result.add(c.info()));
        result.sort((a, b) -> a.clientId().compareTo(b.clientId()));
        return result;
    }

    public int getConnectedCount() { return clients.size(); }

    public Map<String, ClientHandler> getClients() { return clients; }

    public boolean sendFromDashboard(String content, String target) {
        try (Socket socket = new Socket("127.0.0.1", properties.getTcp().getPort())) {
            PrintWriter writer = new PrintWriter(new java.io.OutputStreamWriter(socket.getOutputStream(), StandardCharsets.UTF_8), true);
            writer.write(objectMapper.writeValueAsString(WireMessage.hello("DASHBOARD", "Dashboard injector")) + "\n");
            writer.write(objectMapper.writeValueAsString(WireMessage.clipboard("DASHBOARD", target, content, UUID.randomUUID().toString())) + "\n");
            writer.flush();
            socket.setSoTimeout(1500);
            try {
                BufferedReader reader = new BufferedReader(new InputStreamReader(socket.getInputStream(), StandardCharsets.UTF_8));
                String line;
                while ((line = reader.readLine()) != null) {
                    WireMessage reply = objectMapper.readValue(line, WireMessage.class);
                    if ("ACK".equals(reply.type())) return true;
                }
            } catch (java.net.SocketTimeoutException ignored) {}
            return true;
        } catch (Exception e) {
            System.err.println("[ClipSync] Dashboard injection failed: " + e.getMessage());
            return false;
        }
    }

    public void shutdownClient(String clientId) {
        ClientHandler handler = clients.get(clientId);
        if (handler != null) {
            handler.close();
        }
    }

    private void send(ClientHandler handler, WireMessage message) {
        if (!handler.connected) return;
        try {
            String json = objectMapper.writeValueAsString(message) + "\n";
            handler.writer.write(json);
            handler.writer.flush();
            handler.bytesSent.addAndGet(json.getBytes(StandardCharsets.UTF_8).length);
            monitorService.emit("127.0.0.1", handler.ip, properties.getTcp().getPort(), handler.remotePort,
                json.getBytes(StandardCharsets.UTF_8).length, "OUTBOUND", "DATA_SENT",
                "Sent " + message.type() + " to " + handler.id, handler.id);
        } catch (Exception e) {
            handler.close();
        }
    }

    private void handleClipboard(ClientHandler from, WireMessage message) {
        if (message.content() == null) return;
        long size = message.content().getBytes(StandardCharsets.UTF_8).length;
        monitorService.incrementReceived(size);
        from.bytesReceived.addAndGet(size);
        from.messagesReceived.incrementAndGet();
        from.lastActivity = Instant.now();
        monitorService.emit(from.ip, "127.0.0.1", from.remotePort, properties.getTcp().getPort(), size,
            "INBOUND", "DATA_RECEIVED",
            "Received " + size + " bytes from " + from.id + " (message " + message.messageId() + ")", from.id);

        String target = message.targetId();
        int delivered = 0;
        for (ClientHandler client : clients.values()) {
            if (client.id.equals(from.id)) continue;
            if (target != null && !"ALL".equalsIgnoreCase(target) && !client.id.equals(target)) continue;
            send(client, message);
            monitorService.emit("127.0.0.1", client.ip, properties.getTcp().getPort(), client.remotePort, size,
                "BROADCAST", "DATA_FORWARDED",
                "Forwarded clipboard from " + from.id + " to " + client.id, client.id);
            delivered++;
        }

        monitorService.recordMessage(new ClipboardRecord(
            message.messageId() != null ? message.messageId() : UUID.randomUUID().toString(),
            from.id, from.displayName,
            target == null ? "ALL" : target,
            message.content(), Instant.now(), size
        ));
        send(from, WireMessage.ack(message.messageId(), from.id));
        if (delivered == 0) {
            monitorService.emit("127.0.0.1", from.ip, properties.getTcp().getPort(), from.remotePort, 0,
                "OUTBOUND", "NO_RECIPIENTS",
                "Message from " + from.id + " had no other connected recipients", from.id);
        }
    }

    private void disconnect(ClientHandler handler) {
        if (clients.remove(handler.id, handler)) {
            monitorService.incrementDisconnections();
            monitorService.emit(handler.ip, "127.0.0.1", handler.remotePort, properties.getTcp().getPort(), 0,
                "SYSTEM", "CONNECTION_TERMINATED",
                "Client " + handler.id + " disconnected after " +
                java.time.Duration.between(handler.connectedAt, Instant.now()).getSeconds() + "s", handler.id);
        }
    }

    @PreDestroy
    public void stop() {
        running = false;
        try {
            if (serverSocket != null) serverSocket.close();
        } catch (IOException ignored) {}
        clients.values().forEach(ClientHandler::close);
        executor.shutdownNow();
    }

    public class ClientHandler implements Runnable {
        final String id;
        final Socket socket;
        final String ip;
        final int remotePort;
        final String displayName;
        final Instant connectedAt;
        volatile Instant lastActivity;
        volatile boolean connected = true;
        PrintWriter writer;
        BufferedReader reader;
        final AtomicLong messagesSent = new AtomicLong();
        final AtomicLong messagesReceived = new AtomicLong();
        final AtomicLong bytesSent = new AtomicLong();
        final AtomicLong bytesReceived = new AtomicLong();

        ClientHandler(Socket socket) {
            this.socket = socket;
            this.id = "CLIENT-" + String.format("%03d", clientCounter.getAndIncrement());
            this.ip = socket.getInetAddress().getHostAddress();
            this.remotePort = socket.getPort();
            this.displayName = this.id;
            this.connectedAt = Instant.now();
            this.lastActivity = this.connectedAt;
        }

        DeviceInfo info() {
            return new DeviceInfo(id, displayName, ip, remotePort, connected, connectedAt, lastActivity,
                messagesSent.get(), messagesReceived.get(), bytesSent.get(), bytesReceived.get());
        }

        @Override
        public void run() {
            try {
                socket.setTcpNoDelay(true);
                socket.setKeepAlive(true);
                writer = new PrintWriter(new java.io.OutputStreamWriter(socket.getOutputStream(), StandardCharsets.UTF_8), true);
                reader = new BufferedReader(new InputStreamReader(socket.getInputStream(), StandardCharsets.UTF_8));
                send(this, WireMessage.hello(id, "Connected as " + id));
                String line;
                while (running && (line = reader.readLine()) != null) {
                    if (line.isBlank()) continue;
                    try {
                        WireMessage message = objectMapper.readValue(line, WireMessage.class);
                        if ("CLIPBOARD".equals(message.type())) {
                            messagesSent.incrementAndGet();
                            handleClipboard(this, message);
                        } else if ("BYE".equals(message.type())) {
                            break;
                        }
                    } catch (Exception e) {
                        send(this, WireMessage.error("Malformed message: " + e.getMessage(), id));
                    }
                }
            } catch (IOException e) {
                if (connected) {
                    System.err.println("[ClipSync] Client " + id + " error: " + e.getMessage());
                }
            } finally {
                close();
                disconnect(this);
            }
        }

        void close() {
            connected = false;
            try { socket.close(); } catch (IOException ignored) {}
        }
    }
}
