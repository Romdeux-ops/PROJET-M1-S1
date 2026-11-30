package com.fitcoach.common.config;

import org.springframework.boot.web.server.MimeMappings;
import org.springframework.boot.web.server.WebServerFactoryCustomizer;
import org.springframework.boot.web.server.servlet.ConfigurableServletWebServerFactory;
import org.springframework.context.annotation.Configuration;

/**
 * Le manifeste de l'application installable ({@code manifest.webmanifest}) est servi en
 * {@code application/manifest+json} : le conteneur de servlets ne connait pas cette extension et le servait en
 * {@code application/octet-stream}, ce que certains navigateurs et audits (Lighthouse) signalent.
 */
@Configuration
public class WebManifestMimeConfig implements WebServerFactoryCustomizer<ConfigurableServletWebServerFactory> {

    @Override
    public void customize(ConfigurableServletWebServerFactory factory) {
        MimeMappings mappings = new MimeMappings();
        mappings.add("webmanifest", "application/manifest+json");
        factory.addMimeMappings(mappings);
    }
}
