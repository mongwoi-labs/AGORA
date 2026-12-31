package me.mongwoilabs.agora;

import android.app.Dialog;
import android.content.SharedPreferences;
import android.view.*;
import android.widget.*;
import java.io.*;
import java.util.*;
import java.util.regex.*;
import org.json.*;
import static me.mongwoilabs.agora.MainActivity.*;

/** Offline catalog. Only favorite IDs are stored until an explicit append. */
final class PromptLibrary {
    private static final Pattern VARIABLE=Pattern.compile("\\{\\{([a-z_]+)\\}\\}");
    private final MainActivity app;
    private final SharedPreferences prefs;
    private final List<JSONObject> entries=new ArrayList<>();
    private final List<String> domains=new ArrayList<>(Arrays.asList("All topics","Favorites"));
    private final Dialog dialog;
    private final LinearLayout layout;
    private LinearLayout cards;
    private ScrollView scroll;
    private TextView total;
    private ListView resultsView;
    private final ArrayList<JSONObject> matches=new ArrayList<>();
    private Button filter;
    private int group;
    private String query="";
    private boolean editing;

    PromptLibrary(MainActivity app){
        this.app=app;
        prefs=app.getSharedPreferences("prompt-stars-v1",0);
        dialog=new Dialog(app,android.R.style.Theme_Material_NoActionBar);
        layout=app.column(); layout.setBackgroundColor(BG);
        int side=app.dp(16);
        layout.setPadding(side,app.dp(12),side,app.dp(12));
        dialog.setContentView(layout);
        dialog.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        if(android.os.Build.VERSION.SDK_INT>=35)layout.setOnApplyWindowInsetsListener((v,w)->{
            android.graphics.Insets i=w.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
            v.setPadding(i.left+side,i.top+app.dp(8),i.right+side,i.bottom+app.dp(8));return WindowInsets.CONSUMED;
        });
        dialog.setOnKeyListener((d,k,e)->{
            if(k!=KeyEvent.KEYCODE_BACK || !editing)return false;
            if(e.getAction()==KeyEvent.ACTION_UP)browse();
            return true;
        });
    }
    void show(){
        try(BufferedReader in=new BufferedReader(new InputStreamReader(app.getAssets().open("library.json"),"UTF-8"))){
            StringBuilder source=new StringBuilder();
            String line;
            while((line=in.readLine())!=null)source.append(line);
            JSONArray items=new JSONArray(source.toString());
            for(int i=0;i<items.length();i++){
                JSONObject item=items.getJSONObject(i);entries.add(item);
                String domain=item.getString("domain");if(!domains.contains(domain))domains.add(domain);
            }
            browse();dialog.show();
        }catch(IOException|JSONException e){app.message("The prompt library could not load. Reopen AGORA to retry.");}
    }
    private void header(String title, String label, Runnable action){
        layout.removeAllViews();
        LinearLayout bar=app.row();
        app.cell(bar,app.text(title,21,INK,true),1,0);
        app.cell(bar,app.action(label,false,action),0,4);
        app.add(layout,bar,0);
    }
    private void list(){
        scroll=new ScrollView(app);
        cards=app.column();
        cards.setPadding(0,0,0,app.dp(18));
        scroll.addView(cards);
        layout.addView(scroll,new LinearLayout.LayoutParams(FULL,0,1));
    }
    private void browse(){
        editing=false;
        header("Prompt library","Close",dialog::dismiss);
        app.add(layout,app.field(query,"Search prompts or topics",180,1,q->{query=q;results();}),12);
        LinearLayout bar=app.row();
        filter=app.action(domains.get(group)+"  ▾",false,()->app.choose("Browse prompts",domains.toArray(new String[0]),i->{
            group=i;filter.setText(domains.get(i)+"  ▾"); results();
        }));
        total=app.text("",13,MINT,true);
        app.cell(bar,filter,1,0);app.cell(bar,total,0,10);app.add(layout,bar,8);
        resultsView=new ListView(app);
        resultsView.setDivider(null);
        resultsView.setDividerHeight(app.dp(10));
        resultsView.setPadding(0,app.dp(10),0,app.dp(12));
        resultsView.setClipToPadding(false);
        resultsView.setAdapter(new BaseAdapter(){
            @Override public int getCount(){return matches.size();}
            @Override public JSONObject getItem(int pos){return matches.get(pos);}
            @Override public long getItemId(int pos){return pos;}
            @Override public View getView(int pos,View old,ViewGroup parent){return makeCard(getItem(pos));}
        });
        layout.addView(resultsView,new LinearLayout.LayoutParams(FULL,0,1));
        results();
    }
    private boolean starred(JSONObject p){return prefs.getBoolean(p.optString("id"),false);}
    private void results(){
        matches.clear();
        String[] words=query.trim().toLowerCase(Locale.ROOT).split("\\s+");

        for(JSONObject p:entries){
            if(group==1&&!starred(p) || group>1&&!domains.get(group).equals(p.optString("domain")))continue;
            String source=(p.optString("domain")+" "+p.optString("title")+" "+p.optString("goal")+" "+p.optString("body")).toLowerCase(Locale.ROOT);
            boolean match=true;
            for(String word:words)if(!source.contains(word))match=false;
            if(!match)continue;
            matches.add(p);
        }
        int count=matches.size();
        total.setText(count==0?"No results":count+" prompt"+(count==1?"":"s"));
        ((BaseAdapter)resultsView.getAdapter()).notifyDataSetChanged();
        resultsView.setSelection(0);
    }
    private View makeCard(JSONObject p){
            LinearLayout card=app.card(BORDER),row=app.row();
            app.cell(row,app.text(p.optString("domain"),13,VIOLET,true),1,0);
            Button star=app.action(starred(p)?"★":"☆",false,()->{});
            star.setTextSize(20);star.setTextColor(GOLD);star.setMinimumWidth(app.dp(48));
            star.setContentDescription("Favorite "+p.optString("title"));star.setSelected(starred(p));
            star.setOnClickListener(v->{
                prefs.edit().putBoolean(p.optString("id"),!starred(p)).apply();
                star.setText(starred(p)?"★":"☆");star.setSelected(starred(p));if(group==1)results();
            });
            app.cell(row,star,0,0);app.add(card,row,0);
            app.add(card,app.text(p.optString("title"),18,INK,true),3);
            app.add(card,app.text(p.optString("goal"),14,MUTED,false),6);
            card.setOnClickListener(v->edit(p));card.setFocusable(true);
            return card;
    }
    private void edit(JSONObject p){
        editing=true;
        header(p.optString("domain"),"‹ Library",this::browse);
        list();
        app.add(cards,app.text(p.optString("title"),22,INK,true),15);
        app.add(cards,app.text("Fill in the details. Keep passwords and private data out.",14,MUTED,false),8);
        String template=p.optString("body");
        LinkedHashMap<String,String> values=new LinkedHashMap<>();
        Matcher m=VARIABLE.matcher(template);
        while(m.find())values.put(m.group(1),"");
        TextView preview=app.text(template,16,INK,false);
        for(String key:values.keySet()){
            String label=key.replace('_',' ');
            label=Character.toUpperCase(label.charAt(0))+label.substring(1);
            app.add(cards,app.text(label,14,VIOLET,true),14);
            app.add(cards,app.field("",label,8000,4,s->{
                values.put(key,s);
                StringBuffer out=new StringBuffer();
                Matcher vars=VARIABLE.matcher(template);
                while(vars.find()){
                    String value=values.get(vars.group(1)).trim();
                    vars.appendReplacement(out,Matcher.quoteReplacement(value.isEmpty()?vars.group():value));
                }
                vars.appendTail(out);
                preview.setText(out);
            }),5);
        }
        app.add(cards,app.text("Preview",14,MINT,true),16);
        preview.setTextIsSelectable(true);preview.setLineSpacing(0,1.12f);app.add(cards,preview,8);
        LinearLayout actions=app.row();
        app.cell(actions,app.action("Copy",false,()->app.copy(preview.getText().toString())),1,0);
        app.cell(actions,app.action("Add to board",true,()->{
            Team t=app.board();
            ArrayList<String> names=new ArrayList<>();names.add("Shared brief");
            for(Team.Agent a:t.agents)names.add(a.title()+" · "+Team.service(a.provider)[1]);
            app.choose("Append prompt to",names.toArray(new String[0]),i->{
                Team.Agent agent=i==0?null:t.agents.get(i-1);
                String before=agent==null?t.brief:agent.task;
                String updated=before+(before.isEmpty()?"":"\n\n")+preview.getText();
                if(updated.length()>50000){app.message("Combined text exceeds 50,000 characters.");return;}
                dialog.dismiss();
                if(agent==null){t.brief=updated;app.render();}
                else{agent.task=updated;agent.stage=Team.STATES[0];app.focus(i-1);}
                app.save();app.message("Prompt added to "+names.get(i)+".");
            });
        }),1.5f,8);
        app.add(layout,actions,8);
    }
}
