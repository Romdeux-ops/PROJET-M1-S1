package com.fitcoach;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.head;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fitcoach.common.security.ContentSecurityPolicy;
import com.fitcoach.support.ApiClient;
import com.fitcoach.support.TestUsers.Registered;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/**
 * L'application React est servie par le meme processus que l'API : ses pages sont publiques, l'API reste
 * protegee et ses erreurs ne ressemblent jamais a une page HTML.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SpaServingTests {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void theHomePageIsPublicAndAlwaysRevalidated() throws Exception {
        // "/" est un transfert interne vers index.html (non suivi par MockMvc) : on verifie l'accueil et le fichier.
        mockMvc.perform(get("/")).andExpect(status().isOk());
        mockMvc.perform(get("/index.html"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("no-cache")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("page de test")));
    }

    @Test
    void browserRoutesFallBackToTheApplicationShell() throws Exception {
        for (String route : new String[] {"/dashboard", "/matching", "/coach/6d1e2f3a-0000-0000-0000-000000000000", "/login"}) {
            mockMvc.perform(get(route))
                    .andExpect(status().isOk())
                    .andExpect(content().string(org.hamcrest.Matchers.containsString("page de test")));
        }
    }

    @Test
    void hashedBuildFilesAreCachedForAYear() throws Exception {
        mockMvc.perform(get("/assets/app-test.js"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("immutable")))
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("max-age=31536000")));
    }

    @Test
    void aMissingFileIsA404NotTheHomePage() throws Exception {
        mockMvc.perform(get("/missing.js")).andExpect(status().isNotFound());
        mockMvc.perform(get("/assets/missing-0abc.js")).andExpect(status().isNotFound());
    }

    @Test
    void apiAddressesAreNeverReplacedByHtml() throws Exception {
        ApiClient api = new ApiClient(mockMvc);
        Registered user = api.register("ATHLETE");

        // Sans compte : refuse (l'API reste protegee). Avec un compte : 404 JSON, pas la page d'accueil.
        mockMvc.perform(get("/api/inexistant")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/users/me/profile")).andExpect(status().isUnauthorized());
        String body = api.get(user, "/api/inexistant").andExpect(status().isNotFound()).andReturn().getResponse().getContentAsString();
        assertThat(body).doesNotContain("page de test").doesNotContain("<html");
    }

    @Test
    void anEncodedApiAddressStaysProtected() throws Exception {
        // "%61" = "a" : Spring decode le chemin avant de choisir le controleur, la securite doit faire de meme.
        for (String path : new String[] {"/%61pi/catalog/exercises", "/ap%69/nutrition/foods", "/%61pi/users/me/profile"}) {
            mockMvc.perform(get(URI.create(path))).andExpect(status().isUnauthorized());
            mockMvc.perform(head(URI.create(path))).andExpect(status().isUnauthorized());
        }
    }

    @Test
    void onlyReadingIsPublicOutsideTheApi() throws Exception {
        mockMvc.perform(post("/dashboard")).andExpect(status().isUnauthorized());
    }

    @Test
    void pagesCarryASecurityPolicyAndStandardProtections() throws Exception {
        mockMvc.perform(get("/"))
                .andExpect(header().string("Content-Security-Policy", org.hamcrest.Matchers.containsString("frame-ancestors 'none'")))
                .andExpect(header().string("Content-Security-Policy", org.hamcrest.Matchers.containsString("script-src 'self'")))
                .andExpect(header().string("Content-Security-Policy", org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("unsafe-eval"))))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().exists("Referrer-Policy"));
    }

    @Test
    void theThemeScriptHashMatchesTheFrontendIndexFile() throws Exception {
        String html = Files.readString(Path.of("frontend/index.html"), StandardCharsets.UTF_8);
        Matcher inline = Pattern.compile("<script>(.*?)</script>", Pattern.DOTALL).matcher(html);
        assertThat(inline.find()).as("script de theme de frontend/index.html").isTrue();

        byte[] digest = MessageDigest.getInstance("SHA-256").digest(inline.group(1).getBytes(StandardCharsets.UTF_8));
        String hash = "sha256-" + Base64.getEncoder().encodeToString(digest);

        // Si ce test echoue : le script en ligne a change. Mettre a jour ContentSecurityPolicy.THEME_SCRIPT_HASH,
        // sans quoi le navigateur bloque le script et la page clignote en clair a chaque chargement.
        assertThat(ContentSecurityPolicy.THEME_SCRIPT_HASH).isEqualTo(hash);
        assertThat(html.split("<script>", -1).length - 1).as("un seul script en ligne autorise").isEqualTo(1);
    }
}
