package me.mongwoilabs.agora;

import android.app.*;
import android.content.*;
import android.view.*;
import android.widget.*;
import org.junit.*;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.*;
import org.robolectric.shadows.*;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=35,manifest=Config.NONE)
@GraphicsMode(GraphicsMode.Mode.LEGACY)
@LooperMode(LooperMode.Mode.PAUSED)
public class BoardSmoke {
 MainActivity app;
 @Before public void start(){app=Robolectric.buildActivity(MainActivity.class).setup().get();}
 static View find(View v,String text){
   if(v instanceof TextView && text.contentEquals(((TextView)v).getText()))return v;
   if(text.contentEquals(v.getContentDescription()==null?"__":v.getContentDescription()))return v;
   if(v instanceof ViewGroup){ViewGroup g=(ViewGroup)v;for(int i=0;i<g.getChildCount();i++){ View hit=find(g.getChildAt(i),text);if(hit!=null)return hit;}}
   return null;
 }
 static View require(View v,String label){View result=find(v,label);assertNotNull("Expected "+label,result);return result;}
 static ListView list(View v){
    if(v instanceof ListView)return (ListView)v;
    if(v instanceof ViewGroup){ViewGroup g=(ViewGroup)v;for(int i=0;i<g.getChildCount();i++){ ListView hit=list(g.getChildAt(i));if(hit!=null)return hit;}}
    return null;
 }
 View library(){require(app.page,"Prompt library").performClick();return ShadowDialog.getLatestDialog().getWindow().getDecorView();}
 @Test public void chatUsesAnExplicitActivityAndHttpsOnly(){
    require(app.page,"API chat").performClick();
    assertEquals(ChatActivity.class.getName(),Shadows.shadowOf(app).getNextStartedActivity().getComponent().getClassName());
    assertTrue(ChatActivity.validEndpoint("https://api.example.com/v1/chat/completions"));
    assertTrue(ChatActivity.validEndpoint("https://api.example.com:8443/v1/messages"));
    for(String s:new String[]{"http://example.org/v1","https://user@example.org/send","https://example.com/p?key=value","https://example.com/x#foo","file:///path","https://bad:99999/path"})
        assertFalse(ChatActivity.validEndpoint(s));
 }
 @Test public void mapSelectsRealAgent(){
   app.board().agents.get(1).stage="Done";
   app.render();
   require(app.page,"Team map").performClick();
   AlertDialog chooser=ShadowAlertDialog.getLatestAlertDialog();
   assertEquals("02   Builder  ·  Done",chooser.getListView().getItemAtPosition(1));
   ((ShadowAlertDialog)org.robolectric.shadow.api.Shadow.extract(chooser)).clickOnItem(1);
   assertEquals(1,app.board().selected);
   assertEquals(1,app.board().mode);
   assertEquals("Done",app.board().agents.get(1).stage);
   System.out.println("PASS map displays the real stage and focuses the chosen agent");
 }
 @Test public void templateAndBoard(){
   app.board().brief="Already saved";
   View page=library();
   ListView catalog=list(page);
   assertEquals(51,catalog.getAdapter().getCount());
   ((EditText)require(page,"Search prompts or topics")).setText("YouTube documentary");
   assertEquals(1,catalog.getAdapter().getCount());
   View card=catalog.getAdapter().getView(0,null,catalog);
   require(card,"Favorite Write a documentary script").performClick();
   assertTrue(app.getSharedPreferences("prompt-stars-v1",0).getBoolean("write-a-documentary-script",false));
   card.performClick();
   for(int i=0;i<4;i++){
     EditText field=field(page,new String[]{"Minutes","Subject","Audience","Source notes"}[i]);
     assertNotNull(field);field.setText(new String[]{"12","Paper money $1","Students","Primary sources only"}[i]);
   }
   require(page,"Copy").performClick();
   String value=((ClipboardManager)app.getSystemService(Context.CLIPBOARD_SERVICE)).getPrimaryClip().getItemAt(0).getText().toString();
   assertTrue(value.startsWith("Write a 12-minute YouTube documentary about Paper money $1 for Students"));
   assertFalse(value.contains("{{"));
   require(page,"Add to board").performClick();
   ((ShadowAlertDialog)org.robolectric.shadow.api.Shadow.extract(ShadowAlertDialog.getLatestAlertDialog())).clickOnItem(0);
   assertEquals("Already saved\n\n"+value,app.board().brief);
   MainActivity again=Robolectric.buildActivity(MainActivity.class).setup().get();
   assertEquals(app.board().brief,again.board().brief);
   System.out.println("PASS catalog, search, favorites, custom values, preview, copy, append and restart");
 }
 static EditText field(View v,String label){
    if(v instanceof EditText && label.contentEquals(((EditText)v).getHint()))return (EditText)v;
    if(v instanceof ViewGroup){ViewGroup g=(ViewGroup)v;for(int i=0;i<g.getChildCount();i++){EditText hit=field(g.getChildAt(i),label);if(hit!=null)return hit;}}
    return null;
 }
 @Test public void assignment(){
   View page=library(); ListView catalog=list(page);
   catalog.getAdapter().getView(0,null,catalog).performClick();
   Team.Agent a=app.board().agents.get(1);
   String previous=a.task;a.stage="Done";
   require(page,"Add to board").performClick();
   ((ShadowAlertDialog)org.robolectric.shadow.api.Shadow.extract(ShadowAlertDialog.getLatestAlertDialog())).clickOnItem(2);
   assertTrue(a.task.startsWith(previous+"\n\nHelp me troubleshoot"));
   assertEquals("Ready",a.stage);
   assertEquals(1,app.board().selected);
   assertEquals(1,app.board().mode);
   System.out.println("PASS append to agent preserves original instructions and selects Focus");
 }
 @Test public void handOff(){
   app.board().brief="Private work";
   Team.Agent agent=app.board().agents.get(2);
   app.sessions(agent);
   ShadowAlertDialog.getLatestAlertDialog().getButton(AlertDialog.BUTTON_POSITIVE).performClick();
   ShadowLooper.idleMainLooper();
   Intent intent=((ShadowActivity)org.robolectric.shadow.api.Shadow.extract(app)).getNextStartedActivity();
   assertEquals(SessionsActivity.class.getName(),intent.getComponent().getClassName());
   assertEquals(1,intent.getExtras().size());
   assertEquals("claude",intent.getStringExtra("provider"));
   System.out.println("PASS the session intent receives a provider ID alone");
 }
}
