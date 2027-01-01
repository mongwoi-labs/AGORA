package me.mongwoilabs.agora;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** A ready prompt has an interview opening. User input is always inserted literally. */
final class LibraryText {
    private static final Pattern VARIABLE = Pattern.compile("\\{\\{([a-z_]+)\\}\\}");
    private final String template, opening;
    private final Map<String, String> values = new LinkedHashMap<>();

    LibraryText(String template, String opening) {
        this.template = template;
        this.opening = opening;
        Matcher m = VARIABLE.matcher(template);
        while (m.find()) values.put(m.group(1), "");
    }

    Iterable<String> fields() { return values.keySet(); }
    void put(String key, String value) { values.put(key, value.trim()); }
    static String label(String key) {
        return Character.toUpperCase(key.charAt(0)) + key.substring(1).replace('_',' ');
    }

    String render() {
        int filled = 0;
        for (String value : values.values()) if (!value.isEmpty()) filled++;
        int cut = template.indexOf("\n\n");
        if (filled == 0) return opening + template.substring(cut);
        StringBuffer out = new StringBuffer();
        Matcher vars = VARIABLE.matcher(template.substring(0,cut));
        while (vars.find()) {
            String key = vars.group(1);
            String value = values.get(key);
            vars.appendReplacement(out, Matcher.quoteReplacement(
                value.isEmpty() ? "[" + label(key) + "]" : value));
        }
        vars.appendTail(out);
        if (filled < values.size())
            out.append(" Ask me for the missing details in brackets before starting.");
        return out.append(template.substring(cut)).toString();
    }
}
