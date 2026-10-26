package com.progressstack.qa;
import com.android.uiautomator.core.UiDevice;
import com.android.uiautomator.core.Configurator;
import com.android.uiautomator.testrunner.UiAutomatorTestCase;
import android.view.accessibility.AccessibilityNodeInfo;
import android.graphics.Rect;
import org.xmlpull.v1.XmlSerializer;
public class DumpLiveHierarchy extends UiAutomatorTestCase {
  public void testDump() throws Exception {
    Configurator.getInstance().setWaitForIdleTimeout(0);
    java.lang.reflect.Method getBridge=UiDevice.class.getDeclaredMethod("getAutomatorBridge");getBridge.setAccessible(true);
    Object bridge=getBridge.invoke(getUiDevice());
    java.lang.reflect.Method getRoot=null;
    for(Class<?> c=bridge.getClass();c!=null;c=c.getSuperclass()){
      try{getRoot=c.getDeclaredMethod("getRootInActiveWindow");break;}catch(NoSuchMethodException ignored){}
    }
    if(getRoot==null)throw new Exception("Root reader unavailable");getRoot.setAccessible(true);
    AccessibilityNodeInfo root=null;
    for(int i=0;i<10&&root==null;i++){sleep(100);root=(AccessibilityNodeInfo)getRoot.invoke(bridge);}
    if(root==null)throw new Exception("No active accessibility root");
    java.io.FileOutputStream out=new java.io.FileOutputStream("/data/local/tmp/sc-live.xml");
    try{XmlSerializer xml=android.util.Xml.newSerializer();xml.setOutput(out,"UTF-8");xml.startDocument("UTF-8",true);xml.startTag("","hierarchy");dump(root,xml);xml.endTag("","hierarchy");xml.endDocument();xml.flush();}finally{out.close();}
  }
  private static String text(CharSequence value){return value==null?"":value.toString();}
  private static void dump(AccessibilityNodeInfo node,XmlSerializer xml)throws Exception{
    Rect r=new Rect();node.getBoundsInScreen(r);xml.startTag("","node");
    xml.attribute("","class",text(node.getClassName()));xml.attribute("","text",text(node.getText()));xml.attribute("","content-desc",text(node.getContentDescription()));xml.attribute("","resource-id",text(node.getViewIdResourceName()));
    xml.attribute("","enabled",String.valueOf(node.isEnabled()));xml.attribute("","checked",String.valueOf(node.isChecked()));xml.attribute("","bounds","["+r.left+","+r.top+"]["+r.right+","+r.bottom+"]");
    for(int i=0;i<node.getChildCount();i++){AccessibilityNodeInfo child=node.getChild(i);if(child!=null)dump(child,xml);}xml.endTag("","node");
  }
}
