package me.mongwoilabs.agora;

import android.view.View;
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
public class TeamRunTest {
 @Test public void relayResumesAndRecordsOnlyCompletedWork()throws Exception{
  MainActivity app=Robolectric.buildActivity(MainActivity.class).setup().get();
  Team t=app.board();t.agents.get(0).account="PrivateLabel";t.agents.get(0).answer="Original";
  require(app.page,"Run team").performClick();
  View body=ShadowDialog.getLatestDialog().getWindow().getDecorView();
  require(body,"Relay").performClick();
  field(body,"Goal for this run").setText("Make a documentary");
  require(body,"Start relay").performClick();
  assertEquals("",t.run.prompt(1));assertFalse(t.run.open(1));
  View save=require(body,"Save result & continue");
  assertFalse(save.isEnabled());
  field(body,"Agent result").setText("First source");
  save.performClick();save.performClick();
  assertEquals(1,t.usage.records.size());
  assertTrue(t.run.prompt(1).contains("First source"));
  assertFalse(t.run.prompt(1).contains("PrivateLabel"));
  field(body,"Agent result").setText("DraftOnly");app.save();
  assertFalse(t.run.report().contains("DraftOnly"));
  MainActivity next=Robolectric.buildActivity(MainActivity.class).setup().get();
  require(next.page,"Resume run 1/3").performClick();
  body=ShadowDialog.getLatestDialog().getWindow().getDecorView();
  assertEquals("DraftOnly",field(body,"Agent result").getText().toString());
  field(body,"Agent result").setText("Movie script");require(body,"Save result & continue").performClick();
  t=next.board();
  assertTrue(t.run.prompt(2).contains("Movie script"));assertFalse(t.run.prompt(2).contains("First source"));
  field(body,"Agent result").setText("Final cut");require(body,"Save result & finish").performClick();
  assertEquals(3,t.usage.records.size());assertEquals(3,t.run.done());
  assertEquals("Original",t.agents.get(0).answer);
  assertTrue(t.run.report().contains("Final cut"));assertFalse(t.run.report().contains("PrivateLabel"));
  assertFalse(t.export().toString().contains("Final cut"));assertFalse(t.export().toString().contains("PrivateLabel"));
  assertNull(Team.parse(t.usage.localState(t)).run);
  require(body,"Export report").performClick();assertEquals(t.run.report(),next.pending);
 }
 @Test public void parallelIsIndependentAndStaleWorkCannotLog(){
  Team t=Team.starter("Plan"),other=Team.starter("Other");
  TeamRun r=t.run=TeamRun.start(false,"Test",t.agents);
  t.agents.get(1).role="Edited";assertFalse(r.prompt(1).contains("Edited"));
  assertTrue(r.open(2));r.drafts.set(2,"Work");
  assertFalse(r.finish(other,2));assertTrue(r.finish(t,2));assertFalse(r.finish(t,2));
  assertFalse(r.prompt(0).contains("Work"));assertEquals(1,t.usage.records.size());
  assertEquals(0,other.usage.records.size());r.drafts.set(1," ");assertFalse(r.finish(t,1));
 }
}
