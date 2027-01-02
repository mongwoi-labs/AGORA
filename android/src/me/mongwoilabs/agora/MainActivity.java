package me.mongwoilabs.agora;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.*;
import android.content.ClipboardManager;
import android.content.res.Configuration;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.*;
import android.text.*;
import android.view.*;
import android.widget.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.json.*;
import static me.mongwoilabs.agora.Team.*;

/** Native Android project board. Sessions run in a dedicated process. Provider pages never receive board text automatically. */
public final class MainActivity extends Activity {
    static final int BG=0xFF0B0E0D,PANEL=0xFF131816,SOFT=0xFF202823,BORDER=0xFF334039,
        INK=0xFFEEF4F1,MUTED=0xFFA3B2AB,JADE=0xFF35DFA0,MINT=0xFF9FEACE,GOLD=0xFFDEC396;
    static final int[] COLORS={JADE,GOLD,0xFF99C1DA,0xFFE8A696,MINT};
    static final int READ=21,WRITE=22,FULL=-1,AUTO=-2;
    final ArrayList<Team> teams=new ArrayList<>();
    int current,second=1;
    SharedPreferences store;
    ScrollView scroll;
    LinearLayout page;
    String pending;
    boolean corrupt, compact, mapShown;
    final Handler handler=new Handler(Looper.getMainLooper());
    final Runnable persist=this::save;
    interface Change {void set(String text);}
    interface Choice {void select(int position);}

