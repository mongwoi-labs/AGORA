package me.mongwoilabs.agora;

import android.app.Activity;
import android.net.Uri;
import android.os.Bundle;
import android.view.*;
import android.webkit.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.concurrent.*;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONObject;

/** Private local document. No navigation, remote scripts, board access or provider cookies. */
public final class ChatActivity extends Activity {
    private static final String ORIGIN="https://chat.agora.invalid";
    private static final String PAGE=ORIGIN+"/api-chat/index.html";
    private WebView web;
    private WebMessagePort port;
    private final ExecutorService worker=Executors.newSingleThreadExecutor();
    private volatile HttpsURLConnection connection;
    private volatile int generation;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        web=new WebView(this);
        web.setBackgroundColor(MainActivity.BG);
        web.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        web.setSaveEnabled(false);
        WebSettings settings=web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        settings.setDomStorageEnabled(false);
        settings.setGeolocationEnabled(false);
        settings.setSupportMultipleWindows(false);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest request){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest request){
                String url=request.getUrl().toString();
                String type=PAGE.equals(url)?"text/html":(ORIGIN+"/api-chat/chat.css").equals(url)?"text/css":
                    (ORIGIN+"/api-chat/chat.js").equals(url)?"text/javascript":(ORIGIN+"/brand/symbol.svg").equals(url)?"image/svg+xml":null;
                if(type!=null&&"GET".equals(request.getMethod())){
                    try {
                        return new WebResourceResponse(type,"utf-8",200,"OK",
                            Collections.singletonMap("Content-Security-Policy","connect-src 'none'; frame-ancestors 'none'"),
                            getAssets().open(url.substring(ORIGIN.length()+1)));
                    } catch(IOException ignored) { }
                }
                return new WebResourceResponse("text/plain","utf-8",403,"Forbidden",null,null);
            }
            @Override public void onPageFinished(WebView v,String url){
                if(port!=null||web==null||!PAGE.equals(url)||!PAGE.equals(v.getUrl()))return;
                WebMessagePort[] pair=v.createWebMessageChannel();
                port=pair[0];
                port.setWebMessageCallback(new WebMessagePort.WebMessageCallback(){
                    @Override public void onMessage(WebMessagePort unused, WebMessage message){
                        if(web==null||!PAGE.equals(web.getUrl()))return;
                        String input=message.getData();
                        if("close".equals(input)){finish();return;}
                        if("stop".equals(input)){stopRequest();return;}
                        if(input==null||input.length()>850000)return;
                        int turn=++generation;
                        worker.execute(()->post(input,turn));
                    }
                });
                v.postWebMessage(new WebMessage("ready",new WebMessagePort[]{pair[1]}),Uri.parse(ORIGIN));
            }
        });
        web.setOnApplyWindowInsetsListener((v,insets)->{
            v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
            return insets.consumeSystemWindowInsets();
        });
        setContentView(web);
        web.loadUrl(PAGE);
    }

    static boolean validEndpoint(String url){
        if(url.length()>1100||!url.matches("https://[a-zA-Z0-9.-]+(?::[0-9]+)?/[^\\s?#\\\\]+"))return false;
        try{
            URI uri=new URI(url);
            return uri.getHost()!=null&&uri.getUserInfo()==null&&uri.getPort()<=65535;
        }catch(URISyntaxException rejected){return false;}
    }

    private void post(String input,int turn){
        HttpsURLConnection conn=null;
        JSONObject result=new JSONObject();
        try {
            if(turn!=generation)return;
            JSONObject request=new JSONObject(input);
            result.put("id",request.getInt("id"));
            String url=request.getString("url"), token=request.getString("token");
            byte[] payload=request.getString("body").getBytes(StandardCharsets.UTF_8);
            if(!validEndpoint(url)||payload.length>400000||!token.matches("[!-~]{1,4096}"))throw new IOException();
            conn=(HttpsURLConnection)new URL(url).openConnection();
            connection=conn;
            if(turn!=generation)return;
            conn.setConnectTimeout(15000);
            conn.setReadTimeout(80000);
            conn.setInstanceFollowRedirects(false);
            conn.setUseCaches(false);
            conn.setDoOutput(true);
            conn.setRequestMethod("POST");
            conn.setRequestProperty("Content-Type","application/json");
            if(request.getBoolean("claude")){
                conn.setRequestProperty("x-api-key",token);
                conn.setRequestProperty("anthropic-version","2023-06-01");
            }else conn.setRequestProperty("Authorization","Bearer "+token);
            conn.setFixedLengthStreamingMode(payload.length);
            try(OutputStream out=conn.getOutputStream()){out.write(payload);}
            int status=conn.getResponseCode();
            result.put("status",status);
            if(status>=200&&status<300){
                try(InputStream in=conn.getInputStream(); ByteArrayOutputStream body=new ByteArrayOutputStream()){
                    int n;
                    byte[] bytes=new byte[8192];
                    while((n=in.read(bytes))!=-1){
                        if(turn!=generation)return;
                        if(body.size()+n>1048576){result.put("status",413);break;}
                        body.write(bytes,0,n);
                    }
                    if(result.getInt("status")!=413)result.put("text",body.toString("UTF-8"));
                }
            }
        }catch(Exception ignored){
            result.remove("status");
        }finally{
            connection=null;
            if(conn!=null)conn.disconnect();
        }
        runOnUiThread(()->{
            if(port!=null&&generation==turn)port.postMessage(new WebMessage(result.toString()));
        });
    }
    private void stopRequest(){
        generation++;
        HttpsURLConnection current=connection;
        if(current!=null)new Thread(current::disconnect).start();
    }
    @Override protected void onDestroy(){
        stopRequest();
        worker.shutdownNow();
        if(port!=null){port.close();port=null;}
        if(web!=null){web.stopLoading();web.destroy();web=null;}
        super.onDestroy();
    }
}
