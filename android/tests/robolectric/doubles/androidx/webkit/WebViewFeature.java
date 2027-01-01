package androidx.webkit;
public class WebViewFeature {
 public static final String MULTI_PROFILE="MULTI_PROFILE";
 public static boolean isFeatureSupported(String f){return f.equals(MULTI_PROFILE);}
}
