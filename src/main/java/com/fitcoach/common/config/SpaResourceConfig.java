package com.fitcoach.common.config;

import java.io.IOException;
import java.time.Duration;
import java.util.List;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

/**
 * Sert l'application React depuis le meme processus que l'API (une seule adresse, pas de CORS, un seul
 * service a deployer). Le build du frontend est copie dans {@code classpath:/static} par le Dockerfile ; en
 * developpement ce dossier est absent et Vite sert l'interface seul.
 *
 * <p>Les routes de l'application ({@code /dashboard}, {@code /coach/<id>}...) n'existent que dans le
 * navigateur : toute adresse qui n'est ni un fichier ni une route du serveur renvoie {@code index.html}.
 * Les adresses d'API restent des 404 : une erreur d'API ne doit jamais ressembler a une page HTML.
 */
@Configuration
public class SpaResourceConfig implements WebMvcConfigurer {

    private static final String STATIC_ROOT = "classpath:/static/";

    /** Prefixes du serveur : jamais remplaces par la page d'accueil. */
    private static final List<String> SERVER_PREFIXES =
            List.of("api/", "uploads/", "actuator/", "v3/", "swagger-ui", "error");

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // Fichiers du build : leur nom contient un hash, ils ne changent jamais.
        registry.addResourceHandler("/assets/**")
                .addResourceLocations(STATIC_ROOT + "assets/")
                .setCacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable());

        // Tout le reste (index.html, sw.js, manifeste...) est revalide a chaque visite : une nouvelle version
        // ne doit jamais rester bloquee derriere un ancien service worker ou une ancienne page d'accueil.
        registry.addResourceHandler("/**")
                .addResourceLocations(STATIC_ROOT)
                .setCacheControl(CacheControl.noCache())
                .resourceChain(true)
                .addResolver(new SpaFallbackResolver());
    }

    static final class SpaFallbackResolver extends PathResourceResolver {

        @Override
        protected Resource getResource(String resourcePath, Resource location) throws IOException {
            Resource requested = location.createRelative(resourcePath);
            if (requested.exists() && requested.isReadable()) {
                return requested;
            }
            if (isApplicationRoute(resourcePath)) {
                Resource index = new ClassPathResource("static/index.html");
                return index.exists() ? index : null;
            }
            return null;
        }

        /** Une route du navigateur : ni prefixe du serveur, ni nom de fichier (pas de point dans le dernier segment). */
        static boolean isApplicationRoute(String resourcePath) {
            if (SERVER_PREFIXES.stream().anyMatch(resourcePath::startsWith)) {
                return false;
            }
            String last = resourcePath.substring(resourcePath.lastIndexOf('/') + 1);
            return !last.contains(".");
        }
    }
}
