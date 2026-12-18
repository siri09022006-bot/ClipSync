package com.clipsync.monitor;

import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import com.fasterxml.jackson.databind.ObjectMapper;

@Component
public class MonitorWebSocketHandler extends TextWebSocketHandler {

    private final MonitorService monitorService;
    private final ObjectMapper objectMapper;

    public MonitorWebSocketHandler(MonitorService monitorService, ObjectMapper objectMapper) {
        this.monitorService = monitorService;
        this.objectMapper = objectMapper;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        monitorService.addSession(session);
        session.sendMessage(new TextMessage(objectMapper.writeValueAsString(java.util.Map.of(
            "type", "CONNECTED",
            "message", "Live monitoring stream active"
        ))));
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        monitorService.removeSession(session);
    }
}
