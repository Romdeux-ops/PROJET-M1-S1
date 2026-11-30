package com.fitcoach.common.security;

/**
 * Politique de securite du contenu des pages servies par l'application : seul le code de l'application
 * s'execute (pas de script externe, pas de {@code eval}), et la page ne peut etre ni incluse dans un cadre
 * d'un autre site ni envoyer de donnees ailleurs que vers elle-meme.
 *
 * <p>La seule exception est le petit script de {@code frontend/index.html} qui applique le theme avant le
 * premier affichage (sinon la page clignote en clair) : il est autorise par son empreinte, pas par
 * {@code 'unsafe-inline'}. {@code ContentSecurityPolicyTests} verifie que l'empreinte correspond au fichier :
 * modifier ce script sans mettre a jour {@link #THEME_SCRIPT_HASH} casserait l'affichage, et le test le dit.
 */
public final class ContentSecurityPolicy {

    /** SHA-256 (base64) du contenu du script en ligne de frontend/index.html. */
    public static final String THEME_SCRIPT_HASH = "sha256-Vekw+n43bTKwo4V4KL7zlnUmqv9UStiXdIA3sjGJkCg=";

    private ContentSecurityPolicy() {}

    public static String policy() {
        return String.join(
                "; ",
                "default-src 'self'",
                "script-src 'self' '" + THEME_SCRIPT_HASH + "'",
                // Tailwind, Radix et les animations posent des styles en ligne : sans effet sur les scripts.
                "style-src 'self' 'unsafe-inline'",
                "img-src 'self' data: blob:",
                "font-src 'self' data:",
                "connect-src 'self'",
                "worker-src 'self'",
                "manifest-src 'self'",
                "object-src 'none'",
                "base-uri 'self'",
                "form-action 'self'",
                "frame-ancestors 'none'");
    }
}
