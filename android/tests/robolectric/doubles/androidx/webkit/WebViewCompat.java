package androidx.webkit;
import android.webkit.WebView;
import android.content.Context;
import java.util.*;
import java.lang.reflect.Proxy;
public class WebViewCompat {
  public static boolean mismatch;
  public static final Map<WebView,String> names=new IdentityHashMap<>();
  public static void setProfile(WebView view,String key){if(view.getUrl()!=null)throw new AssertionError("Late profile assignment");names.put(view,key);}
  public static Profile getProfile(WebView view){
   return (Profile)Proxy.newProxyInstance(Profile.class.getClassLoader(),new Class[]{Profile.class},(p,m,a)->mismatch?"wrong":names.get(view));
  }
  public static void startUpWebView(Context c,WebViewStartUpConfig o,WebViewOutcomeReceiver<WebViewStartUpResult,WebViewStartupException> result){result.onResult(null);}
}
