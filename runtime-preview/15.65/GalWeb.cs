// SPDX-License-Identifier: GPL-3.0-only
using System;
using System.IO;
using System.Diagnostics;
using System.Security.Cryptography;
using System.Windows.Forms;
using System.Text;
using System.Text.RegularExpressions;
using System.Runtime.InteropServices;
using System.Threading;
class GalWeb {
 const string NodeSHA="48D1892809AC34D21AED7B21B3FBF6D6A4273B34A6637215E02F2D8FCEFCB38E";
 [DllImport("kernel32.dll")]static extern uint GetConsoleProcessList(uint[] ids,uint count);
 [STAThread]static int Main(string[] args) {
 bool test=args.Length==1&&args[0]=="--manual";
 try{
 var dir=AppDomain.CurrentDomain.BaseDirectory;
 var conf=Path.Combine(dir,"node.local");
 var node=File.Exists(conf)?File.ReadAllText(conf).Trim():Path.Combine(dir,"components","runtime","node.exe");
 if(!File.Exists(node)&&!test){
 using(var picker=new OpenFileDialog{Title="Select official Node.js v24.24.0 x64",Filter="Node.js|node.exe"}){if(picker.ShowDialog()!=DialogResult.OK)return 0;node=picker.FileName;}
 }
 if(!Regex.IsMatch(node,@"^[a-zA-Z]:[\\/][^:*?""<>|]+$")||new DriveInfo(Path.GetPathRoot(node)).DriveType!=DriveType.Fixed)throw new Exception("Select a local fixed drive.");
 node=Path.GetFullPath(node);
 for(string p=node;p!=null;p=Path.GetDirectoryName(p))if((File.GetAttributes(p)&FileAttributes.ReparsePoint)!=0)throw new Exception("Reparse point refused.");
 using(var f=File.Open(node,FileMode.Open,FileAccess.Read,FileShare.Read))
 using(var hasher=SHA256.Create()){
 if(BitConverter.ToString(hasher.ComputeHash(f)).Replace("-","")!=NodeSHA)throw new Exception("Node.js 24.24.0 x64 SHA-256 mismatch.");
 var settings=new ProcessStartInfo(node,"control.mjs"){WorkingDirectory=dir,CreateNoWindow=true,UseShellExecute=false,RedirectStandardInput=true,RedirectStandardOutput=true,StandardOutputEncoding=Encoding.UTF8};
 settings.EnvironmentVariables.Remove("NODE_OPTIONS");settings.EnvironmentVariables.Remove("NODE_PATH");
 using(var child=Process.Start(settings)){
 try{
 string url=child.StandardOutput.ReadLine();
 if(url==null||!Regex.IsMatch(url,@"^http://127\.0\.0\.1:47565/[0-9a-f]{40}/panel$"))throw new Exception("Panel unavailable. Close a previous GalWeb panel or check local files.");
 Console.WriteLine(url);Console.Out.Flush();
 if(!test)Process.Start(new ProcessStartInfo(url){UseShellExecute=true});
 Console.WriteLine("GalWeb 15.65 | Press Enter to stop all local services.");
 Console.ReadLine();
 }finally{child.StandardInput.Close();if(!child.WaitForExit(4000))child.Kill();}
 }
 }
 return 0;
 }catch(Exception e){if(test)Console.Error.WriteLine(e.Message);else MessageBox.Show(e.Message,"GalWeb 15.65");return 1;}
 }
}