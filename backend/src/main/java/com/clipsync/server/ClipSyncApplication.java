package com.clipsync.server;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.ComponentScan;

import com.clipsync.config.ClipSyncProperties;

@SpringBootApplication
@ComponentScan(basePackages = "com.clipsync")
@EnableConfigurationProperties(ClipSyncProperties.class)
public class ClipSyncApplication {
    public static void main(String[] args) {
        SpringApplication.run(ClipSyncApplication.class, args);
    }
}
