// SPDX-License-Identifier: GPL-3.0-only
using System.Runtime.InteropServices.JavaScript;
using System.Text;
using System.Text.Json;
using Ome.Engine.Hosting;
using Ome.Engine.Model;
using Ome.Engine.Natives;
using Ome.Engine.Persistence;
using Ome.Engine.Sys4;
using Ome.Engine.Vm;

namespace GalWeb.Age;
public static partial class Program {
    private static readonly OpcodeTable Table=new(new Dictionary<int,(string,int)>{
        [0x05]=("ret",0),[0x55]=("mov",2),[0x6e]=("show-text",2),
        [0xa0]=("jcc",3),[0x1a2]=("store-shared-profile-int",1),[0x1a3]=("load-shared-profile-int",1)
    },"SYS4443");
    const string Folder="/profile";
    static Script? story;
    static int[] entry=[], inputs=[], counts=[];
    static int at;
    static string identity="";
    static Operand V(int v)=>new(0,v);
    static Operand G(int v)=>new(3,v);
    static Operand S(int v)=>new(2,v);
    public static void Main()=>Encoding.RegisterProvider(CodePagesEncodingProvider.Instance);
    static DirectoryNativeDatStore Store(){
        Directory.CreateDirectory(Folder);
        foreach(var f in Directory.GetFiles(Folder))File.Delete(f);
        return new DirectoryNativeDatStore(Folder,new NativeSaveIdentity(NativeSaveMagic.S4SD,0x33343434,identity,1,1));
    }
    static VirtualMachine Run(Script sc,int pc,int input=0,SavesAndSettings? store=null){
        var vm=new VirtualMachine(sc,Table,new HeadlessWaits(),saves:store);
        vm.SeedGlobal(0,input);
        vm.Run(pc);
        if(vm.CompatibilityFailure!=null || vm.ScriptError!=null || vm.Steps>24 || vm.Steps==0)
            throw new InvalidOperationException("VM refused instruction");
        return vm;
    }
    // The host supplies data only. No opcode, expression, asset path or address comes from a project.
    [JSExport]
    public static string Open(string json,string key){
        story=null;
        Encoding.RegisterProvider(CodePagesEncodingProvider.Instance);
        if(!OperatingSystem.IsBrowser()||json.Length>65536||key.Length!=64||!key.All(char.IsAsciiHexDigit))throw new FormatException();
        using var doc=JsonDocument.Parse(json);
        var nodes=doc.RootElement.GetProperty("nodes");
        int n=nodes.GetArrayLength();
        if(n<2||n>128)throw new FormatException();
        entry=new int[n];inputs=new int[n];counts=new int[n];
        var code=new List<(int,Operand[])>();
        var strings=new List<string>();
        int pc=0;
        void Op(int op,params Operand[] args){code.Add((op,args));pc+=1+args.Length*2;}
        void Say(string? line){
            if(string.IsNullOrWhiteSpace(line)||line.Length>300)throw new FormatException();
            strings.Add(line);Op(0x6e,V(0),S(strings.Count-1));
        }
        for(int i=0;i<n;i++){
            var node=nodes[i];
            entry[i]=pc;
            Say(node.GetProperty("text").GetString());
            var choices=node.GetProperty("choices");
            int count=counts[i]=choices.GetArrayLength();
            if(count>2)throw new FormatException();
            foreach(var x in choices.EnumerateArray())Say(x[0].GetString());
            Op(5);
            inputs[i]=pc;
            if(count==2)Op(0xa0,G(0),V(pc+7),V(pc+13));
            foreach(var x in choices.EnumerateArray()){
                var target=x[1].GetInt32();
                if(target<=i||target>=n)throw new FormatException();
                Op(0x55,G(1),V(target+1));Op(5);
            }
        }
        var loaded=ScriptAssembler.Assemble(Table,"STORY.BIN",code,strings);
        if(loaded.Instructions.Count()!=code.Count||strings.Any(t=>!loaded.Strings.Values.Contains(t)))
            throw new FormatException("SYS4443 text is not lossless");
        story=loaded;at=0;identity="GW"+key[..16];
        return View(0);
    }
    static string View(long inputSteps){
        var vm=Run(story!,entry[at]);
        if(vm.Emitted.Count!=counts[at]+1)throw new InvalidOperationException("unexpected text count "+vm.Emitted.Count+" "+vm.HaltReason);
        return JsonSerializer.Serialize(new object[]{at,vm.Steps,inputSteps,vm.Emitted.Select(x=>x.Text).ToArray()});
    }
    [JSExport]
    public static string Choose(int index){
        if(index<0||index>=counts[at])throw new ArgumentOutOfRangeException();
        var vm=Run(story!,inputs[at],index==0?1:0);
        var next=checked((int)vm.Globals[1]-1);
        if(next<=at||next>=entry.Length)throw new FormatException();
        at=next;
        return View(vm.Steps);
    }
    static Script Profile(int op)=>ScriptAssembler.Assemble(Table,"PROFILE.BIN",[(op,[G(1)]),(5,[])],[]);
    [JSExport]
    public static string Save(){
        var saves=new SavesAndSettings(store:Store());
        var vm=new VirtualMachine(Profile(0x1a2),Table,new HeadlessWaits(),saves:saves);
        vm.SeedGlobal(1,at+1);vm.Run();
        if(saves.Profile.LoadInteger(1)!=at+1||saves.FlushSharedProfileOnShutdown().Outcome!=SharedProfileShutdownFlushOutcome.Saved)
            throw new InvalidOperationException("SAVE.DAT");
        return Convert.ToBase64String(File.ReadAllBytes(Folder+"/SAVE.DAT"));
    }
    [JSExport]
    public static string Restore(string data){
        if(data.Length>65536)throw new FormatException();
        var store=Store();File.WriteAllBytes(Folder+"/SAVE.DAT",Convert.FromBase64String(data));
        var profile=new SharedProfile();
        if(!profile.Load(store))throw new FormatException();
        var vm=Run(Profile(0x1a3),0,0,new SavesAndSettings(profile,store));
        int position=checked((int)vm.Globals[1]-1);
        if(position<0||position>=entry.Length)throw new FormatException();
        at=position;return View(vm.Steps);
    }
}