"use client";

import { useMemo, useState } from "react";
import { zipSync, strToU8 } from "fflate";
import {
  ArrowLeft, ArrowRight, Check, ChevronDown, Code2, Download, Eye,
  FileCode2, Folder, Globe2, Laptop, LoaderCircle, Monitor, Plus,
  Rocket, Send, Smartphone, Sparkles, WandSparkles, X
} from "lucide-react";

type ProjectFile = { path: string; content: string };
type Project = { projectName: string; summary: string; files: ProjectFile[] };

const starterIdeas = [
  { title: "Online store", desc: "Products, cart and checkout", icon: "bag", prompt: "Create a premium ecommerce storefront for a modern lifestyle brand with product cards, category filters, a working cart drawer, pricing and a polished checkout demo." },
  { title: "Business website", desc: "A polished company presence", icon: "briefcase", prompt: "Create a premium website for a creative digital agency with an impressive hero, services, case studies, testimonials, pricing and contact form." },
  { title: "SaaS dashboard", desc: "Analytics and app interfaces", icon: "chart", prompt: "Create a beautiful SaaS analytics dashboard with sidebar navigation, KPI cards, interactive charts, recent activity, filters and settings." },
  { title: "Personal portfolio", desc: "Showcase work and skills", icon: "user", prompt: "Create a stylish personal portfolio with a distinctive hero, selected projects, about section, skills, testimonials and contact details." }
];

function makePreview(files: ProjectFile[]) {
  const html = files.find(f => f.path === "index.html")?.content || "<h1>Missing index.html</h1>";
  const css = files.filter(f => f.path.endsWith(".css")).map(f => f.content).join("\n");
  const js = files.filter(f => f.path.endsWith(".js")).map(f => f.content).join("\n");
  let output = html;
  if (css) {
    const style = `<style>${css.replace(/<\/style/gi, "<\\/style")}</style>`;
    output = output.includes("</head>") ? output.replace("</head>", `${style}</head>`) : `${style}${output}`;
  }
  if (js) {
    const script = `<script>${js.replace(/<\/script/gi, "<\\/script")}</script>`;
    output = output.includes("</body>") ? output.replace("</body>", `${script}</body>`) : `${output}${script}`;
  }
  return output;
}

