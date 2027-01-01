package me.mongwoilabs.agora;
import android.app.Dialog;
import android.graphics.*;
import android.view.*;
import android.widget.*;
import org.junit.*;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.*;
import org.robolectric.shadows.*;
import java.io.*;
import static org.junit.Assert.*;
import static me.mongwoilabs.agora.BoardSmoke.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=35,manifest=Config.NONE,qualifiers="w390dp-h842dp-normal-port-xhdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@LooperMode(LooperMode.Mode.PAUSED)
public class RenderScreen {
 void capture(String name,View page)throws Exception{
  int w=780,h=1684;
  page.measure(View.MeasureSpec.makeMeasureSpec(w,View.MeasureSpec.EXACTLY),View.MeasureSpec.makeMeasureSpec(h,View.MeasureSpec.EXACTLY));
  page.layout(0,0,w,h);
  Bitmap bmp=Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888);
  Canvas canvas=new Canvas(bmp);
  page.draw(canvas);
  try(FileOutputStream f=new FileOutputStream("out/screenshots/"+name+".png")){assertTrue(bmp.compress(Bitmap.CompressFormat.PNG,100,f));}
  bmp.recycle();
 }
 @Test public void renderCatalog()throws Exception{
  MainActivity app=Robolectric.buildActivity(MainActivity.class).setup().get();
  ShadowLooper.idleMainLooper();
  capture("Android-board",app.getWindow().getDecorView());
  for(String role:new String[]{"Researcher","Researcher","Researcher","Builder","Builder","Reviewer"})
    require(app.page,"Log run for "+role).performClick();
  ShadowLooper.idleMainLooper();
  capture("Android-dashboard",app.getWindow().getDecorView());
  require(app.page,"Agent usage").performClick();
  Dialog usage=ShadowDialog.getLatestDialog();
  ShadowLooper.idleMainLooper();
  capture("Android-usage",usage.getWindow().getDecorView());
  usage.dismiss();
  require(app.page,"Prompt library").performClick();
  ShadowLooper.idleMainLooper();
  View page=ShadowDialog.getLatestDialog().getWindow().getDecorView();
  capture("Android-prompt-library",page);
  EditText query=field(page,"Search prompts or topics");assertNotNull(query);query.setText("YouTube");
  ShadowLooper.idleMainLooper();
  capture("Android-search",page);
  ListView l=list(page);
  assertTrue(l.getAdapter().getCount()>=3);
  l.getChildAt(0).performClick();
  ShadowLooper.idleMainLooper();
  field(page,"Minutes").setText("12");
  field(page,"Subject").setText("The story of paper money");
  field(page,"Audience").setText("Curious beginners");
  ShadowLooper.idleMainLooper();
  capture("Android-prompt-fields",page);
  ShadowDialog.getLatestDialog().dismiss();
  require(app.page,"Run team").performClick();
  page=ShadowDialog.getLatestDialog().getWindow().getDecorView();
  require(page,"Relay").performClick();
  field(page,"Goal for this run").setText("Create a guide to spotting misleading headlines.");
  ShadowLooper.idleMainLooper();capture("Android-team-setup",page);
  require(page,"Start relay").performClick();
  field(page,"Agent result").setText("Check the original source, publication date and sample size.");
  require(page,"Save result & continue").performClick();
  ShadowLooper.idleMainLooper();capture("Android-relay",page);
 }
}
