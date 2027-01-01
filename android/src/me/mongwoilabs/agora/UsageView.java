package me.mongwoilabs.agora;

import android.app.Dialog;
import android.graphics.*;
import android.view.*;
import android.widget.*;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import org.json.JSONObject;
import static me.mongwoilabs.agora.MainActivity.*;
import static me.mongwoilabs.agora.RunHistory.*;

/** Accessible chart values, custom views for the ring and bars. */
final class UsageView {
    private final MainActivity app;
    private final Team t;
    private final LibraryStyle style;
    private Dialog dialog;
    private LinearLayout list;
    private int range=1,group;
    UsageView(MainActivity app){
        this.app=app;t=app.board();
        style=new LibraryStyle(app,new JSONObject());
    }
    private int tone(Row r){return COLORS[r.color%COLORS.length];}
    private View ring(Report data,int size){
        FrameLayout box=new FrameLayout(app);
        box.addView(new View(app){
            final Paint paint=new Paint(Paint.ANTI_ALIAS_FLAG);
            @Override protected void onDraw(Canvas c){
                float w=getWidth(),inset=w*.09f;
                RectF bounds=new RectF(inset,inset,w-inset,w-inset);
                paint.setStyle(Paint.Style.STROKE);paint.setStrokeWidth(w*.10f);paint.setColor(BORDER);
                c.drawArc(bounds,0,360,false,paint);
                float start=-90f;
                for(Row r:data.rows)if(r.count>0){
                    float arc=360f*r.count/data.total;paint.setColor(tone(r));c.drawArc(bounds,start,arc,false,paint);start+=arc;
                }
            }
        },FULL,FULL);
        TextView center=style.text(""+data.total,size,INK,true);center.setGravity(Gravity.CENTER);box.addView(center,FULL,FULL);
        box.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        return box;
    }
    LinearLayout preview(){
        Report report=t.usage.chart(t,7,0,System.currentTimeMillis());
        LinearLayout outer=app.row(),info=app.column();
        outer.setBackground(app.panel(PANEL,BORDER,15));
        outer.setPadding(app.dp(12),app.dp(9),app.dp(12),app.dp(9));
        outer.addView(ring(report,16),app.dp(60),app.dp(60));
        app.add(info,style.text("Agent usage  ·  7 days",14,INK,true),0);
        String summary="Tap Log run after a task finishes.";
        if(report.total>0){
            Row top=report.rows.get(0);
            summary=top.label+"  ·  "+top.share(report.total)+" of "+report.total+(report.total==1?" run":" runs");
        }
        TextView caption=style.text(summary,12,MUTED,false);
        caption.setMaxLines(2);caption.setEllipsize(android.text.TextUtils.TruncateAt.END);
        app.add(info,caption,5);app.cell(outer,info,1,11);
        app.cell(outer,style.text("↗",19,VIOLET,true),0,4);
        outer.setFocusable(true);outer.setContentDescription("Agent usage");
        outer.setOnClickListener(v->new UsageView(app).show());
        return outer;
    }
    void show(){
        dialog=new Dialog(app,android.R.style.Theme_Material_NoActionBar);
        LinearLayout root=app.column(),header=app.row();root.setBackgroundColor(BG);
        int pad=app.dp(16);
        root.setPadding(pad,pad,pad,0);
        if(android.os.Build.VERSION.SDK_INT>=35)root.setOnApplyWindowInsetsListener((v,w)->{
            android.graphics.Insets i=w.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());
            v.setPadding(i.left+pad,i.top+pad,i.right+pad,i.bottom);return WindowInsets.CONSUMED;
        });
        app.cell(header,style.heading("Agent usage",27),1,0);
        app.cell(header,app.action("Close",false,dialog::dismiss),0,6);
        app.add(root,header,0);
        ScrollView scroll=new ScrollView(app);list=app.column();
        list.setPadding(0,0,app.dp(8),app.dp(30));scroll.addView(list);
        root.addView(scroll,new LinearLayout.LayoutParams(FULL,0,1));
        dialog.setContentView(root);render();dialog.show();
    }
    private void render(){
        list.removeAllViews();
        LinearLayout filters=app.row();
        Button period=app.action(INTERVALS[range]+" ▾",false,()->app.choose("Period",INTERVALS,i->{range=i;render();}));
        Button grouping=app.action(BREAKDOWNS[group]+" ▾",false,()->app.choose("Group by",BREAKDOWNS,i->{group=i;render();}));
        period.setTextSize(13);grouping.setTextSize(13);
        app.cell(filters,period,1,0);app.cell(filters,grouping,1.12f,8);app.add(list,filters,15);
        Report report=t.usage.chart(t,PERIODS[range],group,System.currentTimeMillis());
        LinearLayout intro=app.row(),summary=app.column();
        intro.addView(ring(report,21),app.dp(88),app.dp(88));
        app.add(summary,style.text(report.total+(report.total==1?" logged run":" logged runs"),18,INK,true),0);
        app.add(summary,style.text("Share of project runs logged on this device. Provider quotas and token use are unavailable.",13,MUTED,false),7);
        app.cell(intro,summary,1,14);app.add(list,intro,19);
        if(report.total==0)app.add(list,style.text("No runs in this period. After a task finishes, tap Log run on its agent card.",14,MINT,false),18);
        for(Row r:report.rows){
            LinearLayout line=app.row();
            app.cell(line,style.text(r.label,14,INK,true),1,0);
            app.cell(line,style.text(r.count+"  ·  "+r.share(report.total),14,tone(r),true),0,8);
            app.add(list,line,17);
            LinearLayout track=app.row();
            track.setBackground(app.panel(SOFT,0,6));
            track.setWeightSum(Math.max(1,report.total));
            if(r.count>0){
                View bar=new View(app);bar.setBackground(app.panel(tone(r),0,6));
                track.addView(bar,new LinearLayout.LayoutParams(0,app.dp(8),r.count));
            }
            track.setMinimumHeight(app.dp(8));
            app.add(list,track,6);
        }
        if(report.total>0&&report.daily.length>1)days(report.daily);
        if(report.total>0)app.add(list,style.text("Latest runs",16,INK,true),24);
        DateTimeFormatter stamp=DateTimeFormatter.ofPattern("MMM d, HH:mm",Locale.getDefault());
        for(Entry e:report.recent){
            LinearLayout line=app.row(),detail=app.column();
            app.add(detail,style.text(e.role+" · "+e.serviceName(),14,INK,true),0);
            app.add(detail,style.text(stamp.format(Instant.ofEpochMilli(e.at).atZone(ZoneId.systemDefault()))+(e.account.isEmpty()?"":" · "+e.account),13,MUTED,false),5);
            app.cell(line,detail,1,0);
            Button undo=app.action("Undo",false,()->{t.usage.records.remove(e);app.render();render();});
            undo.setContentDescription("Undo run for "+e.role);
            app.cell(line,undo,0,6);app.add(list,line,12);
        }
        app.add(list,style.text("The latest 1,000 runs stay in this project. Shared boards exclude usage and account labels.",13,MUTED,false),22);
        if(!t.usage.records.isEmpty())app.add(list,app.action("Clear project usage",false,()->app.confirm("Clear all usage in this project?","Assignments, accounts and replies will stay.","Clear",()->{
            t.usage.records.clear();app.render();render();
        })),12);
    }
    private void days(int[] counts){
        LinearLayout block=app.card(BORDER),bars=app.row();bars.setGravity(Gravity.BOTTOM);
        app.add(block,style.text("Daily runs",15,INK,true),0);
        int max=1;for(int n:counts)max=Math.max(max,n);
        for(int i=0;i<counts.length;i++){
            LocalDate day=LocalDate.now().minusDays(counts.length-1-i);
            LinearLayout col=app.column();
            col.setContentDescription(day.toString()+" · "+counts[i]+" runs");
            if(counts.length==7){
                TextView count=style.text(""+counts[i],12,INK,true);count.setGravity(Gravity.CENTER);app.add(col,count,0);
            }
            View v=new View(app);v.setBackground(app.panel(VIOLET,0,4));
            LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(FULL,app.dp(50f*counts[i]/max));p.topMargin=app.dp(5);
            col.addView(v,p);
            if(counts.length==7){
                TextView weekday=style.text(day.format(DateTimeFormatter.ofPattern("EEE",Locale.getDefault())),11,MUTED,false);weekday.setGravity(Gravity.CENTER);app.add(col,weekday,6);
            }
            app.cell(bars,col,1,i==0?0:counts.length==7?7:2);
        }
        app.add(block,bars,14);
        if(counts.length==30)app.add(block,style.text("Last 30 days · Peak "+max,12,MUTED,false),6);
        app.add(list,block,22);
    }
}
