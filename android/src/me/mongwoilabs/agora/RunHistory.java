package me.mongwoilabs.agora;

import java.time.*;
import java.util.*;
import java.text.NumberFormat;
import org.json.*;
import static me.mongwoilabs.agora.Team.*;

/** Per-project ledger. An explicit user action is the only source of Android run events. */
final class RunHistory {
    static final int LIMIT=1000;
    static final int[] PERIODS={1,7,30,0};
    static final String[] INTERVALS={"Today","Last 7 days","Last 30 days","All saved runs"};
    static final String[] BREAKDOWNS={"By agent","By service","By account label"};
    static final class Entry {
        final String id,role,provider,account;
        final long at;
        Entry(String id,String role,String provider,String account,long at){
            this.id=id; this.role=role; this.provider=provider; this.account=account; this.at=at;
        }
        String serviceName(){return service(provider)[1];}
    }
    static final class Row {
        final String label;
        final int color;
        int count;
        Row(String label,int color){this.label=label;this.color=color;}
        String share(int total){
            NumberFormat fmt=NumberFormat.getPercentInstance(Locale.ENGLISH);
            fmt.setMaximumFractionDigits(1);
            return fmt.format(total==0?0:count/(double)total);
        }
    }
    static final class Report {
        final ArrayList<Row> rows=new ArrayList<>();
        final ArrayList<Entry> recent=new ArrayList<>();
        final int[] daily;
        int total;
        Report(int days){daily=new int[days];}
    }
    final ArrayList<Entry> records=new ArrayList<>();
    void log(Agent a,long at){
        records.add(new Entry(a.id,a.title(),a.provider,a.account,at));
        if(records.size()>LIMIT)records.remove(0);
    }
    int count(Agent a){int n=0;for(Entry e:records)if(a.id.equals(e.id))n++;return n;}
    Report chart(Team t,int days,int by,long now){
        Report report=new Report(days);
        LinkedHashMap<String,Row> rows=new LinkedHashMap<>();
        if(by==0)for(Agent a:t.agents)rows.put(a.id,new Row(a.title(),rows.size()));
        ZoneId zone=ZoneId.systemDefault();
        long today=Instant.ofEpochMilli(now).atZone(zone).toLocalDate().toEpochDay();
        for(Entry e:records){
            long ago=today-Instant.ofEpochMilli(e.at).atZone(zone).toLocalDate().toEpochDay();
            if(e.at>now||(days>0&&ago>=days))continue;
            String key=e.id,name=e.role+" · Former agent";
            if(by==1){key=e.provider;name=e.serviceName();}
            if(by==2){
                key=e.provider+"\n"+e.account;
                name=(e.account.isEmpty()?"Unlabeled":e.account)+" · "+e.serviceName();
            }
            Row r=rows.get(key);
            if(r==null){r=new Row(name,rows.size());rows.put(key,r);}
            r.count++;report.total++;
            if(days>0)report.daily[days-1-(int)ago]++;
            report.recent.add(0,e);
            if(report.recent.size()>5)report.recent.remove(5);
        }
        report.rows.addAll(rows.values());
        report.rows.sort((a,b)->Integer.compare(b.count,a.count));
        return report;
    }
    // The native store is separate from the portable board document. Never trust imported metrics.
    JSONObject localState(Team t)throws JSONException{
        JSONObject local=t.export();
        JSONArray agents=new JSONArray(),events=new JSONArray();
        for(Agent a:t.agents)agents.put(new JSONArray().put(a.id).put(a.account));
        for(Entry e:records)events.put(new JSONArray().put(e.id).put(e.role).put(e.provider).put(e.account).put(e.at));
        if(t.run!=null)local.put("teamRun",t.run.json());
        return local.put("localAgents",agents).put("localRuns",events);
    }
    static Team restore(JSONObject state)throws JSONException{
        Team t=parse(state);
        if(state.has("teamRun"))t.run=TeamRun.restore(state.getJSONObject("teamRun"));
        JSONArray agents=state.optJSONArray("localAgents"),events=state.optJSONArray("localRuns");
        if(agents!=null&&agents.length()==t.agents.size())for(int i=0;i<agents.length();i++){
            JSONArray a=agents.getJSONArray(i);
            t.agents.get(i).id=UUID.fromString(a.getString(0)).toString();
            t.agents.get(i).account=a.getString(1);
        }
        if(events!=null)for(int i=Math.max(0,events.length()-LIMIT);i<events.length();i++){
            JSONArray e=events.getJSONArray(i);
            t.usage.records.add(new Entry(e.getString(0),e.getString(1),e.getString(2),e.getString(3),e.getLong(4)));
        }
        return t;
    }
}
