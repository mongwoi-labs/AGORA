package me.mongwoilabs.agora;

import java.net.URI;
import java.util.Locale;

/** Only known provider surfaces and their account pages can occupy a panel. */
final class SessionPolicy {
    static boolean allows(String home, String target) {
        try {
            URI uri = new URI(target);
            String host = uri.getHost();
            if (home.isEmpty() || host == null || uri.getRawUserInfo() != null ||
                    !"https".equalsIgnoreCase(uri.getScheme()) || uri.getPort() != -1 ||
                    !host.equalsIgnoreCase(uri.getRawAuthority())) return false;
            String root = new URI(home).getHost();
            host = host.toLowerCase(Locale.ROOT);
            if (host.equals(root) || host.endsWith("." + root)) return true;
            switch (host) {
                case "accounts.google.com":
                case "appleid.apple.com":
                case "account.apple.com": return true;
                case "auth.openai.com":
                case "auth0.openai.com": return root.equals("chatgpt.com");
                case "login.live.com":
                case "login.microsoftonline.com":
                    return root.equals("copilot.microsoft.com") || root.equals("chatgpt.com");
                case "www.facebook.com":
                case "www.meta.com":
                case "accountscenter.meta.com":
                case "www.instagram.com": return root.equals("muse.ai");
                case "accounts.x.ai":
                case "x.com": return root.equals("grok.com");
                case "console.anthropic.com": return root.equals("claude.ai");
                default: return false;
            }
        } catch (Exception ignored) { return false; }
    }
}
