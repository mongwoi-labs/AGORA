package me.mongwoilabs.agora;

import android.app.*;
import android.content.*;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.*;
import android.text.TextUtils;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import androidx.webkit.ProfileStore;
import androidx.webkit.WebViewStartUpConfig;
import androidx.webkit.WebViewStartUpResult;
import androidx.webkit.WebViewOutcomeReceiver;
import androidx.webkit.WebViewStartupException;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.util.*;
import static me.mongwoilabs.agora.MainActivity.*;
import static me.mongwoilabs.agora.Team.*;

/** Separate process. Only provider registry IDs cross the activity boundary. */
public final class SessionsActivity extends Activity {
    private static final int LIMIT = SESSION_LIMIT;
    private final List<Pane> panes = new ArrayList<>();
    private final String[] modes = {"Focus", "Pair", "Grid"};
    private int mode, selected;
    private SharedPreferences prefs;
    private FrameLayout deck;
    private LinearLayout controls, tabs;
    private TextView title;
    private boolean supported, initialized;
    private final ExecutorService webStart = Executors.newSingleThreadExecutor();
    private String requested;
    private ArrayList<String> team;

    @Override protected void onCreate(Bundle bundle) {
        super.onCreate(bundle);
        prefs = getSharedPreferences("session-slots-v1", MODE_PRIVATE);
        LinearLayout root = stack();
        root.setBackgroundColor(BG);
        root.setPadding(dp(6),0,dp(6),0);
        LinearLayout header = line();
        header.addView(button("‹ Board", false, this::boardPage));
        title = label("Sessions", 16, INK);
        title.setGravity(Gravity.CENTER);
        fill(header,title);
        header.addView(button("+ Panel", true, () -> chooseService()));
        root.addView(header);
        controls = line();
        root.addView(controls);
        tabs = line();
        HorizontalScrollView ribbon=new HorizontalScrollView(this);
        ribbon.setHorizontalScrollBarEnabled(true);
        ribbon.addView(tabs);
        root.addView(ribbon);
        deck = new FrameLayout(this);
        root.addView(deck, new LinearLayout.LayoutParams(FULL,0,1));
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 35) root.setOnApplyWindowInsetsListener((v,w)->{
            android.graphics.Insets i=w.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
            v.setPadding(i.left+dp(6),i.top,i.right+dp(6),i.bottom);
            return WindowInsets.CONSUMED;
        });
        deck.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,or,ob) -> {
            if(r-l!=or-ol || b-t!=ob-ot) arrange();
        });
        requested = getIntent().getStringExtra("provider");
        team=getIntent().getStringArrayListExtra("team");
        LinearLayout loading=stack();
        loading.setGravity(Gravity.CENTER);
        loading.addView(new ProgressBar(this));
        loading.addView(label("Checking browser profiles…",15,MUTED));
        deck.addView(loading);
        deck.post(this::startBrowser);
    }

    private void startBrowser(){
        if(isFinishing() || isDestroyed())return;
        try{
            WebViewStartUpConfig config=new WebViewStartUpConfig.Builder(webStart).build();
            WebViewCompat.startUpWebView(getApplicationContext(),config,
                new WebViewOutcomeReceiver<WebViewStartUpResult,WebViewStartupException>(){
                    @Override public void onResult(WebViewStartUpResult result){restore(true);}
                    @Override public void onError(WebViewStartupException error){restore(false);}
                });
        }catch(RuntimeException | LinkageError e){restore(false);}
        // Never leave the project inaccessible while a slow or broken WebView initializes.
        deck.postDelayed(()->{if(!initialized)restore(false);},30000);
    }

    private void restore(boolean started) {
        if(initialized || isFinishing() || isDestroyed())return;
        initialized=true;
        deck.removeAllViews();
        try {
            supported = started && WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE);
            if (supported) {
                WebView.setWebContentsDebuggingEnabled(false);
                removeUnused();
            }
        } catch (RuntimeException | LinkageError ignored) { supported = false; }
        for (int i=0;i<LIMIT;i++) {
            String key=prefs.getString("profile"+i,"");
            String[] entry=service(prefs.getString("provider"+i,""));
            if(!entry[2].isEmpty() && key.matches("agora_[0-9a-f-]{36}") &&
                panes.stream().noneMatch(p -> p.key.equals(key))) attach(key,entry);
        }
        selected=Math.max(0,Math.min(panes.size()-1,prefs.getInt("selected",0)));
        mode=Math.max(0,Math.min(2,prefs.getInt("layout",0)));
        refresh();
        handleRequest();
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        requested=intent.getStringExtra("provider");
        team=intent.getStringArrayListExtra("team");
        if(initialized)handleRequest();
    }

    private void handleRequest(){
        if(team==null){offer(requested);return;}
        List<String> providers=team;team=null;
        if(providers.isEmpty()||providers.size()>LIMIT)return;
        for(String id:providers)if(service(id)[2].isEmpty())return;
        if(!supported){
            new AlertDialog.Builder(this).setTitle("Separate sessions unavailable")
                .setMessage("This WebView does not support independent profiles. Use individual browser links instead. Browser links may share a sign-in.")
                .setPositiveButton("OK",null).show();return;
        }
        // Match distinct panels, including multiple accounts at the same service.
        List<Pane> available=new ArrayList<>(panes);
        List<String> needed=new ArrayList<>();
        for(String id:providers){
            Pane match=null;
            for(Pane pane:available)if(id.equals(pane.entry[0])){match=pane;break;}
            if(match==null)needed.add(id);else available.remove(match);
        }
        if(needed.size()+panes.size()>LIMIT){
            notice("Close unused panels first. Existing sessions are unchanged.");return;
        }
        Runnable display=()->{
            for(String id:needed)attach("agora_"+UUID.randomUUID(),service(id));
            mode=panes.size()>2?2:panes.size()==2?1:0;
            selected=needed.isEmpty()?0:panes.size()-needed.size();save();refresh();
            notice("Check each panel’s account before sending. No prompts sent.");
        };
        if(needed.isEmpty()){display.run();return;}
        StringBuilder detail=new StringBuilder("New, separate profiles will open for");
        for(String id:needed)detail.append("\n• ").append(Uri.parse(service(id)[2]).getHost());
        detail.append("\n\nMatching panels are reused in order. Sign-ins can persist until each panel closes. Submit tasks yourself.");
        new AlertDialog.Builder(this).setTitle("Open team sessions?").setMessage(detail.toString())
            .setNegativeButton("Cancel",null).setPositiveButton("Open",(d,i)->display.run()).show();
    }
    private void offer(String provider) {
        if(provider==null || service(provider)[2].isEmpty()) return;
        String[] entry=service(provider);
        List<String> labels=new ArrayList<>();
        List<Integer> positions=new ArrayList<>();
        for(int i=0;i<panes.size();i++) if(panes.get(i).entry[0].equals(provider)){
            labels.add("Panel "+(i+1)+" · "+entry[1]); positions.add(i);
        }
        if(panes.size()<LIMIT && supported) labels.add("New separate panel");
        labels.add("Open externally");
        new AlertDialog.Builder(this).setTitle("Open "+entry[1])
            .setItems(labels.toArray(new String[0]),(d,i)->{
                if(i<positions.size()) focus(positions.get(i));
                else if(i==labels.size()-1) external(entry);
                else create(entry);
            }).setNegativeButton("Cancel",null).show();
    }

    private void boardPage() {
        startActivity(new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_REORDER_TO_FRONT));
    }
    @Override public void onBackPressed() {
        if(!panes.isEmpty()) {
            Pane p=panes.get(selected);
            if(p.web!=null && p.web.canGoBack()){p.web.goBack();return;}
        }
        boardPage();
    }
    private void external(String[] entry) {
        try {startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(entry[2])).addCategory(Intent.CATEGORY_BROWSABLE));}
        catch(RuntimeException ignored){notice("No browser is available.");}
    }
    private void chooseService() {
        if(!initialized){
            notice("Checking profiles. You can use your browser while you wait.");
        }
        if(panes.size()>=LIMIT){ notice("Close a panel from its menu before adding another."); return; }
        String[] names=new String[SERVICES.length];
        for(int i=0;i<names.length;i++) names[i]=SERVICES[i][1];
        new AlertDialog.Builder(this).setTitle(supported?"Add a separate profile":"Open externally")
            .setItems(names,(d,i)->{if(supported)create(SERVICES[i]);else external(SERVICES[i]);})
            .setNegativeButton("Cancel",null).show();
    }
    private void create(String[] entry) {
        if(panes.size()>=LIMIT || !supported)return;
        String message="Open "+Uri.parse(entry[2]).getHost()+" in a separate profile on this device? Sign-ins may persist until you close this panel. Submit prompts yourself. Some services require an external browser.";
        new AlertDialog.Builder(this).setTitle(entry[1]+" · Panel "+(panes.size()+1))
            .setMessage(message).setNegativeButton("Cancel",null)
            .setNeutralButton("Browser",(d,i)->external(entry))
            .setPositiveButton("Open panel",(d,i)->{
                attach("agora_"+UUID.randomUUID(),entry);
                selected=panes.size()-1;
                mode=panes.size()==2?1:panes.size()>2?2:0;
                save(); refresh();
            }).show();
    }
    private void attach(String key, String[] entry) {
        Pane p=new Pane(key,entry);
        panes.add(p);
        deck.addView(p.box);
        p.box.setVisibility(View.GONE);
        if(!supported)p.load();
    }
    private void save() {
        SharedPreferences.Editor e=prefs.edit().clear().putInt("selected",selected).putInt("layout",mode);
        for(int i=0;i<panes.size();i++){
            e.putString("profile"+i,panes.get(i).key).putString("provider"+i,panes.get(i).entry[0]);
        }
        if(!e.commit())notice("Session changes could not be saved. Check device storage.");
    }
    private void removeUnused() {
        ProfileStore store=ProfileStore.getInstance();
        for(String name:store.getAllProfileNames()) {
            if(!name.startsWith("agora_") || prefs.getAll().containsValue(name))continue;
            try{store.deleteProfile(name);}
            catch(RuntimeException ignored){notice("Close AGORA and reopen Sessions to finish clearing a profile.");}
        }
    }
    private void close(Pane p){
        new AlertDialog.Builder(this).setTitle("Close "+p.entry[1]+" panel?")
            .setMessage("Remove this profile and its local sign-in data. Save any unsent text first. Your board stays on the device.")
            .setNegativeButton("Cancel",null).setPositiveButton("Close panel",(d,i)->{
                p.destroy(); deck.removeView(p.box); panes.remove(p);
                selected=Math.max(0,Math.min(panes.size()-1,selected));
                save();
                if(supported)removeUnused();
                else notice("Reopen Sessions with an updated WebView to clear stored profile data.");
                refresh();
            }).show();
    }
    private void focus(int index){selected=index;mode=0;save();refresh();}
    private void refresh(){
        controls.removeAllViews(); tabs.removeAllViews();
        title.setText(panes.isEmpty()?"Sessions":panes.size()+" / "+LIMIT+" tabs");
        if(panes.isEmpty()){
            deck.removeAllViews();
            LinearLayout welcome=stack();
            welcome.setGravity(Gravity.CENTER_VERTICAL);
            welcome.setPadding(dp(20),dp(12),dp(20),dp(12));
            welcome.addView(label(supported?"Your AI accounts":"External browser mode",24,INK));
            welcome.addView(label(supported?
                "Open up to 12 tabs, including different accounts with the same service. Each panel has its own sign-in. Paste and send tasks in the panel you choose.":
                "Separate profiles are unavailable right now. Update Android System WebView and restart AGORA to try again. External links use your browser’s current sign-in.",16,MUTED));
            welcome.addView(button(supported?"Add first panel":"Choose a service",true,this::chooseService));
            deck.addView(welcome);
            welcome.setTag("intro");
            return;
        }
        View intro=deck.findViewWithTag("intro");
        if(intro!=null)deck.removeView(intro);
        if(panes.size()<2)mode=0;
        if(panes.size()>1){
            for(int i=0;i<modes.length;i++){
                int k=i;
                fill(controls,button(modes[i],mode==i,()->{mode=k;save();refresh();}));
            }
            for(int i=0;i<panes.size();i++){
                int k=i;
                Button tab=button((i+1)+"  "+panes.get(i).entry[1],i==selected,
                    ()->{selected=k;save();refresh();});
                tab.setSingleLine(true); tab.setEllipsize(TextUtils.TruncateAt.END);
                LinearLayout.LayoutParams params=new LinearLayout.LayoutParams(AUTO,AUTO);
                params.setMargins(dp(2),dp(3),dp(2),dp(4));
                tabs.addView(tab,params);
                tab.setSelected(i==selected);
                if(i==selected)tab.post(()->tab.requestRectangleOnScreen(new android.graphics.Rect(0,0,tab.getWidth(),tab.getHeight()),true));
            }
        }
        arrange();
    }
    private void arrange() {
        int n=panes.size(), w=deck.getWidth(), h=deck.getHeight();
        if(n==0 || w==0 || h==0)return;
        int capacity=w>=dp(1050)&&h>=dp(580)?9:(w>=dp(720)&&h>=dp(400))||(n>=5&&w>=dp(335)&&h>=dp(500))?6:4;
        int start=mode==2?(selected/capacity)*capacity:0;
        int count=mode==0?1:mode==1?Math.min(2,n):Math.min(n-start,capacity);
        int cols=count==1?1:mode==2&&count>2?(w>=dp(720)&&count>=5?3:2):w>=h?2:1;
        int rows=(count+cols-1)/cols;
        for(int i=0;i<n;i++){
            Pane p=panes.get(i);
            int pos=mode==2?i-start:(i-selected+n)%n;
            boolean visible=pos>=0&&pos<count;
            if(!visible) {
                if(p.web!=null && p.box.getVisibility()==View.VISIBLE)p.web.onPause();
                p.box.setVisibility(View.GONE);
                continue;
            }
            if(p.web!=null && p.box.getVisibility()!=View.VISIBLE)p.web.onResume();
            p.box.setVisibility(View.VISIBLE);
            // Restoring a large team should start only the websites visible on this screen.
            if(p.web==null && p.body.getChildCount()==0)p.load();
            FrameLayout.LayoutParams layout=new FrameLayout.LayoutParams(
                w/cols-(cols>1?dp(3):0),h/rows-dp(3));
            layout.leftMargin=pos%cols*w/cols;
            layout.topMargin=pos/cols*h/rows;
            p.box.setLayoutParams(layout);
            p.box.setBackgroundColor(i==selected?0xFF173D30:SOFT);
            p.display();
        }
    }

    private final class Pane {
        final String key;
        final String[] entry;
        final LinearLayout box=stack();
        final FrameLayout body=new FrameLayout(SessionsActivity.this);
        final TextView address=label("",12,INK);
        WebView web;
        String host;
        Pane(String key,String[] entry){
            this.key=key; this.entry=entry;host=Uri.parse(entry[2]).getHost();
            LinearLayout bar=line();
            address.setSingleLine(true); address.setEllipsize(TextUtils.TruncateAt.MIDDLE);
            address.setGravity(Gravity.CENTER_VERTICAL);address.setMinimumHeight(dp(44));
            address.setOnClickListener(v->focus(panes.indexOf(this)));
            fill(bar,address);
            Button more=button("•••",false,this::options);
            more.setContentDescription("Panel menu for "+entry[1]);bar.addView(more);
            box.addView(bar);box.addView(body,new LinearLayout.LayoutParams(FULL,0,1));
        }
        void display(){
            address.setText((panes.indexOf(this)+1)+"  "+host);
            address.setContentDescription("Focus "+entry[1]+" at "+host);
        }
        void options(){
            int i=panes.indexOf(this);
            new AlertDialog.Builder(SessionsActivity.this).setTitle("Panel "+(i+1)+" · "+host)
                .setItems(new String[]{"Focus panel","Go back","Return to "+entry[1],"Open in browser","Close and clear profile"},(d,j)->{
                    if(j==0)focus(i);
                    if(j==1){if(web!=null&&web.canGoBack())web.goBack();else notice("No earlier page.");}
                    if(j==2){if(web==null)load();else web.loadUrl(entry[2]);}
                    if(j==3)external(entry);
                    if(j==4)close(this);
                }).show();
        }
        void destroy(){
            WebView old=web; web=null; body.removeAllViews();
            if(old!=null) old.destroy();
        }
        void failed(String reason){
            destroy();
            LinearLayout recovery=stack();
            recovery.setPadding(dp(10),dp(8),dp(10),dp(8));
            recovery.addView(label(reason,14,MUTED));
            if(supported)recovery.addView(button("Retry",false,this::load));
            recovery.addView(button("Open in browser",false,()->external(entry)));
            ScrollView scroll=new ScrollView(SessionsActivity.this);scroll.addView(recovery);body.addView(scroll);
        }
        void load(){
            if(!supported){failed("Separate profiles require a compatible Android System WebView.");return;}
            body.removeAllViews();
            try{
                web=new WebView(SessionsActivity.this);
                WebViewCompat.setProfile(web,key);
                if(!key.equals(WebViewCompat.getProfile(web).getName())){
                    failed("Could not verify this profile."); return;
                }
                WebSettings s=web.getSettings();
                s.setAllowFileAccess(false);s.setAllowContentAccess(false);
                s.setJavaScriptCanOpenWindowsAutomatically(false);s.setSupportMultipleWindows(true);
                s.setGeolocationEnabled(false);s.setSafeBrowsingEnabled(true);
                s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
                s.setDomStorageEnabled(true);s.setJavaScriptEnabled(true);
                web.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
                web.setWebChromeClient(new WebChromeClient(){
                    @Override public void onPermissionRequest(PermissionRequest request){request.deny();}
                });
                web.setWebViewClient(new WebViewClient(){
                    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r){
                        if(!r.isForMainFrame())return !"https".equalsIgnoreCase(r.getUrl().getScheme());
                        if(SessionPolicy.allows(entry[2],r.getUrl().toString()))return false;
                        notice("This link is outside the panel. Use the browser option in the panel menu.");
                        return true;
                    }
                    @Override public void onPageStarted(WebView v,String url,Bitmap icon){
                        if(v!=web)return;
                        if(!SessionPolicy.allows(entry[2],url)){
                            v.stopLoading(); v.post(()->{if(v==web)failed("This destination needs an external browser.");});return;
                        }
                        host=Uri.parse(url).getHost();display();
                    }
                    @Override public void onReceivedError(WebView v,WebResourceRequest req,WebResourceError e){
                        if(req.isForMainFrame()) body.post(()->{if(v==web)failed("Could not load "+entry[1]+". Check the connection or open it externally.");});
                    }
                    @Override public boolean onRenderProcessGone(WebView v,RenderProcessGoneDetail detail){
                        if(v==web)failed("This browser panel stopped. Your board is safe.");
                        return true;
                    }
                });
                body.addView(web);
                web.loadUrl(entry[2]);
            }catch(RuntimeException | LinkageError e){failed("This WebView could not start an isolated panel.");}
        }
    }
    @Override protected void onDestroy(){webStart.shutdown();for(Pane p:panes)p.destroy();super.onDestroy();}
    private void notice(String s){Toast.makeText(this,s,Toast.LENGTH_LONG).show();}
    private int dp(int n){return Math.round(getResources().getDisplayMetrics().density*n);}
    private LinearLayout line(){LinearLayout v=new LinearLayout(this);v.setGravity(Gravity.CENTER_VERTICAL);return v;}
    private LinearLayout stack(){LinearLayout v=line();v.setOrientation(LinearLayout.VERTICAL);return v;}
    private void fill(LinearLayout row,View v){
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(0,AUTO,1);
        p.setMargins(dp(2),dp(2),dp(2),dp(2));row.addView(v,p);
    }
    private TextView label(String value,int size,int color){
        TextView t=new TextView(this);t.setText(value);t.setTextSize(size);t.setTextColor(color);
        t.setPadding(dp(6),dp(8),dp(6),dp(8));return t;
    }
    private Button button(String value,boolean active,Runnable task){
        Button b=new Button(this);b.setAllCaps(false);b.setText(value);b.setTextSize(14);
        b.setTextColor(active?BG:INK);b.setMinWidth(0);b.setMinimumWidth(dp(48));b.setMinHeight(dp(48));b.setMinimumHeight(dp(48));
        b.setPadding(dp(8),dp(5),dp(8),dp(5));
        GradientDrawable g=new GradientDrawable();g.setCornerRadius(dp(10));g.setColor(active?JADE:SOFT);
        b.setSelected(active);
        b.setBackground(new android.graphics.drawable.RippleDrawable(
            android.content.res.ColorStateList.valueOf(0x4035DFA0),g,null));
        b.setOnClickListener(v->task.run());return b;
    }
}