function downloadProject(files: ProjectFile[], projectName: string) {
  const entries: Record<string, Uint8Array> = {};
  for (const file of files) entries[file.path] = strToU8(file.content);
  const archive = zipSync(entries, { level: 6 });
  const blob = new Blob([archive as BlobPart], { type: "application/zip" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${projectName.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "webforge-project"}.zip`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [project, setProject] = useState<Project | null>(null);
  const [selectedPath, setSelectedPath] = useState("index.html");
  const [editPrompt, setEditPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [tab, setTab] = useState<"preview" | "code">("preview");
  const [dirty, setDirty] = useState(false);

  const selectedFile = project?.files.find(f => f.path === selectedPath);
  const preview = useMemo(() => project ? makePreview(project.files) : "", [project]);

  async function generate(instruction: string, editing = false) {
    if (!instruction.trim()) return;
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: instruction, files: editing ? project?.files : undefined })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Website generation failed.");
      const nextProject = data as Project;
      setProject(nextProject);
      setSelectedPath(nextProject.files.some(f => f.path === selectedPath) ? selectedPath : "index.html");
      setPrompt("");
      setEditPrompt("");
      setDirty(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally { setLoading(false); }
  }

  function updateFile(content: string) {
    if (!project) return;
    setProject({ ...project, files: project.files.map(f => f.path === selectedPath ? { ...f, content } : f) });
    setDirty(true);
  }

  const startNew = () => {
    setProject(null); setPrompt(""); setEditPrompt(""); setError(""); setDirty(false);
  };

  if (!project) return <div className="shell">
    <header className="topbar">
      <div className="brand"><div className="brandmark">W</div>WebForge <span className="brand-ai">AI</span></div>
      <div className="top-actions"><span className="pill"><Sparkles size={12}/> Powered by Gemini</span><span className="avatar">W</span></div>
    </header>
    <main className="main">
      <section className="hero">
        <div className="eyebrow"><span className="eyebrow-dot"/> THE AI WEBSITE STUDIO</div>
        <h1>From idea to website.<br/><span className="gradient">Without the busywork.</span></h1>
        <p className="sub">Describe what you imagine. WebForge creates a complete multi-file website you can preview, edit and export.</p>
      </section>
      <section className="promptbox">
        <div className="prompt-label"><Sparkles size={15}/> YOUR NEXT BIG IDEA</div>
        <textarea value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Describe the website you want to build...&#10;&#10;Example: A premium perfume store with an editorial layout, product gallery, shopping cart and elegant mobile design."/>
        <div className="promptfoot"><span className="muted">Be specific. The more detail, the better the result.</span><button className="primary" disabled={loading || !prompt.trim()} onClick={()=>generate(prompt)}>{loading?<><LoaderCircle className="spin" size={16}/> Building...</>:<>Build my website <ArrowRight size={16}/></>}</button></div>
        {error && <div className="error">{error}</div>}
      </section>
      <div className="section-heading"><span>GET STARTED QUICKLY</span><span className="muted">Choose a starting point</span></div>
      <div className="templates">{starterIdeas.map((item,i)=><button className="template" key={item.title} onClick={()=>setPrompt(item.prompt)}><div className="template-top"><span className="template-icon">{["▧","◈","▦","◉"][i]}</span><ArrowRight size={15}/></div><strong>{item.title}</strong><span>{item.desc}</span></button>)}</div>
      <div className="trust-row"><span><Code2 size={14}/> Multi-file source code</span><span><Eye size={14}/> Instant live preview</span><span><Download size={14}/> Export your project</span></div>
    </main>
    <footer className="footer">WEBFORGE AI <span>·</span> MADE FOR BUILDERS</footer>
  </div>;

  return <div className="studio">
    <header className="studio-topbar">
      <div className="brand"><button className="icon-btn" onClick={startNew} title="Back to home"><ArrowLeft size={17}/></button><div className="brandmark">W</div>WebForge <span className="brand-ai">AI</span><span className="crumb">/ {project.projectName}</span></div>
      <div className="studio-actions"><span className="save-state">{dirty?"● Unsaved changes":"✓ Changes in this session"}</span><button className="secondary-btn" onClick={()=>downloadProject(project.files,project.projectName)}><Download size={15}/> Export ZIP</button><button className="primary small" onClick={()=>downloadProject(project.files,project.projectName)}><Rocket size={14}/> Export project</button></div>
    </header>
    <div className="studio-grid">
      <aside className="left-panel">
        <div className="panel-title"><span><Sparkles size={15}/> AI ASSISTANT</span><span className="online-dot">● READY</span></div>
        <div className="assistant-content">
          <div className="assistant-bubble"><div className="bot-avatar"><WandSparkles size={15}/></div><div><strong>Your website is ready.</strong><p>{project.summary}</p></div></div>
          <div className="edit-hint">WHAT SHOULD WE CHANGE?</div>
          <textarea className="edit-input" value={editPrompt} onChange={e=>setEditPrompt(e.target.value)} placeholder="Make the hero more bold, add a pricing section, change the colors..."/>
          <button className="primary edit-submit" disabled={loading || !editPrompt.trim()} onClick={()=>generate(editPrompt,true)}>{loading?<LoaderCircle className="spin" size={15}/>:<Send size={15}/>} Apply changes</button>
          {error && <div className="error">{error}</div>}
          <div className="suggestions"><span>TRY ASKING</span>{["Make it mobile-first","Use a warmer color palette","Add subtle animations"].map(s=><button key={s} onClick={()=>setEditPrompt(s)}>{s} <ArrowRight size={12}/></button>)}</div>
        </div>
        <div className="panel-foot"><span className="gemini-mark">✦</span> AI powered by Gemini</div>
      </aside>
      <section className="work-area">
        <div className="work-toolbar">
          <div className="view-tabs"><button className={tab==="preview"?"active":""} onClick={()=>setTab("preview")}><Eye size={14}/> Preview</button><button className={tab==="code"?"active":""} onClick={()=>setTab("code")}><Code2 size={14}/> Code</button></div>
          <div className="viewport-switch"><button className={viewport==="desktop"?"selected":""} onClick={()=>setViewport("desktop")} title="Desktop"><Monitor size={15}/></button><button className={viewport==="mobile"?"selected":""} onClick={()=>setViewport("mobile")} title="Mobile"><Smartphone size={15}/></button></div>
        </div>
        {tab==="preview" ? <div className="preview-stage"><div className="browser-frame"><div className="browser-bar"><div className="traffic"><i/><i/><i/></div><div className="address"><Globe2 size={11}/> preview.webforge.local</div><span className="preview-status"><span/> LIVE</span></div><div className="iframe-wrap"><iframe title="Website live preview" className={`previewframe ${viewport}`} sandbox="allow-scripts allow-forms allow-popups" srcDoc={preview}/></div></div></div> :
        <div className="code-workspace"><div className="file-sidebar"><div className="file-heading"><Folder size={13}/> PROJECT FILES <span>{project.files.length}</span></div>{project.files.map(file=><button key={file.path} className={`file-item ${selectedPath===file.path?"chosen":""}`} onClick={()=>setSelectedPath(file.path)}><FileCode2 size={14}/>{file.path}</button>)}</div><div className="editor"><div className="editor-header"><span><Code2 size={13}/>{selectedPath}</span><span className="muted">{selectedFile?.content.length.toLocaleString() || 0} chars</span></div><textarea spellCheck={false} className="code-editor" value={selectedFile?.content || ""} onChange={e=>updateFile(e.target.value)} /></div></div>}
      </section>
    </div>
  </div>;
}