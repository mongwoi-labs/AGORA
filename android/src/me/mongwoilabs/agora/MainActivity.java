package me.mongwoilabs.agora;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Bundle;
import android.os.Build;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String HOME = "https://appassets.androidplatform.net/AGORA/";
    private static final int IMPORT = 10, EXPORT = 11;
    private WebView view;
    private ValueCallback<Uri[]> fileChooser;
    private String pending;

    private void message(String s) {
        Toast.makeText(this, s, Toast.LENGTH_LONG).show();
    }

    private WebResourceResponse blocked() {
        return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",
             Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    // Only packaged resources are eligible for WebView rendering. The app has no network permission.
    private WebResourceResponse local(Uri uri) {
        if (!uri.toString().startsWith(HOME)) return blocked();
        String path = uri.getPath();
        if (path == null || !path.startsWith("/AGORA/") || path.contains("..")
                || !path.matches("/[a-zA-Z0-9_./-]+")) return blocked();
        if (path.equals("/AGORA/")) path += "index.html";
        String mime;
        switch (path.substring(path.lastIndexOf('.')+1)) {
            case "html": mime="text/html"; break;
            case "js": mime="application/javascript"; break;
            case "wasm": mime="application/wasm"; break;
            case "css": mime="text/css"; break;
            case "png": mime="image/png"; break;
            case "svg": mime="image/svg+xml"; break;
            case "woff2": mime="font/woff2"; break;
            case "webmanifest": mime="application/manifest+json"; break;
            case "json": mime="application/json"; break;
            case "txt": mime="text/plain"; break;
            default: return blocked();
        }
        try {
            InputStream body=getAssets().open(path.substring(1));
            return new WebResourceResponse(mime, mime.startsWith("text/")?"UTF-8":null,200,"OK",
                Collections.singletonMap("X-Content-Type-Options","nosniff"),body);
        } catch (IOException e) { return blocked(); }
    }

    private void openProvider(Uri url) {
        if (!"https".equals(url.getScheme()) || url.getHost()==null || url.getUserInfo()!=null ||
                url.getPort()!=-1 || url.toString().length()>4096) {
            message("Choose a secure web address."); return;
        }
        new AlertDialog.Builder(this).setTitle("Open " + url.getHost() + "?")
            .setMessage("This site will open outside AGORA. Paste your prompt only after checking the destination.")
            .setNegativeButton("Cancel",null)
            .setPositiveButton("Open site",(d,which)->{
                try { startActivity(new Intent(Intent.ACTION_VIEW,url).addCategory(Intent.CATEGORY_BROWSABLE)); }
                catch (RuntimeException e) { message("No browser is available."); }
            }).show();
    }

    public final class Exporter {
        // The sole JS interface can only request a user-selected document. It cannot read files.
        @JavascriptInterface public void save(String filename,String body) {
            runOnUiThread(()->{
                if (isFinishing() || isDestroyed() || pending!=null || body==null || filename==null) return;
                if (body.length()>12*1024*1024) { message("Export is too large for this device.");return; }
                String suffix=filename.endsWith(".json")?".json":filename.endsWith(".md")?".md":".txt";
                String safe=filename.replaceAll("[^A-Za-z0-9_. -]","_");
                if (safe.length()>100 || safe.startsWith(".") || !safe.endsWith(suffix)) safe="AGORA-export"+suffix;
                Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(suffix.equals(".json")?"application/json":"text/plain").putExtra(Intent.EXTRA_TITLE,safe);
                pending=body;
                try { startActivityForResult(i,EXPORT); }
                catch (RuntimeException error) { pending=null; message("No document picker is available."); }
            });
        }
    }

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        view=new WebView(this);
        view.setBackgroundColor(0xff080a12);
        setContentView(view);
        if(Build.VERSION.SDK_INT>=35) view.setOnApplyWindowInsetsListener((v,w)->{
            Insets i=w.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
            v.setPadding(i.left,i.top,i.right,i.bottom);
            return WindowInsets.CONSUMED;
        });
        WebSettings s=view.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setBlockNetworkLoads(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportMultipleWindows(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        CookieManager.getInstance().setAcceptCookie(false);
        WebView.setWebContentsDebuggingEnabled(false);
        view.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){
                return r.getMethod().equals("GET") ? local(r.getUrl()) : blocked();
            }
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){
                String u=r.getUrl().toString();
                if (u.equals(HOME) || u.startsWith(HOME+"#")) return false;
                if (r.isForMainFrame()) openProvider(r.getUrl());
                return true;
            }
            @Override public void onReceivedError(WebView w,WebResourceRequest r,WebResourceError e){
                if (r.isForMainFrame()) message("Could not open the workspace. Check Android System WebView.");
            }
        });
        view.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> result,FileChooserParams options) {
                if(fileChooser!=null) fileChooser.onReceiveValue(null);
                fileChooser=result;
                try { startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),IMPORT); }
                catch (RuntimeException e) { result.onReceiveValue(null);fileChooser=null;message("No document picker is available."); }
                return true;
            }
        });
        view.addJavascriptInterface(new Exporter(),"AgoraExport");
        view.loadUrl(HOME);
    }

    @Override protected void onActivityResult(int req,int code,Intent data){
        super.onActivityResult(req,code,data);
        Uri doc=code==RESULT_OK && data!=null?data.getData():null;
        if(doc!=null && !"content".equals(doc.getScheme())) doc=null;
        if(req==IMPORT && fileChooser!=null) {
            fileChooser.onReceiveValue(doc==null?null:new Uri[]{doc});fileChooser=null;
        }
        if(req==EXPORT) {
            final String body=pending;pending=null;
            if(doc==null || body==null)return;
            final Uri output=doc;
            new Thread(()->{
                try(OutputStream out=getContentResolver().openOutputStream(output,"wt")){
                    if(out==null)throw new IOException();
                    out.write(body.getBytes(StandardCharsets.UTF_8));
                } catch (IOException|RuntimeException e) {
                    runOnUiThread(()->message("Could not save the export. Choose another location."));return;
                }
                runOnUiThread(()->message("Export saved."));
            }).start();
        }
    }

    @Override public void onBackPressed(){
        if(view.canGoBack()) view.goBack();else super.onBackPressed();
    }
    @Override protected void onDestroy(){
        if(fileChooser!=null)fileChooser.onReceiveValue(null);
        view.removeJavascriptInterface("AgoraExport");view.destroy();super.onDestroy();
    }
}
