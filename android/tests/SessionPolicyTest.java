package me.mongwoilabs.agora;
public final class SessionPolicyTest {
    public static void main(String[] args) {
        String home = "https://chatgpt.com/";
        for (String valid : new String[]{home, "https://chatgpt.com/c/7?q=private", "https://auth.openai.com/", "https://accounts.google.com/"}) {
            if(!SessionPolicy.allows(home,valid)) throw new AssertionError(valid);
        }
        for (String invalid : new String[]{"", "http://chatgpt.com", "file:///data", "content://local/", "data:text/html,ignored", "javascript:void(0)", "intent://host", "https://chatgpt.com.attacker.test/", "https://badchatgpt.com", "https://chatgpt.com@attacker.test", "https://user@chatgpt.com", "https://chatgpt.com:8080", "https://chatgpt.com%2fattacker.test", "https://www.meta.com", "https://chatgpt.com\\@outside.example"}) {
            if(SessionPolicy.allows(home,invalid)) throw new AssertionError(invalid);
        }
        if(SessionPolicy.allows("",home)||SessionPolicy.allows("https://claude.ai/","https://auth.openai.com/"))throw new AssertionError("wrong origin");
        System.out.println("Android navigation policy passed");
    }
}
