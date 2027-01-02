// Copyright (C) 2026 GalWeb contributors
// SPDX-License-Identifier: GPL-3.0-only
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Web.Script.Serialization;

sealed partial class GalWeb {
    Form hub;
    Process centerHost;
    string kitPath="",kiriPath="",agePath="",onsPath="",centerUrl;
    Action<string> browseCenter = url=>Process.Start(new ProcessStartInfo(url){UseShellExecute=true});
    void CloseCenter(){
        var p=centerHost;centerHost=null;centerUrl=null;
        if(p==null)return;
        try{p.StandardInput.Close();if(!p.WaitForExit(2000))p.Kill();}catch{}
        p.Dispose();
    }
    void Center(){
        if(hub!=null&&!hub.IsDisposed){hub.Activate();return;}
        var win=hub=new Form {Name="center",Text="GalWeb   /   浏览器运行中心",BackColor=Paper,ForeColor=Ink,
            StartPosition=FormStartPosition.CenterParent,ClientSize=new Size(690,565),Font=Face(14,false),
            FormBorderStyle=FormBorderStyle.FixedDialog,MaximizeBox=false,MinimizeBox=false,Icon=Icon,AutoScaleMode=AutoScaleMode.None};
        Txt(win,"浏览器运行中心",24,12,640,40,21,Ink,true);
        Txt(win,"可直接打开，或先选自备的运行器目录。路径只在当前桌面会话保留。",24,56,645,27,14,Muted);
        Control[] picks=new Control[8];
        Func<string,string,string,int,int,TextBox> row=(key,label,value,y,i)=>{
            Txt(win,label,24,y,634,25,14,Ink,true);
            var box=Place(win,new TextBox{Name=key,AccessibleName=label,Text=value,MaxLength=620,Font=Face(15,false)},24,y+32,523,31);
            var btn=Place(win,new Button{Name=key+"Pick",Text="浏览…",FlatStyle=FlatStyle.Flat,BackColor=Blue},560,y+26,104,38);
            btn.FlatAppearance.BorderSize=0;
            btn.Click+=(o,e)=>{using(var d=new FolderBrowserDialog{Description=label,ShowNewFolderButton=false})
                if(d.ShowDialog(win)==DialogResult.OK)box.Text=d.SelectedPath;};
            picks[i]=box;picks[i+1]=btn;
            return box;
        };
        var kit=row("kit","Ren’Py 组件父目录（下方 ONS 和 AGE 留空时共用）",kitPath,94,0);
        var kiri=row("kiri","Kirikiroid2 Web / KAG3 组件目录（可选）",kiriPath,174,2);
        var onsKit=row("onsKit","ONS 组件父目录（含 onsyuri_web 和字体）",onsPath,254,4);
        var ageKit=row("ageKit","AGE 组件父目录（含 age-wasm）",agePath,334,6);
        var msg=Txt(win,"使用组件时核对版本。关闭此窗口会停止服务，请先在游戏页保存。",24,409,641,65,14,Muted);
        msg.Name="centerStatus";
        var start=Place(win,new Button{Name="openCenter",Text="打开运行中心  ↗",BackColor=Teal,ForeColor=Color.White,FlatStyle=FlatStyle.Flat,Font=Face(15,true)},24,490,248,48);
        var stop=Place(win,new Button{Name="stopCenter",Text="停止服务",BackColor=Blue,ForeColor=Ink,FlatStyle=FlatStyle.Flat,Enabled=false},284,490,125,48);
        start.FlatAppearance.BorderSize=stop.FlatAppearance.BorderSize=0;
        Action<bool> running=on=>{
            foreach(var c in picks)c.Enabled=!on;
            stop.Enabled=on; start.Text=on?"重新打开运行中心  ↗":"打开运行中心  ↗";
        };
        stop.Click+=(o,e)=>{CloseCenter();running(false);msg.Text="已停止。原有游戏标签页请手动关闭。";};
        win.FormClosed+=(o,e)=>{CloseCenter();hub=null;};
        start.Click+=async(o,e)=>{
            start.Enabled=false;
            try{
                if(centerHost==null||centerHost.HasExited||centerUrl==null){
                    CloseCenter();
                    kitPath=kit.Text.Trim().Trim('"');kiriPath=kiri.Text.Trim().Trim('"');
                    onsPath=onsKit.Text.Trim().Trim('"');agePath=ageKit.Text.Trim().Trim('"');
                    foreach(var path in new[]{kitPath,kiriPath,onsPath,agePath}){
                        if(path.Length>0&&(!System.Text.RegularExpressions.Regex.IsMatch(path,@"\A[A-Za-z]:[\\/][^:*?""<>|]+\z")||
                            new DriveInfo(Path.GetPathRoot(path)).DriveType!=DriveType.Fixed||!Directory.Exists(path))){
                            msg.Text="请输入存在的本机固定盘目录。暂不使用的组件可以留空。";running(false);return;
                        }
                    }
                    msg.Text="正在打开本机运行中心…";
                    foreach(var c in picks)c.Enabled=false;
                    var psi=Node("control.mjs");psi.WorkingDirectory=Path.Combine(app,"center");
                    var p=centerHost=Process.Start(psi);
                    p.BeginErrorReadLine();
                    var read=p.StandardOutput.ReadLineAsync();
                    var line=new JavaScriptSerializer().Serialize(new {kit=kitPath,kiri=kiriPath,onsKit=onsPath,ageKit=agePath});
                    var buf=Encoding.UTF8.GetBytes(line+"\n");
                    p.StandardInput.BaseStream.Write(buf,0,buf.Length);p.StandardInput.BaseStream.Flush();
                    var done=await Task.WhenAny(read,Task.Delay(15000));
                    if(win.IsDisposed||p!=centerHost)return;
                    if(done!=read)throw new TimeoutException();
                    var link=await read;
                    if(link==null||!System.Text.RegularExpressions.Regex.IsMatch(link,@"\Ahttp://127\.0\.0\.1:47665/[0-9a-f]{40}/panel\z"))throw new InvalidDataException();
                    centerUrl=link;
                }
                browseCenter(centerUrl); running(true);
                msg.Text="已打开本机浏览器。进入对应引擎后选择项目。请先保存并关闭游戏页，再停止或切换组件。";
            }catch{
                if(!win.IsDisposed){CloseCenter();running(false);msg.Text="启动失败。检查文件是否完整、默认浏览器及端口 47665，关闭其他运行中心后重试。";}
            }finally{if(!win.IsDisposed)start.Enabled=true;}
        };
        win.Show(this);
    }
}