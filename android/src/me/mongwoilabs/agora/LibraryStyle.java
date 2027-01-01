package me.mongwoilabs.agora;

import android.content.res.ColorStateList;
import android.graphics.*;
import android.graphics.drawable.*;
import android.view.*;
import android.widget.*;
import org.json.JSONObject;
import static me.mongwoilabs.agora.MainActivity.*;

/** Offline typefaces, shared topic artwork and comfortable tap targets. */
final class LibraryStyle {
    private final MainActivity app;
    private final Typeface display, body, strong;
    private final JSONObject themes;

    LibraryStyle(MainActivity app, JSONObject themes) {
        this.app = app;
        this.themes = themes;
        display = font("Heading", Typeface.SERIF);
        body = font("Body", Typeface.SANS_SERIF);
        strong = font("Strong", Typeface.DEFAULT_BOLD);
    }
    private Typeface font(String key, Typeface fallback) {
        try { return Typeface.createFromAsset(app.getAssets(), key + ".ttf"); }
        catch (RuntimeException missing) { return fallback; }
    }
    private JSONObject theme(JSONObject p) { return themes.optJSONObject(p.optString("domain")); }
    int color(JSONObject p) { return Color.parseColor(theme(p).optString("dark")); }
    String alias(JSONObject p) { return theme(p).optString("short"); }
    private int tint(int color, float ratio) {
        int result = 0xff000000;
        for (int n=0; n<=16; n+=8)
            result |= Math.round(((color>>n)&255)*ratio + ((PANEL>>n)&255)*(1-ratio))<<n;
        return result;
    }
    TextView text(String value, int size, int color, boolean bold) {
        TextView t = app.text(value,size,color,false);
        t.setTypeface(bold?strong:body);
        t.setIncludeFontPadding(false);
        t.setLineSpacing(0,1.12f);
        return t;
    }
    TextView heading(String title, int size) {
        TextView t = text(title,size,INK,false);
        t.setTypeface(display);
        t.setLetterSpacing(-0.025f);
        if(android.os.Build.VERSION.SDK_INT>=28)t.setAccessibilityHeading(true);
        return t;
    }
    void field(EditText f) {
        f.setTypeface(body);
        f.setTextSize(16);
        f.setMinHeight(app.dp(48));
        f.setBackground(app.panel(PANEL,BORDER,12));
        f.setOnFocusChangeListener((v,focused)->v.setBackground(app.panel(PANEL,focused?VIOLET:BORDER,12)));
    }
    Button action(String label, int bg, int color, Runnable run) {
        Button b = app.action(label,false,run);
        b.setTypeface(strong);
        b.setTextColor(color);
        b.setTextSize(14);
        b.setMinHeight(app.dp(48));
        b.setMinimumHeight(app.dp(48));
        b.setPadding(app.dp(7),app.dp(6),app.dp(7),app.dp(6));
        b.setBackground(new RippleDrawable(ColorStateList.valueOf(0x4088899f),
            app.panel(bg,0,12),null));
        return b;
    }
    LinearLayout topic(JSONObject p) {
        int ink=color(p);
        LinearLayout row=app.row();
        ImageView glyph=new ImageView(app);
        int id=app.getResources().getIdentifier(theme(p).optString("icon"),"drawable",app.getPackageName());
        if(id!=0)glyph.setImageResource(id);
        glyph.setBackground(app.panel(tint(ink,.17f),tint(ink,.32f),12));
        int inset=app.dp(8);
        glyph.setPadding(inset,inset,inset,inset);
        row.addView(glyph,new LinearLayout.LayoutParams(app.dp(39),app.dp(39)));
        app.cell(row,text(p.optString("domain"),13,ink,true),1,10);
        return row;
    }
    LinearLayout card(int accent) {
        LinearLayout card=new LinearLayout(app) {
            final Paint pen=new Paint(Paint.ANTI_ALIAS_FLAG);
            @Override protected void onDraw(Canvas canvas) {
                super.onDraw(canvas);
                pen.setStyle(Paint.Style.STROKE);
                pen.setStrokeWidth(app.dp(.7f));
                pen.setColor(accent);
                pen.setAlpha(48);
                canvas.save();
                canvas.translate(getWidth()-app.dp(44),-app.dp(17));
                canvas.rotate(-27);
                for(int r=12;r<98;r+=9)
                    canvas.drawOval(-app.dp(r),-app.dp(r*.58f),app.dp(r),app.dp(r*.58f),pen);
                canvas.restore();
            }
        };
        card.setOrientation(LinearLayout.VERTICAL);
        card.setWillNotDraw(false);
        GradientDrawable fill=new GradientDrawable(GradientDrawable.Orientation.TL_BR,
            new int[]{tint(accent,.105f),0xff171b2b,0xff171b2b});
        fill.setCornerRadius(app.dp(19));
        fill.setStroke(app.dp(1),tint(accent,.32f));
        card.setBackground(fill);
        card.setClipToOutline(true);
        card.setPadding(app.dp(16),app.dp(10),app.dp(16),app.dp(15));
        return card;
    }
}
