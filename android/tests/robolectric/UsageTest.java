package me.mongwoilabs.agora;
import android.app.*;
import android.content.*;
import android.view.View;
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
public class UsageTest {
 @Test public void countAndRestore()throws Exception{
   MainActivity app=Robolectric.buildActivity(MainActivity.class).setup().get();
   Team t=app.board();
   t.agents.get(0).account="PrivateNickname";
   t.agents.get(1).provider=t.agents.get(0).provider;
   app.render();
   for(String name:new String[]{"Researcher","Builder","Researcher","Researcher"})require(app.page,"Log run for "+name).performClick();
   assertEquals(4,t.usage.records.size());
   long now=System.currentTimeMillis();
   assertEquals("75%",t.usage.chart(t,7,0,now).rows.get(0).share(4));
   assertEquals(1,t.usage.chart(t,7,1,now).rows.size());
   assertEquals(2,t.usage.chart(t,7,2,now).rows.size());
   assertFalse(t.export().toString().contains("PrivateNickname"));
   assertFalse(t.export().toString().contains("localRuns"));
   assertEquals(0,Team.parse(t.usage.localState(t)).usage.records.size());
   app.save();
   MainActivity restored=Robolectric.buildActivity(MainActivity.class).setup().get();
   Team saved=restored.board();
   assertEquals("PrivateNickname",saved.agents.get(0).account);
   assertEquals(3,saved.usage.count(saved.agents.get(0)));
   require(restored.page,"Agent usage").performClick();
   View panel=ShadowDialog.getLatestDialog().getWindow().getDecorView();
   require(panel,"Undo run for Researcher").performClick();
   assertEquals(3,saved.usage.records.size());
   require(panel,"Clear project usage").performClick();
   ShadowAlertDialog.getLatestAlertDialog().getButton(AlertDialog.BUTTON_POSITIVE).performClick();
   ShadowLooper.idleMainLooper();
   assertEquals(0,saved.usage.records.size());
   assertEquals(3,saved.agents.size());
   System.out.println("PASS Android run shares, grouping, restart, private labels, export, undo and clear");
 }
 @Test public void openTeam(){
   MainActivity app=Robolectric.buildActivity(MainActivity.class).setup().get();
   app.board().brief="Do not transmit";
   require(app.page,"Open team").performClick();
   ShadowAlertDialog.getLatestAlertDialog().getButton(AlertDialog.BUTTON_POSITIVE).performClick();
   ShadowLooper.idleMainLooper();
   Intent result=org.robolectric.Shadows.shadowOf(app).getNextStartedActivity();
   assertEquals(1,result.getExtras().size());
   assertEquals(Arrays.asList("muse-web","manus-web","claude"),result.getStringArrayListExtra("team"));
   assertTrue(app.board().usage.records.isEmpty());
   System.out.println("PASS open team shares only service IDs, without logging a run");
 }
 @Test public void periods(){
   Team t=Team.starter("Test");
   long now=System.currentTimeMillis();
   t.usage.log(t.agents.get(0),now-12L*86400000);
   t.usage.log(t.agents.get(1),now);
   assertEquals(1,t.usage.chart(t,7,0,now).total);
   assertEquals(2,t.usage.chart(t,30,0,now).total);
   assertEquals(2,t.usage.chart(t,0,0,now).total);
 }
}
