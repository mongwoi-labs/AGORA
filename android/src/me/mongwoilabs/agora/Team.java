package me.mongwoilabs.agora;

import java.util.ArrayList;
import java.util.UUID;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Android uses the same portable board format as Projects on the web. */
final class Team {
    static final String[] VIEWS = {"Grid","Focus","Pipeline","Split"};
    static final String[] STATES = {"Ready","In progress","Done"};
    static final int SESSION_LIMIT = 12;
    static final String[][] SERVICES = {
        {"muse-web","Meta Muse","https://muse.ai/"},
        {"manus-web","Manus","https://manus.im/"},
        {"claude","Claude","https://claude.ai/"},
        {"chatgpt","ChatGPT","https://chatgpt.com/"},
        {"openai-dots","OpenAI Dots","https://chatgpt.com/dots/start"},
        {"gemini","Gemini","https://gemini.google.com/"},
        {"grok","Grok","https://grok.com/"},
        {"perplexity","Perplexity","https://www.perplexity.ai/"},
        {"deepseek","DeepSeek","https://chat.deepseek.com/"},
        {"mistral","Le Chat","https://chat.mistral.ai/"},
        {"copilot","Copilot","https://copilot.microsoft.com/"},
        {"notebooklm","NotebookLM","https://notebooklm.google.com/"},
        {"google-ai-studio","Google AI Studio","https://aistudio.google.com/"},
        {"openai-gpts","OpenAI GPTs","https://chatgpt.com/gpts"},
        {"claude-projects","Claude Projects","https://claude.ai/projects"},
        {"meta-ai","Meta AI","https://www.meta.ai/"},
        {"huggingface","Hugging Face Chat","https://huggingface.co/chat"},
        {"poe","Poe","https://poe.com/"},
        {"codex","OpenAI Codex","https://chatgpt.com/codex"},
        {"claude-code","Claude Code","https://claude.ai/code"},
        {"github-copilot","GitHub Copilot","https://github.com/copilot"},
        {"qwen","Qwen","https://chat.qwen.ai/"},
        {"kimi","Kimi","https://www.kimi.com/"},
        {"z-ai","Z.ai · GLM","https://chat.z.ai/"},
        {"genspark","Genspark","https://www.genspark.ai/"},
        {"you","You.com","https://you.com/"},
        {"doubao","Doubao","https://www.doubao.com/chat/"},
        {"replit","Replit Agent","https://replit.com/"},
        {"v0","v0","https://v0.app/"},
        {"bolt","Bolt","https://bolt.new/"},
        {"lovable","Lovable","https://lovable.dev/"},
    };
    static String[] service(String id) {
        for (String[] row:SERVICES) if(row[0].equals(id)) return row;
        // Never treat a provider ID from an imported board as a destination.
        return new String[]{id,"Choose service",""};
    }
    static int index(String[] values,String value){
        for(int i=0;i<values.length;i++) if(values[i].equals(value))return i;
        return 0;
    }
    static final class Agent {
        String account="";
        String id=UUID.randomUUID().toString(), role, provider, task, answer="", stage=STATES[0];
        Agent(String role,String provider,String task){
            this.role=role;this.provider=provider;this.task=task;
        }
        String title(){return role.trim().isEmpty()?"Agent":role;}
        String prompt(String brief) {
            return ("Role: "+title()+"\n\n"+brief.trim()+"\n\n"+task.trim()).trim();
        }
    }
    TeamRun run;
    final RunHistory usage=new RunHistory();
    String name, brief="";
    int mode=0, selected=0;
    final ArrayList<Agent> agents=new ArrayList<>();
    Team(String name){this.name=name;}
    static Team starter(String title) {
        Team t=new Team(title);
        t.agents.add(new Agent("Researcher","muse-web","Find reliable sources and flag any uncertainties."));
        t.agents.add(new Agent("Builder","manus-web","Turn the brief into a practical first draft."));
        t.agents.add(new Agent("Reviewer","claude","Check assumptions and suggest specific improvements."));
        return t;
    }
    JSONObject export() throws JSONException {
        JSONArray slots=new JSONArray();
        for(Agent a:agents)slots.put(new JSONObject().put("id",a.id).put("role",a.role)
                .put("provider",a.provider).put("task",a.task).put("answer",a.answer).put("stage",a.stage));
        JSONObject plan=new JSONObject().put("view",VIEWS[mode]).put("brief",brief).put("slots",slots);
        return new JSONObject().put("format","agora-board-1").put("name",name).put("plan",plan);
    }
    String markdown() {
        StringBuilder result=new StringBuilder("# "+name+"\n\n"+brief);
        for(Agent a:agents)result.append("\n\n## ").append(a.title()).append(" · ")
            .append(service(a.provider)[1]).append(" · ").append(a.stage)
            .append("\n\n").append(a.task).append("\n\n").append(a.answer);
        return result.toString();
    }
    private static String field(JSONObject src,String key,int max)throws JSONException{
        Object v=src.get(key);
        if(!(v instanceof String)||((String)v).length()>max)throw new JSONException("Unexpected "+key);
        return (String)v;
    }
    static Team parse(JSONObject doc)throws JSONException{
        if(!"agora-board-1".equals(doc.optString("format")))throw new JSONException("Unsupported format");
        Team t=new Team(field(doc,"name",120));
        if(t.name.trim().isEmpty())t.name="Imported board";
        JSONObject plan=doc.getJSONObject("plan");
        t.mode=index(VIEWS,field(plan,"view",16));
        t.brief=field(plan,"brief",50000);
        JSONArray slots=plan.getJSONArray("slots");
        if(slots.length()<1||slots.length()>12)throw new JSONException("Invalid team size");
        for(int i=0;i<slots.length();i++){
            JSONObject row=slots.getJSONObject(i);
            Agent a=new Agent(field(row,"role",160),field(row,"provider",192),field(row,"task",50000));
            a.answer=field(row,"answer",160000);
            a.stage=STATES[index(STATES,field(row,"stage",32))];
            t.agents.add(a);
        }
        if(t.mode==3&&slots.length()<2)t.mode=0;
        return t;
    }
}
