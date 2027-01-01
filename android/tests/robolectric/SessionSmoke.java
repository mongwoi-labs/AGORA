package me.mongwoilabs.agora;
import android.app.*;
import android.content.*;
import android.view.*;
import android.widget.*;
import java.util.*;
import java.lang.reflect.*;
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
public class SessionSmoke {
 private SessionsActivity sessions;
 private View page;
 private FrameLayout deck;
 private SharedPreferences prefs;
 private void start(int n) throws Exception {
   prefs=RuntimeEnvironment.getApplication().getSharedPreferences("session-slots-v1",0);
   SharedPreferences.Editor e=prefs.edit().clear();
   for(int i=0;i<n;i++){
     e.putString("provider"+i,"claude").putString("profile"+i,"agora_"+UUID.randomUUID());
   }
   e.commit();
   sessions=Robolectric.buildActivity(SessionsActivity.class).create().start().resume().get();
   page=sessions.getWindow().getDecorView();
   Method restore=SessionsActivity.class.getDeclaredMethod("restore",boolean.class);
   restore.setAccessible(true);restore.invoke(sessions,false);
   Field f=SessionsActivity.class.getDeclaredField("deck");f.setAccessible(true);
   deck=(FrameLayout)f.get(sessions);
   deck.layout(0,0,600,960);
 }
 private int visible(){
   int count=0;for(int i=0;i<deck.getChildCount();i++)if(deck.getChildAt(i).getVisibility()==View.VISIBLE)count++;
   return count;
 }
 @Test public void fallback()throws Exception{
   start(0);
   require(page,"External browser mode");
   require(page,"Choose a service").performClick();
   AlertDialog d=ShadowAlertDialog.getLatestAlertDialog();
   ((ShadowAlertDialog)org.robolectric.shadow.api.Shadow.extract(d)).clickOnItem(2);
   Intent out=((ShadowActivity)org.robolectric.shadow.api.Shadow.extract(sessions)).getNextStartedActivity();
   assertEquals("https://claude.ai/",out.getDataString());
   assertTrue(prefs.getAll().isEmpty());
   System.out.println("PASS unsupported WebView sends Claude to external browser without creating a shared profile");
 }
 @Test public void selectTwelfthTab()throws Exception {
   start(12);
   assertEquals(12,deck.getChildCount());
   require(page,"Grid").performClick();
   require(page,"12  Claude").performClick();
   assertEquals(View.GONE,deck.getChildAt(0).getVisibility());
   assertEquals(View.VISIBLE,deck.getChildAt(11).getVisibility());
   assertEquals(11,prefs.getInt("selected",-1));
   require(page,"Focus").performClick();
   assertEquals(1,visible());
   require(page,"Pair").performClick();
   assertEquals(2,visible());
 }
 @Test public void restoredPanelsWhileOffline()throws Exception {
   start(4);
   assertEquals(4,deck.getChildCount());
   for(int i=0;i<4;i++)require(deck.getChildAt(i),"Open in browser");
   assertEquals(1,visible());
   require(page,"Pair").performClick();
   assertEquals(2,visible());
   require(page,"Grid").performClick();
   assertEquals(4,visible());
   Set<String> positions=new HashSet<>();
   for(int i=0;i<4;i++){
     FrameLayout.LayoutParams p=(FrameLayout.LayoutParams)deck.getChildAt(i).getLayoutParams();
     positions.add(p.topMargin+"/"+p.leftMargin);
     assertTrue(p.leftMargin+p.width<=600 && p.topMargin+p.height<=960);
   }
   assertEquals(4,positions.size());
   require(page,"Focus").performClick();assertEquals(1,visible());
   require(page,"+ Panel").performClick();
   assertEquals(4,deck.getChildCount());
   require(deck.getChildAt(1),"Panel menu for Claude").performClick();
   ((ShadowAlertDialog)org.robolectric.shadow.api.Shadow.extract(ShadowAlertDialog.getLatestAlertDialog())).clickOnItem(4);
   ShadowAlertDialog.getLatestAlertDialog().getButton(AlertDialog.BUTTON_POSITIVE).performClick();
   ShadowLooper.idleMainLooper();
   assertEquals(3,deck.getChildCount());
   assertFalse(prefs.contains("profile3"));
   System.out.println("PASS restored four same-service slots in fallback mode, Focus/Pair/Grid layout, limit and close");
 }
}
