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
import static me.mongwoilabs.agora.BoardSmoke.*;
import static org.junit.Assert.*;
import java.nio.file.*;
import org.json.*;
@RunWith(RobolectricTestRunner.class)
@Config(sdk=35,manifest=Config.NONE)
@GraphicsMode(GraphicsMode.Mode.LEGACY)
@LooperMode(LooperMode.Mode.PAUSED)
public class CopyReady {
 @Test public void quickCopyAll()throws Exception{
   MainActivity app=Robolectric.buildActivity(MainActivity.class).setup().get();
   String before=app.board().brief;
   require(app.page,"Prompt library").performClick();
   View page=ShadowDialog.getLatestDialog().getWindow().getDecorView();
   ListView list=list(page);
   ClipboardManager clipboard=(ClipboardManager)app.getSystemService(Context.CLIPBOARD_SERVICE);
   JSONArray catalog=new JSONArray(Files.readString(Path.of("../src/domain/library.json")));
   assertEquals(51,list.getAdapter().getCount());
   for(int i=0;i<51;i++){
    JSONObject entry=catalog.getJSONObject(i);
    View card=list.getAdapter().getView(i,null,list);
    Button copy=(Button)require(card,"Copy prompt · "+entry.getString("title"));
    copy.performClick();
    String body=entry.getString("body");
    String actual=clipboard.getPrimaryClip().getItemAt(0).getText().toString();
    assertEquals(entry.getString("opening")+body.substring(body.indexOf("\n\n")),actual);
    assertEquals("Copied",copy.getText().toString());
    assertFalse(actual.contains("{{"));
    assertEquals(before,app.board().brief);
   }
   System.out.println("PASS 51 Android one-tap clipboard checks, full prompt content and unchanged brief");
 }
}
