package com.clipsync.client;

import java.awt.HeadlessException;
import java.awt.Toolkit;
import java.awt.datatransfer.Clipboard;
import java.awt.datatransfer.DataFlavor;
import java.awt.datatransfer.StringSelection;
import java.awt.datatransfer.UnsupportedFlavorException;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.io.PrintWriter;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Scanner;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.clipsync.model.WireMessage;

public class ClipboardClient {

    private final String requestedName;
    private final String host;
    private final int port;
    private final String targetId;
    private final boolean clipboardEnabled;
    private final ObjectMapper mapper = new ObjectMapper()
        .registerModule(new JavaTimeModule())
        .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);

    private final AtomicReference<String> serverId = new AtomicReference<>("UNASSIGNED");
    private final AtomicBoolean connected = new AtomicBoolean(false);
    private final AtomicReference<String> suppressHash = new AtomicReference<>(null);
    private final AtomicReference<String> lastKnownHash = new AtomicReference<>(null);

    private volatile Socket socket;
    private volatile PrintWriter writer;
    private volatile Clipboard clipboard;
    private volatile boolean clipboardAvailable = false;

    public ClipboardClient(String requestedName, String host, int port, String targetId, boolean clipboardEnabled) {
        this.requestedName = requestedName;
        this.host = host;
        this.port = port;
        this.targetId = targetId == null ? "ALL" : targetId;
        this.clipboardEnabled = clipboardEnabled;
    }

    public static void main(String[] args) throws Exception {
        Map<String, String> options = parse(args);
        String name = options.getOrDefault("id", "Client");
        String host = options.getOrDefault("host", "127.0.0.1");
        int port = Integer.parseInt(options.getOrDefault("port", "5000"));
        String target = options.get("target");
        boolean clipboard = !options.containsKey("manual");
        ClipboardClient client = new ClipboardClient(name, host, port, target, clipboard);
        client.run();
    }

    static Map<String, String> parse(String[] args) {
        Map<String, String> options = new HashMap<>();
        for (int i = 0; i < args.length; i++) {
            if (args[i].startsWith("--") && i + 1 < args.length && !args[i + 1].startsWith("--")) {
                options.put(args[i].substring(2), args[i + 1]);
            } else if (args[i].startsWith("--")) {
                options.put(args[i].substring(2), "true");
            }
        }
        return options;
    }

    public void run() throws InterruptedException {
        initClipboard();
        Thread reader = new Thread(this::readLoop, "clipsync-client-reader");
        reader.setDaemon(true);
        reader.start();
        Thread manual = new Thread(this::manualLoop, "clipsync-client-input");
        manual.setDaemon(true);
        manual.start();

        Runtime.getRuntime().addShutdownHook(new Thread(this::disconnect));

        while (true) {
            if (!connected.get()) {
                if (connect()) {
                    connected.set(true);
                    System.out.println("[" + Instant.now() + "] Connected to " + host + ":" + port +
                        " as " + serverId.get() + " (name=" + requestedName + ")");
                } else {
                    Thread.sleep(3000);
                    continue;
                }
            }
            if (clipboardEnabled && clipboardAvailable && connected.get()) {
                pollClipboard();
            }
            Thread.sleep(350);
        }
    }

    private void initClipboard() {
        if (!clipboardEnabled) {
            System.out.println("[Clipboard] Manual mode: type text and press Enter to send.");
            return;
        }
        try {
            clipboard = Toolkit.getDefaultToolkit().getSystemClipboard();
            clipboardAvailable = true;
            String current = readClipboard();
            lastKnownHash.set(hash(current));
            System.out.println("[Clipboard] System clipboard access enabled.");
        } catch (HeadlessException | SecurityException | IllegalStateException e) {
            clipboardAvailable = false;
            System.out.println("[Clipboard] Automatic clipboard access unavailable (" + e.getMessage() +
                "). Use manual mode or type text and press Enter.");
        }
    }

    private boolean connect() {
        try {
            socket = new Socket();
            socket.setTcpNoDelay(true);
            socket.connect(new InetSocketAddress(host, port), 3000);
            writer = new PrintWriter(new OutputStreamWriter(socket.getOutputStream(), StandardCharsets.UTF_8), true);
            send(WireMessage.hello(requestedName, requestedName));
            return true;
        } catch (IOException e) {
            System.out.println("[" + Instant.now() + "] Connection failed: " + e.getMessage() + " - retrying...");
            return false;
        }
    }

    private void disconnect() {
        try {
            if (writer != null) send(WireMessage.bye(requestedName));
            if (socket != null) socket.close();
        } catch (Exception ignored) {}
        connected.set(false);
    }

    private void readLoop() {
        while (true) {
            try {
                if (socket == null || !connected.get()) {
                    Thread.sleep(500);
                    continue;
                }
                BufferedReader reader = new BufferedReader(new InputStreamReader(socket.getInputStream(), StandardCharsets.UTF_8));
                String line;
                while ((line = reader.readLine()) != null) {
                    WireMessage message = mapper.readValue(line, WireMessage.class);
                    handleMessage(message);
                }
                connected.set(false);
                System.out.println("[" + Instant.now() + "] Disconnected from server - reconnecting...");
            } catch (Exception e) {
                connected.set(false);
            }
        }
    }

    private void handleMessage(WireMessage message) {
        if ("HELLO".equals(message.type())) {
            serverId.set(message.content() != null ? message.content().replace("Connected as ", "") : "UNKNOWN");
            System.out.println("[Server] " + message.content());
        } else if ("CLIPBOARD".equals(message.type())) {
            System.out.println("[" + Instant.now() + "] Received from " + message.senderId() +
                " (message " + message.messageId() + "): " + preview(message.content()));
            if (clipboardEnabled && clipboardAvailable) {
                applyClipboard(message.content());
            }
        } else if ("ACK".equals(message.type())) {
            System.out.println("[Server] Message " + message.messageId() + " delivered");
        } else if ("ERROR".equals(message.type())) {
            System.out.println("[Server ERROR] " + message.content());
        }
    }

    private void pollClipboard() {
        String current = readClipboard();
        String currentHash = hash(current);
        String suppressed = suppressHash.get();
        if (suppressed != null && suppressed.equals(currentHash)) {
            suppressHash.set(null);
            lastKnownHash.set(currentHash);
            return;
        }
        if (currentHash.equals(lastKnownHash.get())) return;
        lastKnownHash.set(currentHash);
        if (current == null || current.isEmpty()) return;
        sendClipboard(current);
    }

    private void applyClipboard(String text) {
        IllegalStateException failure = null;
        for (int attempt = 0; attempt < 3; attempt++) {
            try {
                clipboard.setContents(new StringSelection(text), null);
                String appliedHash = hash(text);
                suppressHash.set(appliedHash);
                lastKnownHash.set(appliedHash);
                System.out.println("[Clipboard] Updated system clipboard (" + text.length() + " chars)");
                return;
            } catch (IllegalStateException e) {
                failure = e;
                try {
                    Thread.sleep(100);
                } catch (InterruptedException interrupted) {
                    Thread.currentThread().interrupt();
                    break;
                }
            }
        }
        System.out.println("[Clipboard] Could not write clipboard: " +
            (failure != null ? failure.getMessage() : "interrupted"));
    }

    private void manualLoop() {
        Scanner scanner = new Scanner(System.in, StandardCharsets.UTF_8);
        System.out.println("[Manual] Type text and press Enter to send. Type /quit to exit.");
        while (scanner.hasNextLine()) {
            String line = scanner.nextLine();
            if ("/quit".equalsIgnoreCase(line.trim())) {
                disconnect();
                System.exit(0);
            }
            if (!line.isBlank()) {
                sendClipboard(line);
            }
        }
    }

    private void sendClipboard(String text) {
        if (!connected.get() || writer == null) {
            System.out.println("[Local] Not connected - message dropped: " + preview(text));
            return;
        }
        send(WireMessage.clipboard(requestedName, targetId, text, UUID.randomUUID().toString()));
        System.out.println("[" + Instant.now() + "] Sent " + text.getBytes(StandardCharsets.UTF_8).length +
            " bytes to " + targetId + ": " + preview(text));
    }

    private void send(WireMessage message) {
        try {
            writer.write(mapper.writeValueAsString(message) + "\n");
            writer.flush();
        } catch (Exception e) {
            connected.set(false);
        }
    }

    private String readClipboard() {
        if (!clipboardAvailable) return null;
        try {
            Object data = clipboard.getData(DataFlavor.stringFlavor);
            return data instanceof String s ? s : null;
        } catch (UnsupportedFlavorException | IOException | IllegalStateException e) {
            return null;
        }
    }

    private static String hash(String value) {
        if (value == null) return "null";
        return Integer.toString(value.hashCode());
    }

    private static String preview(String text) {
        if (text == null) return "(empty)";
        String clean = text.replace("\n", " ").replace("\r", " ");
        return clean.length() > 80 ? clean.substring(0, 80) + "..." : clean;
    }
}
