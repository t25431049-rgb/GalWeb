// Copyright (C) 2026 GalWeb contributors
// SPDX-License-Identifier: GPL-3.0-only
using System;
using System.Drawing;
using System.IO;
using System.Text;
using System.Diagnostics;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using System.Reflection;

[assembly: AssemblyTitle("GalWeb")]
[assembly: AssemblyProduct("GalWeb Desktop Preview")]
[assembly: AssemblyVersion("0.3.4.0")]
[assembly: AssemblyCopyright("Copyright (C) 2026 GalWeb contributors")]

sealed partial class GalWeb : Form {
    const string Home="GalWeb   /   Desktop 0.3.4 Preview";
    readonly string app=AppDomain.CurrentDomain.BaseDirectory;
    static Color C(string hex){return ColorTranslator.FromHtml("#"+hex);}
    static readonly Color Ink=C("192B3E"),Muted=C("53647A"),Teal=C("006956"),Paper=C("EFF4F6"),Light=C("E3F4EF"),Blue=C("DEE9F0");
    TextBox input,output,pairing;
    ComboBox mode;
    Label fieldTitle;
    Button outPick;
    Process host;
    string room;
    bool Local {get{return mode!=null&&mode.SelectedIndex>0;}}
    bool Paired {get{return mode!=null&&mode.SelectedIndex==2;}}
    void Disconnect(){
        room=null;
        var p=host;host=null;
        if(p==null)return;
        try{p.StandardInput.Close();}catch{}
        try{if(!p.HasExited)p.Kill();}catch{}
        p.Dispose();
    }
    void SwitchMode(){
        Disconnect();ClearEvidence();
        output.Parent.Parent.Visible=!Local;
        outPick.Visible=!Local;
        pairing.Visible=Paired;
        guide.Visible=Local&&!Paired;
        fieldTitle.Text=Paired?"02   配对码":Local?"02   本机运行":"02   输出目录";
        make.Text=Paired?"验证并连接":Local?"启动本机服务":"生成网页";
        show.Text=Local?"断开服务":"打开目录";
        exported=null;
        if(stamp!=null){
            status.Text="检查通过";status.ForeColor=Teal;
            summary.Text=Paired?"仅粘贴你信任的本机运行器提供的 GW1 配对码。":"项目已检查。启动或生成前会重新核实内容。";
            notice.Text=Local?"仅在本机运行。断开前请先在网页导出进度。":"选择项目目录之外的输出文件夹。";
        }
        Enable();
    }
    Label guide;
    async void StartRoom(){
        if(busy||!Local||stamp==null)return;
        var json=new JavaScriptSerializer();
        var request=json.Serialize(new {root=input.Text.Trim().Trim('"'),stamp=stamp,steam=steamLink,code=Paired?pairing.Text.Trim():""});
        busy=true;Disconnect();ClearEvidence();Enable();
        status.Text="正在核对…";status.ForeColor=Teal;
        summary.Text="核对项目和运行器的状态、读档能力。";notice.Text="";
        try{
            var psi=Node("runner.mjs --desktop");
            host=Process.Start(psi);
            host.BeginErrorReadLine();
            var read=host.StandardOutput.ReadLineAsync();
            var buf=Encoding.UTF8.GetBytes(request+"\n");
            host.StandardInput.BaseStream.Write(buf,0,buf.Length);
            host.StandardInput.BaseStream.Flush();
            if(await Task.WhenAny(read,Task.Delay(20000))!=read)throw new TimeoutException();
            if(IsDisposed||host==null)return;
            var info=json.Deserialize<Dictionary<string,object>>(await read);
            if(!(bool)info["ok"]){
                status.Text="无法启动";status.ForeColor=C("AC3417");
                summary.Text=Convert.ToString(info["message"]);
                notice.Text=Paired?"请检查配对码和项目版本，或改用独立网页。":"请重新检查所选项目。";
                Disconnect();return;
            }
            var port=Convert.ToInt32(info["port"]);
            string key=(string)info["token"];
            if(port<1024||port>65535||!System.Text.RegularExpressions.Regex.IsMatch(key,@"\A[0-9a-f]{64}\z"))throw new InvalidDataException();
            room="http://127.0.0.1:"+port+"/#"+key;
            status.Text=Paired?"运行器已连接":"本机服务已启动";
            summary.Text="已验证初始状态。点击「在浏览器中打开」开始试玩。";
            notice.Text="本机逻辑 · 浏览器绘制 · JSON 进度。切换模式或关闭窗口前请先导出。";
        }catch(Exception ex){
            Disconnect();if(IsDisposed)return;
            status.Text="启动未完成";status.ForeColor=C("AC3417");
            summary.Text=ex is TimeoutException?"连接超时，服务已停止。":"无法运行本机组件。请完整解压便携包。";
            notice.Text="未启动项目目录内的程序。";
        }finally{busy=false;if(!IsDisposed)Enable();}
    }
    Label status,summary,notice,engine,metrics,details;
    CheckBox routes;
    ComboBox result;
    bool launchRequested;
    Button make,play,show,check;
    ProgressBar bar;
    string exported,stamp;
    bool busy;
    readonly List<Control> mutable=new List<Control>();
    static Font Face(float size,bool bold){return new Font("Microsoft YaHei UI",size,bold?FontStyle.Bold:FontStyle.Regular,GraphicsUnit.Pixel);}
    T Place<T>(Control parent,T c,int x,int y,int w,int h) where T:Control {
        c.SetBounds(x,y,w,h);
        parent.Controls.Add(c);
        return c;
    }
    Panel Box(Control owner,int x,int y,int w,int h,Color color){
        return Place(owner,new Panel{BackColor=color},x,y,w,h);
    }
    Label Txt(Control owner,string value,int x,int y,int w,int h,float size,Color color,bool bold=false){
        return Place(owner,new Label{Text=value,ForeColor=color,BackColor=Color.Transparent,
          Font=Face(size,bold),TextAlign=ContentAlignment.MiddleLeft,UseMnemonic=false,AutoEllipsis=true},x,y,w,h);
    }
    Button Btn(Control p,string id,string value,int x,int y,int w,int h,Color bg,Color fg,Action action){
        var b=Place(p,new Button{Name=id,Text=value,AccessibleName=value,Font=Face(14,true),
          FlatStyle=FlatStyle.Flat,BackColor=bg,ForeColor=fg,Cursor=Cursors.Hand,UseVisualStyleBackColor=false},x,y,w,h);
        b.FlatAppearance.BorderSize=0;
        b.Click+=(o,e)=>{if(!busy)action();};
        mutable.Add(b);return b;
    }
    TextBox PathField(Control owner,string id,string label,int top){
        var line=Box(owner,24,top,438,38,C("CDDADE"));
        var inner=Box(line,1,1,436,36,C("F9FBFC"));
        var field=Place(inner,new TextBox{Name=id,AccessibleName=label,BorderStyle=BorderStyle.None,Font=Face(14,false),
          ForeColor=Ink,BackColor=inner.BackColor,MaxLength=240},10,8,416,23);
        field.TextChanged+=(o,e)=>{
            if(field==input)steamLink=null;
            if(busy||status==null)return;
            if(field!=output||stamp==null){ResetState();return;}
            exported=null;ClearEvidence();
            status.Text="检查通过";summary.Text="已更新输出目录，生成时会再次核对项目内容。";notice.Text="已有网页将保留。";
            Enable();
        };
        mutable.Add(field);
        Btn(owner,id+"Pick","浏览…",470,top,86,38,Blue,Ink,()=>Pick(field,label));
        return field;
    }
    void Pick(TextBox field,string label){
        using(var picker=new FolderBrowserDialog{Description=label,ShowNewFolderButton=field==output,
            SelectedPath=Directory.Exists(field.Text)?field.Text:Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments)}){
            if(picker.ShowDialog(this)==DialogResult.OK){
                field.Text=picker.SelectedPath;
                if(field==input)Run(false);
            }
        }
    }
    void Demo(string engineName){input.Text=Path.Combine(app,"core","demo",engineName);input.SelectionStart=input.TextLength;input.ScrollToCaret();Run(false);}
    void ClearEvidence(){
        launchRequested=false;
        if(result!=null){result.SelectedIndex=0;result.Enabled=false;}
    }
    void Enable(){
        foreach(var c in mutable)if(c!=play&&c!=show&&c!=make&&c!=check)c.Enabled=!busy;
        check.Enabled=!busy&&input.Text.Trim().Length>0;
        make.Enabled=!busy&&stamp!=null&&(Local?room==null&&(!Paired||pairing.Text.Trim().Length>0):output.Text.Trim().Length>0);
        make.BackColor=make.Enabled?Teal:Blue;
        make.ForeColor=make.Enabled?Color.White:Muted;
        bool ready=Local?(room!=null && host!=null):!String.IsNullOrEmpty(exported);
        play.Enabled=!busy&&ready;
        show.Enabled=!busy&&ready;
        bar.Visible=busy;
        if(result!=null)result.Enabled=play.Enabled&&launchRequested;
    }
    void ResetState(){
        if(status==null)return;
        Disconnect();stamp=null;exported=null;ClearEvidence();
        status.Text="等待检查";status.ForeColor=Muted;
        summary.Text="选择项目或把文件夹拖入窗口。首次使用可以直接试用右侧示例。";
        notice.Text=Local?"检查通过后即可启动本机服务。":"检查通过后即可生成单文件 HTML。";
        engine.Text="—";metrics.Text="";details.Text="";
        Enable();
    }
    void Launch(bool dir){
        try{
            if(Local){
                if(dir||room==null||host==null||host.HasExited){
                    SwitchMode();status.Text="已断开";summary.Text="桌面端本次连接已结束。外部运行器由用户自行关闭。";
                    return;
                }
                Process.Start(new ProcessStartInfo{FileName=room,UseShellExecute=true,Verb="open"});
                launchRequested=true;Enable();notice.Text="已请求打开本机页面。请导出进度后再关闭窗口。";return;
            }
            if(!File.Exists(exported))throw new IOException();
            var target=dir?Path.GetDirectoryName(exported):exported;
            Process.Start(new ProcessStartInfo{FileName=target,UseShellExecute=true,Verb="open"});
            if(!dir){
                launchRequested=true;Enable();
                notice.Text="已请求默认浏览器打开。请试玩后在下方手动记录实际进度。";
            }
        }catch{notice.Text=Local?"请检查连接与系统默认浏览器，或断开后重新连接。":"请检查文件是否仍在输出目录，并设置默认浏览器。";}
    }
    GalWeb(){
        Text=Home;
        BackColor=Paper; ForeColor=Ink;
        Font=Face(14,false);AutoScaleMode=AutoScaleMode.None;
        StartPosition=FormStartPosition.CenterScreen; ClientSize=new Size(938,620);
        FormBorderStyle=FormBorderStyle.FixedSingle;MaximizeBox=false;
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        var head=Box(this,0,0,938,78,Ink);
        Txt(head,"GalWeb",23,9,164,57,30,Color.White,true);
        Txt(head,"本地转换与运行",193,18,222,42,18,C("D1E2EA"));
        Btn(head,"centerButton","浏览器运行中心",478,17,198,44,C("99E4CB"),Ink,Center);
        Btn(head,"steamButton","Steam 本机库",701,17,197,44,Light,Teal,Steam);
        var left=Box(this,22,98,580,474,Color.White);
        var right=Box(this,620,98,296,474,Color.White);
        Txt(left,"01   选择项目",24,14,300,34,19,Ink,true);
        input=PathField(left,"source","项目文件夹",56);
        routes=Place(left,new CheckBox{Name="routes",Text="额外检查分支路线（最多 256 条）",Checked=true,ForeColor=Muted,Font=Face(13,false)},24,100,310,34);
        routes.CheckedChanged+=(o,e)=>ResetState();mutable.Add(routes);
        check=Btn(left,"check","检查项目",422,102,134,34,Light,Teal,()=>Run(false));
        Box(left,24,151,532,1,Paper);
        fieldTitle=Txt(left,"02   输出目录",24,165,192,32,19,Ink,true);
        mode=Place(left,new ComboBox{Name="mode",AccessibleName="运行方式",DropDownStyle=ComboBoxStyle.DropDownList,Font=Face(14,false)},227,166,329,30);
        mode.Items.AddRange(new object[]{"独立网页  ·  导出 HTML","本机运行  ·  使用内置逻辑","自备运行器  ·  配对本机服务"});
        mode.SelectedIndex=0;mutable.Add(mode);
        output=PathField(left,"output","网页输出目录",205);
        output.Text=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments),"GalWeb");
        outPick=(Button)Controls.Find("outputPick",true)[0];
        guide=Txt(left,"由随包组件处理逻辑，浏览器显示。关闭本窗口即停止。",24,205,532,38,14,Muted);
        guide.Visible=false;
        pairing=Place(left,new TextBox{Name="pairing",AccessibleName="本机 GW1 配对码",UseSystemPasswordChar=true,MaxLength=96,Visible=false,Font=Face(16,false)},24,210,532,31);
        mutable.Add(pairing);
        pairing.TextChanged+=(o,e)=>{if(!busy&&Paired)SwitchMode();};
        mode.SelectedIndexChanged+=(o,e)=>SwitchMode();
        FormClosed+=(o,e)=>{CloseCenter();Disconnect();};
        var card=Box(left,24,261,532,134,C("F1F6F7"));
        status=Txt(card,"",14,7,198,28,16,Teal,true);status.Name="state";
        engine=Txt(card,"",217,7,302,28,15,Ink,true);
        engine.Name="family";engine.TextAlign=ContentAlignment.MiddleRight;
        summary=Txt(card,"",14,35,504,49,14,Ink);summary.Name="description";
        notice=Txt(card,"",14,84,504,39,13,Muted);
        notice.Name="tip";
        bar=Place(card,new ProgressBar{Style=ProgressBarStyle.Marquee,MarqueeAnimationSpeed=28},0,128,532,6);
        make=Btn(left,"build","生成网页",24,412,179,42,Teal,Color.White,()=>{if(Local)StartRoom();else Run(true);});
        show=Btn(left,"reveal","打开目录",215,412,140,42,Paper,Ink,()=>Launch(true));
        play=Btn(left,"play","在浏览器中打开  ↗",367,412,189,42,Light,Teal,()=>Launch(false));
        Txt(right,"试用原创示例",20,14,254,34,18,Ink,true);
        Btn(right,"renpy","纸船的回信   ·   Ren’Py",20,56,256,39,Light,Teal,()=>Demo("renpy"));
        Btn(right,"kag","山顶的两盏灯   ·   KAG",20,104,256,39,Blue,Ink,()=>Demo("kag"));
        Txt(right,"支持范围",20,159,220,28,16,Ink,true);
        Txt(right,"Ren’Py     script.rpy",20,195,254,22,14,Teal,true);
        Txt(right,"明文对白、条件、菜单与跳转",20,218,258,23,13,Muted);
        Txt(right,"KAG     first.ks 或标准 XP3",20,248,254,22,14,Teal,true);
        Txt(right,"明文标签、分支、调用与返回",20,271,258,23,13,Muted);
        Txt(right,"单包仅支持无保护、无补丁、带校验的 KAG 明文。无插件或影音。清单项目可引用静态 PNG。",20,301,256,66,13,Muted);
        Box(right,20,380,256,1,Paper);
        metrics=Txt(right,"",20,390,256,31,14,Ink,true);
        details=Txt(right,"",20,420,256,37,13,Muted);
        Txt(this,"本次试玩（手动记录）",24,577,166,37,14,Ink,true);
        result=Place(this,new ComboBox{Name="playback",AccessibleName="本次试玩（手动记录）",
            DropDownStyle=ComboBoxStyle.DropDownList,Font=Face(14,false)},196,584,216,32);
        result.Items.AddRange(new object[]{"未验证","仅打开原始标题","原入口已进入正文","辅助入口","启动失败"});
        result.SelectedIndex=0;
        Txt(this,"仅本次有效，不自动判定或上传。",425,577,350,37,13,Muted);
        Btn(this,"help","使用说明",792,578,124,34,Paper,Teal,()=>MessageBox.Show(
          "选择包含 script.rpy 或 first.ks 的项目目录。也支持 game/script.rpy、scenario/first.ks 和 data/scenario/first.ks。没有入口时请核对目录或试用内置示例。多个入口请改选目录或用 project.json 明确指定。也可选择仅含一个 data.xp3 或 scenario.xp3 的项目目录。\\n\\n选择示例会自动检查。手动粘贴路径后点击检查项目。路线检查超过上限时可以关闭额外检查，单独验证初始状态。\\n\\n选择运行方式。独立网页可直接导出 HTML。本机运行需保持桌面窗口打开。自备运行器需已启动并支持 GW1，仅接受你信任的配对码。详见 RUNNERS.md。请保留导出的 JSON 进度文件。\\n\\n检查项目可识别部分不支持的目录标记，不会执行其程序。请求打开网页后可手动记录试玩进度，重新检查或更换路径会清空。\\n\\n限有权使用的本地项目。请阅读随包 README.md 和 LICENSE。".Replace("\\n","\n"),"GalWeb  使用说明"));
        AllowDrop=true;
        DragEnter+=(o,e)=>{if(!busy&&e.Data.GetDataPresent(DataFormats.FileDrop))e.Effect=DragDropEffects.Copy;};
        DragDrop+=(o,e)=>{if(busy)return;var files=e.Data.GetData(DataFormats.FileDrop) as string[];
            if(files==null||files.Length!=1)return;
            input.Text=files[0];Run(false);};
        AcceptButton=check;
        ResetState();
    }

    ProcessStartInfo Node(string entry){
        var psi=new ProcessStartInfo{
            FileName=Path.Combine(app,"runtime","node.exe"),WorkingDirectory=app,
            Arguments="--no-addons --no-global-search-paths --max-old-space-size=384 "+entry,
            UseShellExecute=false,CreateNoWindow=true,RedirectStandardInput=true,RedirectStandardOutput=true,RedirectStandardError=true,
            StandardOutputEncoding=Encoding.UTF8,StandardErrorEncoding=Encoding.UTF8
        };
        psi.EnvironmentVariables.Clear();
        foreach(var key in new[]{"SystemRoot","WINDIR","TEMP","TMP","USERPROFILE","LOCALAPPDATA","APPDATA"})
            if(Environment.GetEnvironmentVariable(key)!=null)psi.EnvironmentVariables[key]=Environment.GetEnvironmentVariable(key);
        return psi;
    }
    Dictionary<string,object> Worker(string request,string script="worker.mjs"){
        using(var p=Process.Start(Node(script))){
            var stdout=p.StandardOutput.ReadToEndAsync();var stderr=p.StandardError.ReadToEndAsync();
            try{
                var b=Encoding.UTF8.GetBytes(request);
                p.StandardInput.BaseStream.Write(b,0,b.Length);
                p.StandardInput.Close();
                if(!p.WaitForExit(45000))throw new TimeoutException();
                if(!Task.WaitAll(new Task[]{stdout,stderr},3000))throw new TimeoutException();
                var obj=new JavaScriptSerializer().Deserialize<Dictionary<string,object>>(stdout.Result);
                if(obj==null||!obj.ContainsKey("ok")||((bool)obj["ok"]&&p.ExitCode!=0))throw new InvalidDataException();
                return obj;
            }finally{if(!p.HasExited)p.Kill();}
        }
    }
    async void Run(bool build){
        if(busy)return;
        var request=new JavaScriptSerializer().Serialize(new {op=build?"build":"check",root=input.Text.Trim().Trim('"'),steam=steamLink,@out=output.Text.Trim().Trim('"'),routes=routes.Checked,stamp=stamp});
        Disconnect();busy=true;ClearEvidence();exported=null;stamp=null;
        status.Text=build?"正在生成…":"正在检查…";status.ForeColor=Teal;
        summary.Text=build?"重新核对来源，生成独立 HTML。":"读取入口，检查语法和跳转目标。";
        metrics.Text=details.Text=notice.Text=engine.Text="";
        Enable();
        try{
            var info=await Task.Run(()=>Worker(request));
            if(!(bool)info["ok"]){
                status.Text="操作未完成";status.ForeColor=C("AC3417");
                summary.Text=Convert.ToString(info["message"]);
                var finding=info.ContainsKey("finding")?info["finding"] as Dictionary<string,object>:null;
                if(finding!=null){
                    status.Text=Convert.ToString(finding["state"]);
                    engine.Text=Convert.ToString(finding["engine"]);
                    notice.Text=Convert.ToString(finding["tip"]);
                    details.Text="未生成网页，未启动项目中的程序。";
                    return;
                }
                notice.Text="请核对入口文件、目录与语法。问题解决后可重新检查。";
                return;
            }
            stamp=(string)info["stamp"];
            engine.Text=info["engine"]+"   /   "+info["title"];
            metrics.Text=info["modules"]+" 份剧本   ·   "+info["lines"]+" 句   ·   "+info["choices"]+" 处选择";
            var counts=routes.Checked?(Dictionary<string,object>)info["check"]:null;
            details.Text=routes.Checked?counts["routes"]+" 条路线通过   ·   "+counts["terminalLocations"]+" 个停止位置":"仅完成基本检查，未遍历分支。";
            if(build){
                exported=(string)info["path"];
                status.Text="网页已生成";
                summary.Text=Path.GetFileName(exported);
                notice.Text="打开网页即可离线阅读。可将单个 HTML 移到其他文件夹。";
            }else{
                status.Text="检查通过";
                summary.Text=routes.Checked?"已核对入口和各选项路径。停止位置不一定是游戏结局。":"已核对入口与初始状态。部分路线仍可能遇到未支持的操作。";
                notice.Text=Paired?"确认运行器来源，粘贴配对码后点击「验证并连接」。":Local?"点击「启动本机服务」，再打开浏览器。":"确认输出目录后，点击「生成网页」。";
            }
        }catch(Exception err){
            status.Text="操作未完成";status.ForeColor=C("AC3417");
            summary.Text=err is TimeoutException?"处理时间超过 45 秒，已停止。":"转换组件无法运行。请完整解压便携包，并确认使用 64 位 Windows 10 或 11。";
            notice.Text="请检查 runtime 与 core 文件夹是否齐全。";
        }finally{busy=false;if(!IsDisposed)Enable();}
    }
    [STAThread]static void Main(){
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        var runtime=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"runtime","node.exe");
        try{
            using(var handle=File.Open(runtime,FileMode.Open,FileAccess.Read,FileShare.Read))
            using(var hasher=System.Security.Cryptography.SHA256.Create()){
                if(BitConverter.ToString(hasher.ComputeHash(handle)).Replace("-","")!="48D1892809AC34D21AED7B21B3FBF6D6A4273B34A6637215E02F2D8FCEFCB38E")throw new InvalidDataException();
                Application.Run(new GalWeb());
            }
        }catch(Exception){MessageBox.Show("桌面程序未能正常运行，请核对便携包完整性和 runtime 中的 Node.js 版本。","GalWeb");}
    }
}
