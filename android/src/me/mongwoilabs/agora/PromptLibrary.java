package me.mongwoilabs.agora;

import android.app.Dialog;
import android.content.SharedPreferences;
import android.view.*;
import android.widget.*;
import java.io.*;
import java.util.*;
import android.graphics.Typeface;
import android.app.AlertDialog;
import android.view.inputmethod.InputMethodManager;
import org.json.*;
import static me.mongwoilabs.agora.MainActivity.*;

/** Offline catalog. Only favorite IDs are stored until an explicit append. */
final class PromptLibrary {
    private final MainActivity app;
    private final SharedPreferences prefs;
    private final List<JSONObject> entries=new ArrayList<>();
    private final List<String> domains=new ArrayList<>(Arrays.asList("All topics"));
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
    private boolean editing, onlyFavorites;
    private int firstVisible,offset;
    private LibraryStyle style;
    private TextView empty;
    private Button favorites;

    PromptLibrary(MainActivity app){
        this.app=app;
        prefs=app.getSharedPreferences("prompt-stars-v1",0);
        dialog=new Dialog(app,android.R.style.Theme_Material_NoActionBar);
        layout=app.column(); layout.setBackgroundColor(0xff0d101d);
        layout.setFocusableInTouchMode(true);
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
    private JSONObject examples;
    private JSONObject asset(String filename) throws IOException,JSONException {
        try (BufferedReader in=new BufferedReader(new InputStreamReader(app.getAssets().open(filename),"UTF-8"))) {
            StringBuilder json=new StringBuilder();
            String line;
            while ((line=in.readLine())!=null) json.append(line);
            return new JSONObject(json.toString());
        }
    }
    void show(){
        try(BufferedReader in=new BufferedReader(new InputStreamReader(app.getAssets().open("library.json"),"UTF-8"))){
            style=new LibraryStyle(app,asset("topics.json"));
            examples=asset("libraryExamples.json").getJSONObject("examples");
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
        layout.requestFocus();
        if(layout.getWindowToken()!=null)
            ((InputMethodManager)app.getSystemService("input_method")).hideSoftInputFromWindow(layout.getWindowToken(),0);
        layout.removeAllViews();
        LinearLayout bar=app.row();
        app.cell(bar,style.heading(title,editing?23:28),1,0);
        if(!editing){
            total=style.text("",12,0xffc9bcff,true);
            total.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
            app.cell(bar,total,0,4);
        }
        Button control=style.action(label,SOFT,INK,action);
        control.setMinWidth(app.dp(48));
        control.setContentDescription(editing?"Back to library":"Close");
        app.cell(bar,control,0,7);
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
        app.add(layout,style.action("Get the free PDF   ↗",VIOLET,BG,()->app.open("https://mongwoi-labs.github.io/AGORA/prompt-library/")),8);
        EditText search=app.field(query,"Search prompts or topics",180,1,q->{query=q;results();});
        style.field(search);
        search.setSingleLine(true);
        search.setImeOptions(android.view.inputmethod.EditorInfo.IME_ACTION_SEARCH);
        app.add(layout,search,10);
        LinearLayout bar=app.row();
        filter=style.action(domains.get(group)+"  ▾",SOFT,INK,()->app.choose("Browse prompts",domains.toArray(new String[0]),i->{
            group=i;filter.setText(domains.get(i)+"  ▾"); results();
        }));
        filter.setSingleLine();
        filter.setEllipsize(android.text.TextUtils.TruncateAt.END);
        favorites=style.action("Favorites",SOFT,INK,()->{onlyFavorites=!onlyFavorites;results();});
        app.cell(bar,filter,1,0);app.cell(bar,favorites,0,10);app.add(layout,bar,8);
        empty=style.text("",15,MUTED,false);
        empty.setGravity(Gravity.CENTER);
        empty.setOnClickListener(v->{onlyFavorites=false;group=0;filter.setText(domains.get(0)+"  ▾");search.setText("");});
        app.add(layout,empty,0);
        resultsView=new ListView(app);
        resultsView.setDivider(null);
        resultsView.setItemsCanFocus(true);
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
        resultsView.setSelectionFromTop(firstVisible,offset);
    }
    private boolean starred(JSONObject p){return prefs.getBoolean(p.optString("id"),false);}
    private void results(){
        matches.clear();
        String[] words=query.trim().toLowerCase(Locale.ROOT).split("\\s+");

        for(JSONObject p:entries){
            if(onlyFavorites&&!starred(p) || group>0&&!domains.get(group).equals(p.optString("domain")))continue;
            String source=(style.alias(p)+" "+p.optString("domain")+" "+p.optString("title")+" "+p.optString("goal")+" "+p.optString("body")+" "+examples.optString(p.optString("id"))).toLowerCase(Locale.ROOT);
            boolean match=true;
            for(String word:words)if(!source.contains(word))match=false;
            if(!match)continue;
            matches.add(p);
        }
        int count=matches.size();
        favorites.setText(onlyFavorites?"★ Favorites":"☆ Favorites");
        favorites.setSelected(onlyFavorites);
        favorites.setTextColor(onlyFavorites?GOLD:INK);
        empty.setVisibility(count==0?View.VISIBLE:View.GONE);
        if(count==0){
            empty.setPadding(0,app.dp(28),0,app.dp(28));
            empty.setText("No matching prompts. Tap to clear the filters.");
        }
        total.setText(count==0?"No results":count+" prompt"+(count==1?"":"s"));
        ((BaseAdapter)resultsView.getAdapter()).notifyDataSetChanged();
        resultsView.setSelection(0);
    }
    private void copy(Button button, String message) {
        try {
            app.copy(message);
            String original=button.getText().toString();
            if("Copied".equals(original))return;
            button.setText("Copied");
            button.announceForAccessibility("Prompt copied");
            button.postDelayed(()->button.setText(original),2000);
        } catch (RuntimeException unavailable) {
            TextView text=style.text(message,16,INK,false);
            text.setTextIsSelectable(true);
            int pad=app.dp(18);text.setPadding(pad,pad,pad,pad);
            ScrollView content=new ScrollView(app);content.addView(text);
            new AlertDialog.Builder(app,android.R.style.Theme_Material_Dialog_Alert)
                .setTitle("Clipboard unavailable. Select text to copy.")
                .setView(content).setPositiveButton("Close",null).show();
        }
    }
    private LibraryText prompt(JSONObject p) {
        return new LibraryText(p.optString("body"),p.optString("opening"));
    }
    private View makeCard(JSONObject p){
        int accent=style.color(p);
        LinearLayout card=style.card(accent),row=app.row();
        app.cell(row,style.topic(p),1,0);
        Button star=style.action(starred(p)?"★":"☆",0,starred(p)?GOLD:MUTED,()->{});
        star.setTypeface(Typeface.DEFAULT);
        star.setTextSize(22);star.setMinimumWidth(app.dp(48));
        star.setContentDescription("Favorite "+p.optString("title"));star.setSelected(starred(p));
        star.setOnClickListener(v->{
            prefs.edit().putBoolean(p.optString("id"),!starred(p)).apply();
            star.setText(starred(p)?"★":"☆");star.setTextColor(starred(p)?GOLD:MUTED);
            star.setSelected(starred(p));if(onlyFavorites)results();
        });
        app.cell(row,star,0,0);app.add(card,row,0);
        TextView title=style.text(p.optString("title"),19,INK,true);
        title.setLetterSpacing(-.025f);
        app.add(card,title,7);
        app.add(card,style.text(p.optString("goal"),14,MUTED,false),5);
        LinearLayout actions=app.row();
        Button copy=style.action("Copy prompt",accent,BG,()->{});
        copy.setContentDescription("Copy prompt · "+p.optString("title"));
        copy.setOnClickListener(v->copy(copy,prompt(p).render()));
        Button edit=style.action("Customize",0,MUTED,()->edit(p,false));
        edit.setContentDescription("Customize "+p.optString("title"));
        app.cell(actions,copy,1.12f,0);
        app.cell(actions,edit,1,8);
        app.add(card,actions,14);
        Button example=style.action("View full example",SOFT,INK,()->edit(p,true));
        example.setContentDescription("View full example · "+p.optString("title"));
        app.add(card,example,6);
        card.setOnClickListener(v->edit(p,false));card.setFocusable(true);
        return card;
    }
    private void edit(JSONObject p,boolean sample){
        firstVisible=resultsView.getFirstVisiblePosition();
        offset=resultsView.getChildCount()==0?0:resultsView.getChildAt(0).getTop()-resultsView.getPaddingTop();
        editing=true;
        header(sample?"Example":"Customize","‹ Library",this::browse);
        list();
        int accent=style.color(p);
        app.add(cards,style.topic(p),12);
        app.add(cards,style.heading(p.optString("title"),26),12);
        app.add(cards,style.text(sample?"Try this fictional example as written, or edit the details below.":"Fill in what you know. The assistant will ask for missing details.",14,MUTED,false),8);
        LibraryText text=prompt(p);
        JSONObject example=examples.optJSONObject(p.optString("id"));
        JSONObject values=sample&&example!=null?example.optJSONObject("fields"):null;
        if(values!=null)for(String key:text.fields())text.put(key,values.optString(key));
        TextView preview=style.text(text.render(),16,INK,false);
        Button copy=style.action("Copy",accent,BG,()->{});
        copy.setOnClickListener(v->copy(copy,preview.getText().toString()));
        for(String key:text.fields()){
            String label=LibraryText.label(key);
            app.add(cards,style.text(label,14,accent,true),14);
            EditText field=app.field(values==null?"":values.optString(key),label,8000,4,value->{
                text.put(key,value);
                preview.setText(text.render());
                copy.setText("Copy");
            });
            style.field(field);
            app.add(cards,field,6);
        }
        LinearLayout block=app.card(BORDER);
        app.add(block,style.text("Preview",15,accent,true),0);
        preview.setTextIsSelectable(true);preview.setLineSpacing(0,1.18f);app.add(block,preview,8);
        app.add(cards,block,16);
        if(sample&&example!=null) {
            String next=example.optString("followUp");
            app.add(cards,style.text("After the first answer",15,accent,true),20);
            TextView follow=style.text(next,16,INK,false);
            follow.setTextIsSelectable(true);app.add(cards,follow,8);
            Button again=style.action("Copy follow-up",SOFT,INK,()->{});
            again.setOnClickListener(v->copy(again,next));
            app.add(cards,again,8);
        }
        LinearLayout actions=app.row();
        app.cell(actions,copy,1,0);
        app.cell(actions,style.action("Add to board",INK,BG,()->{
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
