package me.mongwoilabs.agora;

import android.graphics.*;
import android.graphics.drawable.Drawable;
import android.view.View;
import android.view.animation.DecelerateInterpolator;
import android.animation.ValueAnimator;
import static me.mongwoilabs.agora.MainActivity.*;

/** One branch per row, one endpoint per real assignment. Tap for the accessible list. */
final class TeamMap extends View {
    private final Paint pen = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path route = new Path();
    private final Drawable mark;
    private final Team team;
    private float progress = 1;
    private ValueAnimator reveal;

    TeamMap(MainActivity app, Team team, boolean animate) {
        super(app);
        this.team = team;
        int id = getResources().getIdentifier("agora_mark", "drawable", app.getPackageName());
        mark = app.getDrawable(id);
        mark.setBounds(10, 24, 42, 56);
        setContentDescription("Team map");
        setFocusable(true);
        setOnClickListener(v -> app.showTeamMap());
        if (animate && ValueAnimator.areAnimatorsEnabled()) {
            reveal = ValueAnimator.ofFloat(0, 1);
            reveal.setDuration(800);
            reveal.setInterpolator(new DecelerateInterpolator());
            reveal.addUpdateListener(a -> { progress = (float)a.getAnimatedValue(); invalidate(); });
            reveal.start();
        }
    }

    @Override protected void onDetachedFromWindow() {
        if (reveal != null) reveal.cancel();
        super.onDetachedFromWindow();
    }

    private void paint(int color, float width) {
        pen.setColor(color);
        pen.setStrokeWidth(width);
        pen.setStyle(width == 0 ? Paint.Style.FILL : Paint.Style.STROKE);
        pen.setStrokeCap(Paint.Cap.ROUND);
        pen.setStrokeJoin(Paint.Join.ROUND);
    }

    @Override protected void onDraw(Canvas c) {
        super.onDraw(c);
        int n = team.agents.size(), columns = (n+3)/4, rows = (n+columns-1)/columns;
        float scale = Math.min(getWidth()/142f, getHeight()/80f);
        c.save();
        c.translate((getWidth()-142*scale)/2, (getHeight()-80*scale)/2);
        c.scale(scale, scale);
        paint(0x4037705B, 0);
        for (int x=6; x<140; x+=9) for (int y=4; y<80; y+=9) c.drawCircle(x,y,.85f,pen);
        for (int i=0; i<n; ++i) {
            float x = 112 + (i%columns-(columns-1)/2f)*20;
            float y = 40 + (i/columns-(rows-1)/2f)*19;
            if (i%columns==0) {
                route.reset();
                route.moveTo(47,40);
                route.cubicTo(68,40,63,y,83,y);
                route.lineTo(x + 20*(Math.min(columns,n-i)-1),y);
                paint(0xFF37705B,1.6f);
                c.drawPath(route,pen);
                if (progress<1) {
                    PathMeasure measure = new PathMeasure(route,false);
                    float[] pt = new float[2];
                    measure.getPosTan(measure.getLength()*progress,pt,null);
                    paint(JADE,0); c.drawCircle(pt[0],pt[1],2.1f,pen);
                }
            }
            String stage = team.agents.get(i).stage;
            boolean done = "Done".equals(stage), working = "In progress".equals(stage);
            paint(done ? JADE : PANEL,0);
            c.drawRoundRect(x-7,y-7,x+7,y+7,4,4,pen);
            paint(working || done ? JADE : 0xFF657C73,1.35f);
            c.drawRoundRect(x-7,y-7,x+7,y+7,4,4,pen);
            if (done) {
                paint(BG,1.7f);
                c.drawLine(x-3,y,x-1,y+2,pen); c.drawLine(x-1,y+2,x+3,y-2,pen);
            } else {
                paint(working ? JADE : MUTED,0);
                c.drawCircle(x,y-2,1.8f,pen);
                c.drawRoundRect(x-3,y+1,x+3,y+4,1.5f,1.5f,pen);
            }
        }
        paint(0xFF0E201A,0); c.drawRoundRect(4,18,48,62,12,12,pen);
        paint(isFocused() || isPressed() ? JADE : 0xFF37705B,1.6f);
        c.drawRoundRect(4,18,48,62,12,12,pen);
        mark.draw(c);
        c.restore();
    }
}
