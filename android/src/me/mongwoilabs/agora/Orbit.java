package me.mongwoilabs.agora;

import android.content.Context;
import android.graphics.*;
import android.view.View;

/** A small static rendering for the Android header. No animation or GPU required. */
final class Orbit extends View {
    private final Paint stroke=new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path wave=new Path();
    Orbit(Context c){super(c);setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);}
    @Override protected void onDraw(Canvas c){
        float r=Math.min(getWidth()/3.6f,getHeight()/2.35f);
        c.translate(getWidth()/2f,getHeight()/2f);
        c.scale(r,r);
        c.rotate(-19);
        stroke.setStyle(Paint.Style.STROKE);stroke.setStrokeWidth(.022f);
        stroke.setColor(0x88D6B77A);c.drawOval(-1.74f,-.34f,1.74f,.34f,stroke);
        stroke.setColor(0x80987AFF);c.drawOval(-1.62f,-.48f,1.62f,.48f,stroke);
        stroke.setStyle(Paint.Style.FILL);stroke.setColor(0xff191832);c.drawCircle(0,0,1,stroke);
        stroke.setStyle(Paint.Style.STROKE);
        stroke.setShader(new LinearGradient(-.5f,1,.6f,-1,0xffB392FF,0xff50E5C2,Shader.TileMode.CLAMP));
        c.drawCircle(0,0,1,stroke);
        for (int i=-7;i<=7;i++){
            float y=i/8f,x=(float)Math.sqrt(1-y*y);
            wave.reset();wave.moveTo(-x,y);
            wave.cubicTo(-x*.5f,y-.62f*x,x*.5f,y+.62f*x,x,y);c.drawPath(wave,stroke);
        }
        stroke.setShader(null);stroke.setStyle(Paint.Style.FILL);
        stroke.setColor(0xff50E5C2);c.drawCircle(1.42f,.22f,.096f,stroke);
        stroke.setColor(0xffE3BE74);c.drawCircle(-1.49f,-.18f,.075f,stroke);
    }
}