    @Override protected void onCreate(Bundle s){
        super.onCreate(s);
        store=getSharedPreferences("boards-v2",MODE_PRIVATE);
        compact=store.getBoolean("compact-grid",false);
        try {
            JSONObject state=new JSONObject(store.getString("data","{}"));
            JSONArray rows=state.optJSONArray("projects");
            if(rows!=null)for(int i=0;i<rows.length();i++)teams.add(RunHistory.restore(rows.getJSONObject(i)));
            current=Math.max(0,Math.min(state.optInt("current"),teams.size()-1));
        } catch(JSONException|IllegalArgumentException e){corrupt=true;}
        if(teams.isEmpty())teams.add(starter("Home"));
        scroll=new ScrollView(this);scroll.setBackgroundColor(BG);
        page=column();page.setPadding(dp(18),dp(10),dp(18),dp(44));
        scroll.addView(page,new ScrollView.LayoutParams(FULL,AUTO));
        setContentView(scroll);
        if(Build.VERSION.SDK_INT>=35)scroll.setOnApplyWindowInsetsListener((v,w)->{
            android.graphics.Insets i=w.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
            v.setPadding(i.left,i.top,i.right,i.bottom);return WindowInsets.CONSUMED;
        });
        scroll.setFocusableInTouchMode(true);
        render();
        if(corrupt)message("Could not read previous data. Saving is disabled. Export changes before leaving.");
    }
    @Override protected void onPause(){save();super.onPause();}
    @Override public void onConfigurationChanged(Configuration c){super.onConfigurationChanged(c);render();}
    @Override public void onBackPressed(){if(board().mode!=0){board().mode=0;render();}else super.onBackPressed();}
    Team board(){return teams.get(current);}
    @Override public void onNewIntent(Intent intent){super.onNewIntent(intent);}
    void dirty(){handler.removeCallbacks(persist);handler.postDelayed(persist,350);}
    void save(){
        handler.removeCallbacks(persist);
        if(corrupt)return;
        try {
            JSONArray rows=new JSONArray();
            for(Team t:teams)rows.put(t.usage.localState(t));
            String json=new JSONObject().put("current",current).put("projects",rows).toString();
            if(!store.edit().putString("data",json).commit())message("Storage full. Export your work before leaving.");
        }catch(JSONException|RuntimeException e){message("Could not save. Please export a backup.");}
    }
    void message(String text){Toast.makeText(this,text,Toast.LENGTH_LONG).show();}
    int dp(float n){return Math.round(getResources().getDisplayMetrics().density*n);}
    GradientDrawable panel(int color,int stroke,int radius){
        GradientDrawable g=new GradientDrawable();
        g.setColor(color);g.setCornerRadius(dp(radius));if(stroke!=0)g.setStroke(dp(1),stroke);return g;
    }
    LinearLayout column(){LinearLayout l=new LinearLayout(this);l.setOrientation(LinearLayout.VERTICAL);return l;}
    LinearLayout row(){LinearLayout l=new LinearLayout(this);l.setGravity(Gravity.CENTER_VERTICAL);return l;}
    void add(LinearLayout parent,View v,int margin){
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(FULL,AUTO);p.topMargin=dp(margin);parent.addView(v,p);
    }
    void cell(LinearLayout parent,View v,float weight,int margin){
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(weight==0?AUTO:0,AUTO,weight);
        p.leftMargin=dp(margin);parent.addView(v,p);
    }
    TextView text(String value,int size,int color,boolean bold){
        TextView v=new TextView(this);v.setText(value);v.setTextSize(size);v.setTextColor(color);
        if(bold)v.setTypeface(Typeface.create("sans-serif-medium",Typeface.NORMAL));return v;
    }
    Button action(String name,boolean primary,Runnable task){
        Button b=new Button(this);b.setAllCaps(false);b.setText(name);b.setTextSize(14);b.setMinWidth(0);b.setMinimumWidth(0);
        b.setTypeface(Typeface.create("sans-serif-medium",Typeface.NORMAL));
        b.setLetterSpacing(.005f);
        b.setElevation(0);
        b.setStateListAnimator(null);
        b.setGravity(Gravity.CENTER);b.setMinHeight(dp(48));b.setMinimumHeight(dp(48));
        b.setTextColor(primary?BG:INK);b.setPadding(dp(10),dp(7),dp(10),dp(7));
        b.setBackground(new android.graphics.drawable.RippleDrawable(
            android.content.res.ColorStateList.valueOf(0x4035DFA0),panel(primary?JADE:SOFT,0,11),null));
        b.setOnClickListener(v->task.run());return b;
    }
    LinearLayout card(int accent){
        LinearLayout block=column();block.setBackground(panel(PANEL,accent,16));
        block.setPadding(dp(15),dp(14),dp(15),dp(14));return block;
    }
    EditText editor(String value,String hint,int max,int lines,Change change){
        return field(value,hint,max,lines,v->{change.set(v);dirty();});
    }
    EditText field(String value,String hint,int max,int lines,Change change){
        EditText edit=new EditText(this);
        edit.setOnFocusChangeListener((v,focused)->v.setBackground(panel(BG,focused?JADE:BORDER,10)));
        edit.setTextColor(INK);edit.setHintTextColor(MUTED);edit.setTextSize(16);
        edit.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_CAP_SENTENCES|
            (lines>1?InputType.TYPE_TEXT_FLAG_MULTI_LINE:0));
        edit.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
        edit.setMinLines(Math.min(lines,2));edit.setMaxLines(lines);edit.setGravity(Gravity.TOP|Gravity.START);
        edit.setHint(hint);edit.setText(value);edit.setContentDescription(hint);
        edit.setFilters(new InputFilter[]{new InputFilter.LengthFilter(max)});
        edit.setBackground(panel(BG,BORDER,10));edit.setPadding(dp(11),dp(11),dp(11),dp(11));
        edit.setOnTouchListener((v,event)->{
            if(v.canScrollVertically(1)||v.canScrollVertically(-1))
                v.getParent().requestDisallowInterceptTouchEvent(event.getActionMasked()!=MotionEvent.ACTION_UP);
            return false;
        });
        edit.addTextChangedListener(new TextWatcher(){
            public void beforeTextChanged(CharSequence s,int start,int count,int after){}
            public void onTextChanged(CharSequence s,int start,int before,int count){}
            public void afterTextChanged(Editable s){change.set(s.toString());}
        });
        return edit;
    }
    void choose(String title,String[] labels,Choice choice){
        new AlertDialog.Builder(this).setTitle(title).setItems(labels,(d,i)->choice.select(i))
            .setNegativeButton("Cancel",null).show();
    }
    void confirm(String title,String detail,String yes,Runnable task){
        new AlertDialog.Builder(this).setTitle(title).setMessage(detail).setNegativeButton("Cancel",null)
            .setPositiveButton(yes,(d,i)->task.run()).show();
    }
    void name(String title,String value,Change done){
        EditText field=editor(value,title,120,1,s->{});
        new AlertDialog.Builder(this).setTitle(title).setView(field)
            .setNegativeButton("Cancel",null).setPositiveButton("Save",(d,i)->{
                String n=field.getText().toString().trim();if(n.isEmpty())message("Give the project a name.");
                else {done.set(n);render();}
            }).show();
    }
    void showTeamMap(){
        ArrayList<Agent> agents=board().agents;
        String[] choices=new String[agents.size()];
        for(int i=0;i<choices.length;i++){
            Agent a=agents.get(i);
            choices[i]=String.format(Locale.ROOT,"%02d   %s  ·  %s",i+1,a.title(),a.stage);
        }
        choose("Choose an agent",choices,this::focus);
    }
    void render(){
        Team t=board();
        page.removeAllViews();
        LinearLayout bar=row();
        Configuration config=getResources().getConfiguration();
        boolean narrow=config.screenWidthDp<360 || config.fontScale>1.14f;
        ImageView emblem=new ImageView(this);
        emblem.setImageResource(getResources().getIdentifier("agora_mark","drawable",getPackageName()));
        emblem.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        bar.addView(emblem,dp(27),dp(27));
        TextView word=text("AGORA",16,INK,true);word.setLetterSpacing(.105f);
        cell(bar,word,0,8);
        if(!narrow)cell(bar,text("2.7",12,MINT,true),0,6);
        cell(bar,new Space(this),1,0);
        cell(bar,action("Projects",false,this::projects),0,10);
        cell(bar,action("More",false,this::tools),0,6);
        add(page,bar,0);
        LinearLayout head=row(),titles=column();
        int count=0;for(Agent a:t.agents)if(a.stage.equals("Done"))count++;
        TextView stat=text(t.agents.size()+(t.agents.size()==1?" AGENT   ·   ":" AGENTS   ·   ")+count+" DONE",11,JADE,true);
        stat.setLetterSpacing(.075f);add(titles,stat,0);
        TextView title=text("Team dashboard",narrow?21:24,INK,true);
        title.setLetterSpacing(-.028f);
        if(Build.VERSION.SDK_INT>=28)title.setAccessibilityHeading(true);
        add(titles,title,3);
        TextView project=text(t.name,14,MUTED,false);
        project.setSingleLine(true);project.setEllipsize(TextUtils.TruncateAt.END);
        add(titles,project,3);
        cell(head,titles,1,0);
        LinearLayout map=column();
        TeamMap flow=new TeamMap(this,t,!mapShown);
        mapShown=true;
        map.addView(flow,FULL,dp(narrow?50:61));
        TextView caption=text("Team map ↗",11,MINT,true);
        caption.setGravity(Gravity.CENTER);
        caption.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        caption.setOnClickListener(v->flow.performClick());
        add(map,caption,0);
        head.addView(map,dp(narrow?92:126),AUTO);
        add(page,head,18);
        LinearLayout shortcuts=row();
        Button library=action("Prompt library",false,()->new PromptLibrary(this).show());
        library.setTextColor(MINT);
        library.setTextSize(13);cell(shortcuts,library,1.28f,0);
        Button sessions=action("Sessions",false,()->sessions(null));sessions.setTextSize(13);cell(shortcuts,sessions,.99f,6);
        Button openTeam=action("Open team",false,this::teamPanels);openTeam.setTextSize(13);cell(shortcuts,openTeam,1.12f,6);
        for(int i=0;i<shortcuts.getChildCount();i++)
            shortcuts.getChildAt(i).setPadding(dp(4),dp(6),dp(4),dp(6));
        add(page,shortcuts,14);
        LinearLayout brief=card(BORDER),line=row();
        cell(line,text("Shared brief",15,INK,true),1,0);String next=t.run==null?"Run team":t.run.done()==t.run.steps.size()?"Team report":"Resume run "+t.run.done()+"/"+t.run.steps.size();
        Button run=action(corrupt?"Unsaved":next,true,()->new TeamRunView(this).show());
        run.setEnabled(!corrupt);cell(line,run,0,4);
        Button chat=action("API chat",false,()->startActivity(new Intent(this,ChatActivity.class)));
        chat.setTextColor(MINT);chat.setTextSize(13);
        if(narrow||!next.equals("Run team")){
            add(brief,line,0);add(brief,chat,6);
        }else{
            chat.setPadding(dp(8),dp(5),dp(8),dp(5));
            cell(line,chat,0,6);add(brief,line,0);
        }
        add(brief,editor(t.brief,"What should your team accomplish?",50000,5,v->t.brief=v),9);
        add(page,brief,12);
        add(page,new UsageView(this).preview(),10);
        LinearLayout tabs=row();
        for(int i=0;i<VIEWS.length;i++){
            int mode=i;
            Button tab=action(VIEWS[i],false,()->{
                if(mode==3&&t.agents.size()<2){message("Add another agent to use Split.");return;}
                t.mode=mode;render();
            });
            if(i==t.mode){
                tab.setTextColor(MINT);
                tab.setBackground(panel(0xFF143328,0xFF37705B,10));
            }
            tab.setSelected(i==t.mode);tab.setTextSize(13);tab.setPadding(dp(3),dp(6),dp(3),dp(6));
            cell(tabs,tab,i==2?1.28f:1,i>0?5:0);
        }
        add(page,tabs,16);
        if(t.mode==1){
            Agent a=t.agents.get(t.selected);
            add(page,action("Switch agent  ·  "+a.title(),false,()->pickAgent("Focus on",null,this::focus)),12);
            add(page,editAgent(a),10);
        }else if(t.mode==3){
            if(second>=t.agents.size()||second==t.selected)second=(t.selected+1)%t.agents.size();
            LinearLayout pair=getResources().getConfiguration().screenWidthDp>=650?row():column();
            for(int k=0;k<2;k++){
                int n=k; Agent a=t.agents.get(k==0?t.selected:second);
                LinearLayout item=card(COLORS[t.agents.indexOf(a)%COLORS.length]);
                add(item,action(a.title()+"  ·  Change",false,()->pickAgent("Show agent",t.agents.get(n==0?second:t.selected),index->{
                    if(n==0)t.selected=index;else second=index;render();
                })),0);
                add(item,text(a.task,14,MUTED,false),10);
                TextView answer=text(a.answer.isEmpty()?"No response yet":a.answer,16,INK,false);
                answer.setTextIsSelectable(true);add(item,answer,12);
                add(item,action("Edit result",false,()->focus(t.agents.indexOf(a))),10);
                if(pair.getOrientation()==LinearLayout.VERTICAL)add(pair,item,12);else cell(pair,item,1,k*12);
            }
            add(page,pair,9);
        }else{
            LinearLayout tools=row();
            cell(tools,text(t.mode==2?"By status":"Your agents",19,INK,true),1,0);
            if(t.mode==0){
                Button density=action(compact?"Details":"Compact",false,()->{
                    int y=scroll.getScrollY();
                    compact=!compact;
                    store.edit().putBoolean("compact-grid",compact).apply();
                    render();
                    scroll.post(()->scroll.scrollTo(0,y));
                });
                density.setTextSize(13);cell(tools,density,0,4);
            }
            cell(tools,action("+  Agent",false,()->newAgent(null)),0,5);add(page,tools,16);
            if(t.mode==0){
                LinearLayout cards=null;
                int width=getResources().getConfiguration().screenWidthDp;
                int columns=compact?Math.max(1,Math.min(5,width/160)):width>=1060?3:width>=700?2:1;
                for(int i=0;i<t.agents.size();i++){
                    if(i%columns==0){cards=row();cards.setWeightSum(columns);cards.setGravity(Gravity.TOP);add(page,cards,10);}
                    cell(cards,compact?compactTile(t.agents.get(i),i):tile(t.agents.get(i),i),1,i%columns==0?0:10);
                }
            }else for(String stage:STATES){
                int total=0;
                for(Agent a:t.agents)if(a.stage.equals(stage))total++;
                add(page,text(stage+"  ·  "+total,16,JADE,true),20);
                for(Agent a:t.agents)if(a.stage.equals(stage))add(page,tile(a,t.agents.indexOf(a)),10);
            }
        }
        add(page,text("Open team reuses matching sessions in panel order. Check the account before sending. Labels do not switch sign-ins. Log each external run after it finishes.",13,MUTED,false),17);
        scroll.requestFocus();scroll.post(()->scroll.scrollTo(0,0));dirty();
    }
    LinearLayout compactTile(Agent a,int index){
        int accent=COLORS[index%COLORS.length];
        LinearLayout block=card(BORDER),marker=row();
        block.setPadding(dp(11),dp(12),dp(11),dp(10));
        TextView number=text(String.format(Locale.ROOT,"%02d",index+1),13,accent,true);
        cell(marker,number,0,0);
        TextView stage=text(a.stage,12,a.stage.equals("Done")?MINT:MUTED,false);
        stage.setGravity(Gravity.END);stage.setSingleLine();stage.setEllipsize(TextUtils.TruncateAt.END);
        cell(marker,stage,1,5);add(block,marker,0);
        TextView title=text(a.title(),16,INK,true);
        title.setSingleLine();title.setEllipsize(TextUtils.TruncateAt.END);add(block,title,11);
        TextView provider=text(service(a.provider)[1]+(a.account.isEmpty()?"":" · "+a.account),13,accent,false);
        provider.setSingleLine();provider.setEllipsize(TextUtils.TruncateAt.END);add(block,provider,3);
        TextView task=text(a.task.isEmpty()?"Set an assignment":a.task,13,MUTED,false);
        task.setLines(2);task.setEllipsize(TextUtils.TruncateAt.END);add(block,task,9);
        Button focus=action("Edit & reply",false,()->focus(index));
        focus.setContentDescription("Edit & reply · "+a.title());focus.setTextSize(13);
        add(block,focus,10);
        block.setOnClickListener(v->focus(index));
        return block;
    }
    LinearLayout tile(Agent a,int index){
        int accent=COLORS[index%COLORS.length];
        LinearLayout block=card(BORDER),head=row(),titles=column(),buttons=row();
        TextView tag=text(String.format(Locale.ROOT,"%02d",index+1),15,accent,true);
        tag.setGravity(Gravity.CENTER);tag.setBackground(panel((accent&0xffffff)|0x22000000,0,13));
        head.addView(tag,dp(44),dp(44));
        TextView title=text(a.title(),18,INK,true);
        title.setMaxLines(2);title.setEllipsize(TextUtils.TruncateAt.END);add(titles,title,0);
        TextView serviceName=text(service(a.provider)[1]+(a.account.isEmpty()?"":" · "+a.account),13,MUTED,false);
        serviceName.setSingleLine();serviceName.setEllipsize(TextUtils.TruncateAt.END);
        add(titles,serviceName,2);cell(head,titles,1,10);
        Button status=action(a.stage,false,()->stage(a));status.setTextColor(accent);status.setTextSize(12);
        status.setContentDescription(a.stage+" · Change status of "+a.title());cell(head,status,0,6);
        add(block,head,0);
        TextView summary=text(a.task.trim().isEmpty()?"Set an assignment":a.task,15,INK,false);
        summary.setMaxLines(3);summary.setEllipsize(TextUtils.TruncateAt.END);add(block,summary,13);
        if(!a.answer.isEmpty()){
            TextView response=text(a.answer,14,MUTED,false);response.setMaxLines(3);
            response.setEllipsize(TextUtils.TruncateAt.END);add(block,response,10);
        }
        cell(buttons,action("Edit & reply",false,()->focus(index)),1,0);
        cell(buttons,action("Copy to session",true,()->sessions(a)),1.22f,7);
        add(block,buttons,13);
        add(block,runControls(a),8);
        return block;
    }
    LinearLayout editAgent(Agent a){
        LinearLayout panel=card(BORDER),commands=row(),extras=row(),roles=row();
        add(panel,text("Role",13,MUTED,true),0);
        add(panel,editor(a.role,"Agent role",160,1,v->a.role=v),6);
        cell(roles,action(service(a.provider)[1],false,()->provider(a)),1,0);
        cell(roles,action(a.stage,false,()->stage(a)),1,8);add(panel,roles,10);
        add(panel,text("Assignment",13,MUTED,true),14);
        add(panel,editor(a.task,"Instructions",50000,7,v->a.task=v),6);
        cell(commands,action("Copy",false,()->copy(a.prompt(board().brief))),1,0);
        cell(commands,action("Copy & open",true,()->openAgent(a)),1.45f,8);add(panel,commands,10);
        add(panel,action("Copy to session",false,()->sessions(a)),8);
        add(panel,runControls(a),8);
        add(panel,text("Result",13,MUTED,true),15);
        add(panel,editor(a.answer,"Paste a reply or write notes",160000,14,v->a.answer=v),6);
        cell(extras,action("Hand off",false,()->handoff(a)),1,0);
        cell(extras,action("Options",false,()->options(a)),1,8);add(panel,extras,10);
        return panel;
    }
    LinearLayout runControls(Agent a){
        LinearLayout controls=row();
        Button account=action(a.account.isEmpty()?"Label account":a.account,false,()->{
            EditText nickname=field(a.account,"Work or Personal",32,1,v->{});
            new AlertDialog.Builder(this).setTitle("Account label").setView(nickname)
                .setMessage("Use a nickname for future runs. This does not change your sign-in. Never enter passwords or keys.")
                .setNegativeButton("Cancel",null).setPositiveButton("Save",(d,i)->{
                    a.account=nickname.getText().toString().trim();int y=scroll.getScrollY();render();scroll.post(()->scroll.scrollTo(0,y));
                }).show();
        });
        account.setContentDescription("Account label for "+a.title());account.setTextColor(MUTED);account.setTextSize(12);account.setMaxLines(1);account.setEllipsize(TextUtils.TruncateAt.END);
        cell(controls,account,1,0);
        int n=board().usage.count(a);
        TextView count=text(n+(n==1?" run":" runs"),12,MUTED,false);
        cell(controls,count,0,9);
        Button log=action("+ Log run",false,()->{
            int y=scroll.getScrollY();board().usage.log(a,System.currentTimeMillis());render();
            scroll.post(()->scroll.scrollTo(0,y));
            message("Run logged for "+a.title()+". Undo in Agent usage.");
        });
        log.setContentDescription("Log run for "+a.title());log.setTextSize(13);log.setTextColor(MINT);
        cell(controls,log,0,9);return controls;
    }
    void teamPanels(){
        ArrayList<String> services=new ArrayList<>(),labels=new ArrayList<>();
        for(Agent a:board().agents){
            String[] entry=service(a.provider);if(entry[2].isEmpty())continue;
            services.add(a.provider);labels.add(a.title()+" · "+entry[1]+(a.account.isEmpty()?"":" · "+a.account));
        }
        if(services.isEmpty()){message("Choose supported services for your agents first.");return;}
        boolean[] checked=new boolean[services.size()];
        for(int i=0;i<Math.min(SESSION_LIMIT,checked.length);i++)checked[i]=true;
        AlertDialog dialog=new AlertDialog.Builder(this).setTitle("Open up to 12 tabs")
            .setMultiChoiceItems(labels.toArray(new String[0]),checked,(d,i,b)->checked[i]=b)
            .setPositiveButton("Open panels",null).setNegativeButton("Cancel",null).show();
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{
            ArrayList<String> ids=new ArrayList<>();
            for(int i=0;i<checked.length;i++)if(checked[i])ids.add(services.get(i));
            if(ids.isEmpty()||ids.size()>SESSION_LIMIT){message("Select 1 to 12 services.");return;}
            dialog.dismiss();
            Intent launch=new Intent(this,SessionsActivity.class).addFlags(Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
            startActivity(launch.putStringArrayListExtra("team",ids));
        });
    }
    void focus(int i){board().selected=i;board().mode=1;render();}
    void pickAgent(String prompt, Agent skip, Choice choice){
        ArrayList<String> labels=new ArrayList<>();
        ArrayList<Integer> indices=new ArrayList<>();
        for(Agent a:board().agents)if(a!=skip){
            labels.add(a.title()+" · "+service(a.provider)[1]);indices.add(board().agents.indexOf(a));
        }
        if(labels.isEmpty()){message("Add another agent first.");return;}
        choose(prompt,labels.toArray(new String[0]),i->choice.select(indices.get(i)));
    }
    void stage(Agent a){choose("Task status",STATES,i->{a.stage=STATES[i];render();});}
    void provider(Agent a){
        String[] names=new String[SERVICES.length];
        for(int i=0;i<names.length;i++)names[i]=SERVICES[i][1];
        choose("Choose a service",names,i->{if(!a.provider.equals(SERVICES[i][0]))a.account="";a.provider=SERVICES[i][0];render();});
    }
    void copy(String value){
        ClipboardManager mgr=(ClipboardManager)getSystemService(CLIPBOARD_SERVICE);
        ClipData data=ClipData.newPlainText("AGORA",value);
        PersistableBundle extras=new PersistableBundle();
        extras.putBoolean("android.content.extra.IS_SENSITIVE",true);
        data.getDescription().setExtras(extras);
        mgr.setPrimaryClip(data);if(Build.VERSION.SDK_INT<33)message("Copied to clipboard.");
    }
    void open(String address){
        try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(address)).addCategory(Intent.CATEGORY_BROWSABLE));}
        catch(RuntimeException e){message("No browser is available.");}
    }
    void sessions(Agent agent){
        Intent launch=new Intent(this,SessionsActivity.class).addFlags(Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
        if(agent==null){startActivity(launch);return;}
        String[] service=service(agent.provider);
        if(service[2].isEmpty()){provider(agent);return;}
        confirm("Prepare "+service[1]+" task?","Copy the brief and assignment to the clipboard. Choose a panel, then review, paste and send the prompt yourself.","Continue",()->{
            copy(agent.prompt(board().brief));
            startActivity(launch.putExtra("provider",agent.provider));
        });
    }
    void openAgent(Agent a){
        String[] target=service(a.provider);
        if(target[2].isEmpty()){provider(a);return;}
        confirm("Open "+target[1]+"?","Copy the role, brief and assignment to your clipboard and open "+
            Uri.parse(target[2]).getHost()+" outside AGORA. Review your prompt before pasting it.","Copy & open",()->{
                copy(a.prompt(board().brief));if(a.stage.equals("Ready"))a.stage=STATES[1];render();open(target[2]);
            });
    }
    void handoff(Agent a){
        if(a.answer.trim().isEmpty()){message("Enter a result to hand off.");return;}
        pickAgent("Append result to",a,i->{
            Agent dest=board().agents.get(i);
            String task=(dest.task+"\n\nFrom "+a.title()+"\n"+a.answer).trim();
            if(task.length()>50000){message("The combined assignment exceeds 50,000 characters.");return;}
            dest.task=task;dest.stage=STATES[0];focus(i);message("Result added to the assignment.");
        });
    }
    void newAgent(Agent source){
        Team t=board();
        if(t.agents.size()>=12){message("A board can hold up to 12 agents.");return;}
        Agent a=source==null?new Agent("Agent "+(t.agents.size()+1),"claude",""):
            new Agent(source.title(),source.provider,source.task);
        t.agents.add(a);focus(t.agents.size()-1);
    }
    void options(Agent a){
        Team t=board();
        choose("Agent options",new String[]{"Duplicate assignment","Move to first","Copy result","Remove agent"},i->{
            if(i==0)newAgent(a);
            if(i==1){t.agents.remove(a);t.agents.add(0,a);t.selected=0;t.mode=0;render();}
            if(i==2){if(a.answer.isEmpty())message("Enter a result first.");else copy(a.answer);}
            if(i==3){
                if(t.agents.size()==1){message("Keep at least one agent.");return;}
                confirm("Remove "+a.title()+"?","This also removes its assignment and reply.","Remove",()->{
                    t.agents.remove(a);t.selected=0;t.mode=0;render();
                });
            }
        });
    }
    void projects(){
        String[] labels=new String[teams.size()+2];labels[0]="+  New project";labels[1]="Import a board";
        for(int i=0;i<teams.size();i++)labels[i+2]=(i==current?"✓  ":"")+teams.get(i).name;
        choose("Projects",labels,i->{
            if(i==0)name("New project","",n->{teams.add(starter(n));current=teams.size()-1;});
            else if(i==1)read();
            else{current=i-2;render();}
        });
    }
    void tools(){
        Team t=board();
        choose(t.name,new String[]{"Export board · JSON","Export report · Markdown","Import a board","Rename project",
            "Open web workspace","About AGORA 2.7","Delete project"},i->{
            if(i<2)confirm("Export project?","This unencrypted file includes the brief, assignments and all results. Save it somewhere private.","Choose location",()->write(i==0));
            if(i==2)read();
            if(i==3)name("Rename project",t.name,n->t.name=n);
            if(i==4)confirm("Open the web workspace?","The web edition adds local models and notes. Export JSON here and import it under New project to move your work. Your data stays separate.","Open",()->open("https://mongwoi-labs.github.io/AGORA/"));
            if(i==5)new AlertDialog.Builder(this).setTitle("AGORA 2.7").setMessage("Beyond Intelligence. Toward Wisdom.\n\nOpen the prompt library to start a brief or give a role an assignment. Sessions can keep up to 12 separate sign-ins on compatible WebViews. Close a panel to clear its profile. Copy & open prepares an assignment for you to paste into the service. Return here to log a completed run and pass the result to your next agent. Labels organize accounts locally. They never change sign-ins.\n\nBoards are saved on this device without extra encryption. Back up before uninstalling. External services have their own terms and account requirements.\n\nMongwoi Labs · MIT\nAndroidX WebKit and Core · Apache 2.0").setPositiveButton("Close",null).show();
            if(i==6)confirm("Delete "+t.name+"?","All assignments and results in this project will be removed from this device. This cannot be undone.","Delete",()->{
                teams.remove(current);if(teams.isEmpty())teams.add(starter("Home"));current=0;render();
            });
        });
    }
    void read(){
        try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType("*/*"),READ);}catch(RuntimeException e){message("A document picker is required.");}
    }
    void exportRun(String report){
        try{
            pending=report;
            Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType("text/plain").putExtra(Intent.EXTRA_TITLE,"AGORA-team-run.md");
            startActivityForResult(intent,WRITE);
        }catch(RuntimeException e){pending=null;message("Could not start export.");}
    }
    void write(boolean json){
        try{
            pending=json?board().export().toString(2):board().markdown();
            Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType(json?"application/json":"text/plain")
                .putExtra(Intent.EXTRA_TITLE,json?"AGORA-board.json":"AGORA-workspace.md");
            startActivityForResult(intent,WRITE);
        }catch(JSONException|RuntimeException e){pending=null;message("Could not start export.");}
    }
    @Override protected void onActivityResult(int req,int code,Intent data){
        super.onActivityResult(req,code,data);
        Uri doc=code==RESULT_OK&&data!=null?data.getData():null;
        String file=pending;pending=null;
        if(doc==null||!"content".equals(doc.getScheme()))return;
        if(req==WRITE&&file==null){message("Export interrupted. Please try again.");return;}
        new Thread(()->{
            try{
                if(req==WRITE){
                    try(OutputStream out=getContentResolver().openOutputStream(doc,"wt")){
                        if(out==null)throw new IOException();
                        out.write(file.getBytes(StandardCharsets.UTF_8));
                    }
                    runOnUiThread(()->message("Export saved."));
                }else if(req==READ){
                    ByteArrayOutputStream bytes=new ByteArrayOutputStream();
                    try(InputStream in=getContentResolver().openInputStream(doc)){
                        if(in==null)throw new IOException();
                        byte[] buf=new byte[8192];int n;
                        while((n=in.read(buf))>0){if(bytes.size()+n>12*1024*1024)throw new IOException();bytes.write(buf,0,n);}
                    }
                    Team item=parse(new JSONObject(bytes.toString("UTF-8")));
                    runOnUiThread(()->{
                        if(!isFinishing()&&!isDestroyed())confirm("Import "+item.name+"?",
                            item.agents.size()+" assignments will be added in a separate project. Review imported text before sharing it.","Import",()->{
                            teams.add(item);current=teams.size()-1;render();save();
                        });
                    });
                }
            }catch(Exception|StackOverflowError e){
                runOnUiThread(()->message(req==READ?"Choose a valid AGORA board JSON up to 12 MB.":"Export failed. Try another location."));
            }
        }).start();
    }
}
