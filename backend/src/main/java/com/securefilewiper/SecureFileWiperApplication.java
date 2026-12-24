package com.securefilewiper;

import com.securefilewiper.config.AppProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties(AppProperties.class)
public class SecureFileWiperApplication {

    public static void main(String[] args) {
        SpringApplication.run(SecureFileWiperApplication.class, args);
    }
}
