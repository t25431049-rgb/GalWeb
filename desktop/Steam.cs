// SPDX-License-Identifier: GPL-3.0-only
using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using System.Collections.Generic;
using System.Web.Script.Serialization;
using System.Threading.Tasks;
using Microsoft.Win32;

sealed partial class GalWeb {
    Form steamForm;
    object steamLink;
    static string LocalSteam(){
        try {
            var p=(Registry.GetValue(@"HKEY_CURRENT_USER\Software\Valve\Steam","SteamPath","") as string)??"";
            if(p.Length==0)p=(Registry.GetValue(@"HKEY_LOCAL_MACHINE\SOFTWARE\WOW6432Node\Valve\Steam","InstallPath","") as string)??"";
            return p.Replace('/','\\');
        }catch{return "";}
    }
    void Steam(){
        if(steamForm!=null&&!steamForm.IsDisposed){steamForm.Activate();return;}
        var win=steamForm=new Form{Name="steamForm",Text="GalWeb   /   Steam 本机库",BackColor=Paper,ForeColor=Ink,Icon=Icon,
            StartPosition=FormStartPosition.CenterParent,ClientSize=new Size(688,505),
            FormBorderStyle=FormBorderStyle.FixedDialog,MaximizeBox=false,MinimizeBox=false,AutoScaleMode=AutoScaleMode.None};
        Txt(win,"从 Steam 选择已安装的游戏",24,14,610,36,21,Ink,true);
        Txt(win,"输入 App ID 或粘贴商店页链接。只在本机查找，不访问链接或运行游戏程序。",24,53,646,26,14,Muted);
        Txt(win,"客户端目录",24,97,102,29,14,Ink,true);
        var loc=Place(win,new TextBox{Name="client",Text=LocalSteam(),Font=Face(15,false),MaxLength=215},139,98,410,31);
        Txt(win,"ID 或链接",24,145,106,29,14,Ink,true);
        var field=Place(win,new TextBox{Name="appid",Font=Face(15,false),MaxLength=512},139,146,410,30);
        var audit=Place(win,new CheckBox{Name="audit",Text="可选　与本机内容清单比较文件大小（仅读取文件元数据）",Font=Face(13,false)},24,185,635,28);
        Func<string,string,int,int,int,Color,Color,Button> button=(id,label,x,y,w,back,fg)=>{
            var b=Place(win,new Button{Name=id,Text=label,AccessibleName=label,FlatStyle=FlatStyle.Flat,Font=Face(14,true),
                BackColor=back,ForeColor=fg,Cursor=Cursors.Hand},x,y,w,37);
            b.FlatAppearance.BorderSize=0;return b;};
        var browse=button("chooseClient","浏览…",564,93,100,Blue,Ink);
        var find=button("lookup","查找安装",564,140,100,Teal,Color.White);
        var box=Box(win,24,223,640,198,Color.White);
        var title=Txt(box,"尚未选定游戏",16,10,606,32,17,Ink,true);title.Name="summarySteam";
        var path=Txt(box,"请选择含 steamapps 的 Steam 客户端目录。",16,47,606,33,14,Muted);path.Name="steamLocation";
        var detail=Txt(box,"",16,85,606,57,14,Ink);detail.Name="steamStatus";
        var boundary=Txt(box,"",16,144,606,42,13,Muted);
        var accept=button("useProject","使用此目录",493,444,171,Teal,Color.White);
        accept.Enabled=false;
        Txt(win,"按游戏和版本区分进度。需有权使用且入口受支持才能转换。",24,441,463,43,13,Muted);
        win.AcceptButton=find;
        string selected=null;object picked=null;
        EventHandler reset=(sender,args)=>{
            selected=null;accept.Enabled=false;title.Text="等待查找";path.Text=detail.Text=boundary.Text="";
        };
        loc.TextChanged+=reset;field.TextChanged+=reset;audit.CheckedChanged+=reset;
        browse.Click+=(s,e)=>{
            using(var dlg=new FolderBrowserDialog{Description="选择含 steamapps 的 Steam 客户端根目录",ShowNewFolderButton=false}){
                if(dlg.ShowDialog(win)==DialogResult.OK)loc.Text=dlg.SelectedPath;
            }
        };
        find.Click+=async(s,e)=>{
            reset(null,null);title.Text="正在核对所选安装…";
            audit.Enabled=browse.Enabled=loc.Enabled=field.Enabled=find.Enabled=false;
            try{
                var client=loc.Text.Trim().Trim('"');
                var query=new JavaScriptSerializer().Serialize(new {@base=client,app=field.Text.Trim(),audit=audit.Checked});
                var obj=await Task.Run(()=>Worker(query,"steam.mjs"));
                if(win.IsDisposed)return;
                if(!(bool)obj["ok"]){title.Text="未能定位";detail.Text=(string)obj["message"];return;}
                title.Text=obj["name"]+"   /   "+obj["app"]+"   ·   Build "+obj["build"];
                path.Text=(string)obj["root"];boundary.Text=(string)obj["note"];
                if(obj.ContainsKey("cache")){
                    var c=(Dictionary<string,object>)obj["cache"];
                    detail.Text="清单大小匹配 "+c["matchingSizes"]+" / "+c["entries"]+" 项    ·    目录中另有 "+c["unmatchedSizes"]+" 个大小未匹配的文件"+
                      "\r\n"+(Convert.ToInt32(c["missingSizes"])>0?"有清单项未匹配，请先在 Steam 核实安装。":"目录差异不会被删除或自动忽略。");
                    if(Convert.ToInt32(c["missingSizes"])>0)return;
                }else detail.Text="已定位游戏。未进行文件大小比较。";
                picked=new {@base=client,app=obj["app"],build=obj["build"]};
                selected=path.Text;accept.Enabled=true;
            }catch{if(!win.IsDisposed){title.Text="读取失败";detail.Text="请检查本机路径、组件和读取权限。";}}
            finally{if(!win.IsDisposed)audit.Enabled=browse.Enabled=loc.Enabled=field.Enabled=find.Enabled=true;}
        };
        accept.Click+=(s,e)=>{
            if(selected==null||busy)return;
            input.Text=selected;steamLink=picked;ResetState();input.SelectionStart=input.TextLength;input.ScrollToCaret();
            status.Text="已选择 Steam 安装";summary.Text=title.Text;notice.Text="只定位了安装。检查项目后才能转换，受保护的安装需要官方支持。";
            win.Close();
        };
        win.Show(this);
    }
}
