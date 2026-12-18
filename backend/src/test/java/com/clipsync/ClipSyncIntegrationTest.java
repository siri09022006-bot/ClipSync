package com.clipsync;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.io.PrintWriter;
import java.net.Socket;
import java.net.SocketTimeoutException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;

import com.clipsync.model.NetworkEvent;
import com.clipsync.model.WireMessage;
import com.clipsync.server.TcpServer;
import com.fasterxml.jackson.databind.ObjectMapper;

@SpringBootTest(classes = com.clipsync.server.ClipSyncApplication.class, webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
    "clipsync.tcp.port=15001",
    "clipsync.tcp.host=127.0.0.1"
})
class ClipSyncIntegrationTest {

    @Autowired TestRestTemplate rest;
    @Autowired TcpServer tcpServer;
    @Autowired ObjectMapper mapper;

    @Test
    void serverStartsAndHealthReportsOnline() throws Exception {
        await(() -> tcpServer.isRunning());
        ResponseEntity<Map> response = rest.getForEntity("/api/health", Map.class);
        assertEquals(200, response.getStatusCode().value());
        assertEquals("ONLINE", response.getBody().get("status"));
        assertEquals(15001, response.getBody().get("tcpPort"));
    }

    @Test
    void twoClientsConnectAndExchangeClipboardOverTcp() throws Exception {
        await(() -> tcpServer.isRunning());
        try (Socket a = new Socket("127.0.0.1", 15001);
             Socket b = new Socket("127.0.0.1", 15001)) {
            PrintWriter wa = writer(a);
            PrintWriter wb = writer(b);
            BufferedReader ra = reader(a);
            BufferedReader rb = reader(b);

            String helloA = mapper.readValue(ra.readLine(), WireMessage.class).content();
            String helloB = mapper.readValue(rb.readLine(), WireMessage.class).content();
            assertTrue(helloA.contains("CLIENT-"));
            assertTrue(helloB.contains("CLIENT-"));

            wa.write(mapper.writeValueAsString(WireMessage.clipboard("A", "ALL", "hello from A", "m-1")) + "\n");
            wa.flush();

            WireMessage received = readUntil(rb, "CLIPBOARD", Duration.ofSeconds(5));
            assertEquals("hello from A", received.content());
            assertEquals("m-1", received.messageId());

            WireMessage ack = readUntil(ra, "ACK", Duration.ofSeconds(5));
            assertEquals("m-1", ack.messageId());

            wb.write(mapper.writeValueAsString(WireMessage.clipboard("B", "ALL", "reply from B", "m-2")) + "\n");
            wb.flush();
            WireMessage reply = readUntil(ra, "CLIPBOARD", Duration.ofSeconds(5));
            assertEquals("reply from B", reply.content());

            await(() -> tcpServer.getConnectedCount() == 2);
            ResponseEntity<Map> stats = rest.getForEntity("/api/stats", Map.class);
            assertEquals(2, stats.getBody().get("connectedClients"));
            assertTrue(((Number) stats.getBody().get("messagesSent")).longValue() >= 2);
        }
    }

    @Test
    void restEndpointsExposeRealServerData() throws Exception {
        await(() -> tcpServer.isRunning());
        ResponseEntity<String> events = rest.getForEntity("/api/monitor/events", String.class);
        assertEquals(200, events.getStatusCode().value());
        assertTrue(events.getBody().contains("SERVER_STARTED"));

        ResponseEntity<java.util.List<NetworkEvent>> typed = rest.exchange("/api/monitor/events",
            HttpMethod.GET, null, new ParameterizedTypeReference<java.util.List<NetworkEvent>>() {});
        assertTrue(typed.getBody().stream().anyMatch(e -> "TCP".equals(e.protocol())));

        ResponseEntity<String> devices = rest.getForEntity("/api/clients", String.class);
        assertEquals(200, devices.getStatusCode().value());
        ResponseEntity<String> messages = rest.getForEntity("/api/messages", String.class);
        assertEquals(200, messages.getStatusCode().value());
        ResponseEntity<String> analytics = rest.getForEntity("/api/analytics", String.class);
        assertEquals(200, analytics.getStatusCode().value());
    }

    @Test
    void clipboardForwardingIsExactlyOnceInBothDirections() throws Exception {
        await(() -> tcpServer.isRunning());
        try (Socket a = new Socket("127.0.0.1", 15001);
             Socket b = new Socket("127.0.0.1", 15001)) {
            PrintWriter wa = writer(a);
            PrintWriter wb = writer(b);
            BufferedReader ra = reader(a);
            BufferedReader rb = reader(b);

            mapper.readValue(ra.readLine(), WireMessage.class);
            mapper.readValue(rb.readLine(), WireMessage.class);

            wa.write(mapper.writeValueAsString(WireMessage.clipboard("A", "ALL", "forward once", "once-a")) + "\n");
            wa.flush();
            assertEquals("forward once", readUntil(rb, "CLIPBOARD", Duration.ofSeconds(5)).content());
            assertEquals("once-a", readUntil(ra, "ACK", Duration.ofSeconds(5)).messageId());
            assertNoLine(b, rb, Duration.ofSeconds(1));

            wb.write(mapper.writeValueAsString(WireMessage.clipboard("B", "ALL", "reverse once", "once-b")) + "\n");
            wb.flush();
            assertEquals("reverse once", readUntil(ra, "CLIPBOARD", Duration.ofSeconds(5)).content());
            assertEquals("once-b", readUntil(rb, "ACK", Duration.ofSeconds(5)).messageId());
            assertNoLine(a, ra, Duration.ofSeconds(1));
        }
    }

    private PrintWriter writer(Socket socket) throws Exception {
        return new PrintWriter(new OutputStreamWriter(socket.getOutputStream(), StandardCharsets.UTF_8), true);
    }

    private BufferedReader reader(Socket socket) throws Exception {
        return new BufferedReader(new InputStreamReader(socket.getInputStream(), StandardCharsets.UTF_8));
    }

    private WireMessage readUntil(BufferedReader reader, String type, Duration timeout) throws Exception {
        long deadline = System.currentTimeMillis() + timeout.toMillis();
        while (System.currentTimeMillis() < deadline) {
            String line = reader.readLine();
            if (line == null) Thread.sleep(20);
            else {
                WireMessage m = mapper.readValue(line, WireMessage.class);
                if (type.equals(m.type())) return m;
            }
        }
        throw new AssertionError("No " + type + " message received");
    }

    private void assertNoLine(Socket socket, BufferedReader reader, Duration timeout) throws Exception {
        socket.setSoTimeout((int) timeout.toMillis());
        try {
            reader.readLine();
            throw new AssertionError("Received duplicate message");
        } catch (SocketTimeoutException expected) {
            // Expected: no duplicate frame arrived within the timeout.
        }
    }

    private void await(java.util.function.BooleanSupplier condition) throws Exception {
        long deadline = System.currentTimeMillis() + 10000;
        while (System.currentTimeMillis() < deadline) {
            if (condition.getAsBoolean()) return;
            Thread.sleep(50);
        }
        throw new AssertionError("Condition not met in time");
    }
}
