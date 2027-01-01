package me.mongwoilabs.agora;

import android.app.Dialog;
import android.content.Intent;
import android.view.*;
import android.widget.*;
import java.util.ArrayList;
import org.json.JSONObject;
import static me.mongwoilabs.agora.MainActivity.*;
import static me.mongwoilabs.agora.Team.*;

/** Users choose the destination panel and submit each Android prompt themselves. */
final class TeamRunView {
    private final MainActivity app;
    private final Team team;
    private final LibraryStyle style;
    private final Dialog dialog;
    private final ScrollView scroll;
    private final LinearLayout body;
    private boolean relay;
    private String goal;
    private final boolean[] selected;
    TeamRunView(MainActivity app){
        this.app=app;team=app.board();goal=team.brief;
        style=new LibraryStyle(app,new JSONObject());
        dialog=new Dialog(app,android.R.style.Theme_Material_NoActionBar);
        scroll=new ScrollView(app);body=app.column();
        selected=new boolean[team.agents.size()];java.util.Arrays.fill(selected,true);
    }
    void show(){
        LinearLayout root=app.column(),header=app.row();root.setBackgroundColor(BG);
        int pad=app.dp(16);root.setPadding(pad,pad,pad,0);
        if(android.os.Build.VERSION.SDK_INT>=35)root.setOnApplyWindowInsetsListener((v,w)->{
            android.graphics.Insets i=w.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
            v.setPadding(i.left+pad,i.top+pad,i.right+pad,i.bottom);return WindowInsets.CONSUMED;
        });
        app.cell(header,style.heading("Team run",27),1,0);
        app.cell(header,app.action("Close",false,dialog::dismiss),0,6);
        app.add(root,header,0);
        body.setPadding(0,0,0,app.dp(40));scroll.addView(body);
        root.addView(scroll,new LinearLayout.LayoutParams(FULL,0,1));
        dialog.setContentView(root);
        dialog.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE|WindowManager.LayoutParams.SOFT_INPUT_STATE_HIDDEN);
        dialog.setOnDismissListener(d->{app.save();app.render();});
        if(team.run==null)setup();else progress(team.run.current());
        dialog.show();
    }
    private void reset(){
        body.removeAllViews();
        body.setFocusableInTouchMode(true);body.requestFocus();scroll.scrollTo(0,0);
    }
    private String description(Agent a){
        String name=service(a.provider)[1];
        if(service(a.provider)[2].isEmpty())name="Manual handoff";
        return name+(a.account.isEmpty()?"":" · "+a.account);
    }
    private void setup(){
        reset();
        LinearLayout choices=app.row();
        app.cell(choices,app.action("Parallel",!relay,()->{relay=false;setup();}),1,0);
        app.cell(choices,app.action("Relay",relay,()->{relay=true;setup();}),1,8);
        app.add(body,choices,16);
        app.add(body,style.text(relay?"Pass each saved result to the next agent.":"Give agents independent tasks. Work in any order.",15,INK,false),12);
        app.add(body,style.text("Goal for this run",14,VIOLET,true),18);
        app.add(body,app.field(goal,"Goal for this run",50000,3,v->goal=v),6);
        app.add(body,style.text("Agents in board order",15,INK,true),16);
        for(int j=0;j<selected.length;j++){
            final int i=j;
            Agent a=team.agents.get(i);
            LinearLayout card=app.card(BORDER);
            CheckBox box=new CheckBox(app);
            box.setText(a.title()+"  ·  "+description(a));box.setTextSize(15);box.setTextColor(COLORS[i%4]);
            box.setButtonTintList(android.content.res.ColorStateList.valueOf(COLORS[i%4]));
            box.setChecked(selected[i]);box.setOnCheckedChangeListener((b,v)->selected[i]=v);
            app.add(card,box,0);
            TextView duty=style.text(a.task.trim().isEmpty()?"Use the shared goal":a.task,14,MUTED,false);
            app.add(card,duty,3);card.setOnClickListener(v->box.toggle());app.add(body,card,8);
        }
        app.add(body,style.text("On Android, review and send each prompt yourself. Local model execution is available on supported computers.",13,MUTED,false),12);
        app.add(body,app.action(relay?"Start relay":"Start parallel",true,()->{
            if(team.run!=null)return;
            ArrayList<Agent> agents=new ArrayList<>();
            for(int i=0;i<selected.length;i++)if(selected[i])agents.add(team.agents.get(i));
            try{team.run=TeamRun.start(relay,goal,agents);}
            catch(IllegalArgumentException e){app.message(e.getMessage());return;}
            app.save();progress(0);
        }),12);
    }
    private void session(TeamRun r,int i){
        Agent a=r.steps.get(i);
        app.confirm("Open "+service(a.provider)[1]+"?","Copy the reviewed prompt to your clipboard. Choose the right account panel, then paste and send it yourself.","Copy & open",()->{
            if(team.run!=r||!r.open(i))return;
            try{
                app.copy(r.prompt(i));
                app.startActivity(new Intent(app,SessionsActivity.class).addFlags(Intent.FLAG_ACTIVITY_REORDER_TO_FRONT).putExtra("provider",a.provider));
            }catch(RuntimeException e){app.message("Could not open a session. Copy the prompt manually.");}
        });
    }
    private void progress(int index){
        reset();
        TeamRun r=team.run;
        int n=r.steps.size(),done=r.done();
        boolean complete=done==n;
        app.add(body,style.text((r.relay?"Relay":"Parallel")+"   /   "+done+" of "+n+" complete",16,MINT,true),16);
        ProgressBar bar=new ProgressBar(app,null,android.R.attr.progressBarStyleHorizontal);
        bar.setMax(n);bar.setProgress(done);bar.setProgressTintList(android.content.res.ColorStateList.valueOf(MINT));app.add(body,bar,7);
        for(int j=0;j<n;j++){
            final int i=j;
            Agent item=r.steps.get(i);
            String state=!item.answer.isEmpty()?"Complete":r.open(i)?"Your turn":"Waiting";
            Button jump=app.action((i+1)+"   "+item.title()+"   ·   "+state,index==i,()->progress(i));
            jump.setEnabled(r.open(i)||!item.answer.isEmpty());
            if(index!=i)jump.setTextColor(jump.isEnabled()?COLORS[i%4]:MUTED);
            jump.setGravity(Gravity.START|Gravity.CENTER_VERTICAL);app.add(body,jump,6);
        }
        Agent active=r.steps.get(index);
        LinearLayout card=app.card(COLORS[index%4]);
        app.add(card,style.text(description(active),14,COLORS[index%4],true),0);
        app.add(card,style.heading(active.title(),22),4);
        if(!active.answer.isEmpty()){
            app.add(card,style.text("Saved result",14,MINT,true),12);
            TextView output=style.text(active.answer,15,INK,false);output.setTextIsSelectable(true);
            app.add(card,output,6);
            if(!complete)app.add(card,app.action("Next task",true,()->progress(r.current())),12);
        }else{
            if(r.relay&&index>0)app.add(card,style.text("Includes the saved result from "+r.steps.get(index-1).title()+".",13,MUTED,false),5);
            app.add(card,style.text("Review prompt",14,INK,true),12);
            TextView prompt=style.text(r.prompt(index),14,MUTED,false);prompt.setTextIsSelectable(true);app.add(card,prompt,6);
            LinearLayout actions=app.row();
            app.cell(actions,app.action("Copy prompt",false,()->app.copy(r.prompt(index))),1,0);
            if(!service(active.provider)[2].isEmpty())app.cell(actions,app.action("Open session",false,()->session(r,index)),1,8);
            app.add(card,actions,12);
            Button submit=app.action(done+1==n?"Save result & finish":"Save result & continue",true,()->{
                if(!r.finish(team,index))return;
                app.save();progress(r.current());
            });
            submit.setEnabled(!r.drafts.get(index).trim().isEmpty());
            submit.setAlpha(submit.isEnabled()?1f:.55f);
            EditText field=app.editor(r.drafts.get(index),"Agent result",50000,6,s->{
                if(team.run!=r||!r.open(index))return;
                r.drafts.set(index,s);submit.setEnabled(!s.trim().isEmpty());submit.setAlpha(submit.isEnabled()?1f:.55f);
            });
            app.add(card,field,14);
            app.add(card,style.text("Saving logs one run. Drafts stay on this device.",13,MUTED,false),8);
            app.add(card,submit,10);
        }
        app.add(body,card,15);
        LinearLayout footer=app.row();
        app.cell(footer,app.action("Export report",complete,()->app.exportRun(r.report())),1,0);
        app.cell(footer,app.action(complete?"New run":"Discard run",false,()->app.confirm("Replace this run?","This removes the saved results and drafts for this run. Export a report first to keep results. Your cards and usage history will stay.","Remove",()->{
            if(team.run==r){team.run=null;goal=team.brief;app.save();setup();}
        })),1,8);
        app.add(body,footer,14);
        app.add(body,style.text("Reports contain the goal, tasks and saved results. Account labels and drafts stay private.",13,MUTED,false),10);
    }
}
