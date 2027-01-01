package me.mongwoilabs.agora;
import android.app.*;
import android.content.*;
import android.view.*;
import android.webkit.WebView;
import androidx.webkit.*;
import java.lang.reflect.Proxy;
import java.util.*;
import org.junit.*;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.*;
import org.robolectric.shadows.*;
import static org.junit.Assert.*;
import static me.mongwoilabs.agora.BoardSmoke.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=35,manifest=Config.NONE)
@GraphicsMode(GraphicsMode.Mode.LEGACY)
@LooperMode(LooperMode.Mode.PAUSED)
public class ProfileFlow {
 private View page;
 private SessionsActivity activity;
 @Before public void setUp(){
  WebViewCompat.mismatch=false;WebViewCompat.names.clear();
  activity=Robolectric.buildActivity(SessionsActivity.class).setup().get();
  page=activity.getWindow().getDecorView();
  ShadowLooper.idleMainLooper();
  require(page,"Your AI accounts");
 }
 private void addClaude(){
  require(page,"+ Panel").performClick();
  ((ShadowAlertDialog)org.robolectric.shadow.api.Shadow.extract(ShadowAlertDialog.getLatestAlertDialog())).clickOnItem(2);
  ShadowAlertDialog.getLatestAlertDialog().getButton(AlertDialog.BUTTON_POSITIVE).performClick();
  ShadowLooper.idleMainLooper();
 }
 @Test public void assignProfiles(){
  for(int i=0;i<12;i++)addClaude();
  assertEquals(12,WebViewCompat.names.size());
  assertEquals(12,new HashSet<>(WebViewCompat.names.values()).size());
  for(WebView w:WebViewCompat.names.keySet()){
   assertEquals("https://claude.ai/",w.getUrl());
   assertFalse(w.getSettings().getAllowFileAccess());
   assertFalse(w.getSettings().getAllowContentAccess());
  }
  require(page,"Grid");require(page,"Pair");require(page,"Focus");
  System.out.println("PASS app requested 12 distinct same-site profiles before navigation (AndroidX test double)");
 }
 @Test public void refuseWrongProfile(){
  WebViewCompat.mismatch=true;addClaude();
  require(page,"Could not verify this profile.");
  require(page,"Open in browser");
  System.out.println("PASS refused mismatched profile before navigation (AndroidX test double)");
 }

 @Test public void openTeamAndReuse(){
   Intent team=new Intent().putStringArrayListExtra("team",new ArrayList<>(Arrays.asList("claude","claude","gemini","chatgpt")));
   activity.onNewIntent(team);
   assertEquals(0,WebViewCompat.names.size());
   ShadowAlertDialog.getLatestAlertDialog().getButton(AlertDialog.BUTTON_POSITIVE).performClick();
   ShadowLooper.idleMainLooper();
   assertEquals(4,WebViewCompat.names.size());
   assertEquals(4,new HashSet<>(WebViewCompat.names.values()).size());
   activity.onNewIntent(team);
   assertEquals(4,WebViewCompat.names.size());
   activity.onNewIntent(new Intent().putStringArrayListExtra("team",new ArrayList<>(Arrays.asList("claude","manus-web"))));
   assertEquals(4,WebViewCompat.names.size());
   System.out.println("PASS team opens after confirmation, preserves separate accounts, reuses slots and awaits confirmation for new ones");
 }
}
