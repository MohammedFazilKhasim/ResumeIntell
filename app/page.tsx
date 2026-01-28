'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence, useScroll, useTransform, useMotionTemplate, useMotionValue } from 'framer-motion';
import { 
  ArrowRight, CheckCircle2, FileText, AlertTriangle, TrendingUp, Cpu, Copy, Check, FileUp, ChevronDown, Rocket, Sparkles
} from 'lucide-react';

// --- CUSTOM COMPONENTS ---

// 1. Spotlight Card Effect
function SpotlightCard({ children, className = "" }: { children: React.ReactNode, className?: string }) {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  function handleMouseMove({ currentTarget, clientX, clientY }: React.MouseEvent) {
    const { left, top } = currentTarget.getBoundingClientRect();
    mouseX.set(clientX - left);
    mouseY.set(clientY - top);
  }

  return (
    <div 
      className={`group relative border border-white/10 bg-white/5 overflow-hidden ${className}`}
      onMouseMove={handleMouseMove}
    >
      <motion.div
        className="pointer-events-none absolute -inset-px opacity-0 transition duration-300 group-hover:opacity-100"
        style={{
          background: useMotionTemplate`
            radial-gradient(
              650px circle at ${mouseX}px ${mouseY}px,
              rgba(255,255,255,0.1),
              transparent 80%
            )
          `,
        }}
      />
      <div className="relative h-full">{children}</div>
    </div>
  );
}

// 2. Custom Cursor
function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;

    const moveCursor = (e: MouseEvent) => {
      cursor.style.left = `${e.clientX}px`;
      cursor.style.top = `${e.clientY}px`;
    };

    const addHover = () => cursor.classList.add('hovered');
    const removeHover = () => cursor.classList.remove('hovered');

    window.addEventListener('mousemove', moveCursor);
    
    // Add hover effect to all clickable elements
    const clickables = document.querySelectorAll('button, a, input, textarea, .cursor-hover');
    clickables.forEach(el => {
      el.addEventListener('mouseenter', addHover);
      el.addEventListener('mouseleave', removeHover);
    });

    return () => {
      window.removeEventListener('mousemove', moveCursor);
      clickables.forEach(el => {
        el.removeEventListener('mouseenter', addHover);
        el.removeEventListener('mouseleave', removeHover);
      });
    };
  }, []);

  return <div ref={cursorRef} className="custom-cursor" />;
}

// --- MAIN PAGE ---
export default function Home() {
  // Inputs
  const [resumeText, setResumeText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  
  const [jdText, setJdText] = useState('');
  const [jdFile, setJdFile] = useState<File | null>(null);
  
  // App State
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  
  // Cover Letter
  const [clLoading, setClLoading] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [copied, setCopied] = useState(false);

  // Refs & Scroll
  const workspaceRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll();
  const heroOpacity = useTransform(scrollYProgress, [0, 0.2], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 0.2], [1, 0.9]);

  const scrollToWorkspace = () => {
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAnalyze = async () => {
    if ((!file && !resumeText) || (!jdText && !jdFile)) return;
    setLoading(true);
    
    const formData = new FormData();
    if (file) formData.append('file', file);
    if (resumeText) formData.append('resume_text', resumeText);
    
    if (jdText) formData.append('jd', jdText);
    if (jdFile) formData.append('jd_file', jdFile);

    try {
      const res = await fetch('/api/analyze', { method: 'POST', body: formData });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Analysis failed");
      }
      const data = await res.json();
      setResult(data);
    } catch (e: any) {
      alert("Error: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  const generateCoverLetter = async () => {
    if (!result) return;
    setClLoading(true);
    try {
      const res = await fetch('/api/cover-letter', { 
        method: 'POST', 
        body: JSON.stringify({ resumeText: result.extractedResume, jdText: result.extractedJD }) 
      });
      const data = await res.json();
      setCoverLetter(data.coverLetter);
    } catch (e) {
      alert("Could not generate letter.");
    } finally {
      setClLoading(false);
    }
  };

  const reset = () => {
    setResult(null);
    setCoverLetter('');
    setFile(null);
    setResumeText('');
    setJdFile(null);
    setJdText('');
  };

  return (
    <main className="relative min-h-screen font-sans text-white overflow-x-hidden selection:bg-indigo-500/30">
      <CustomCursor />
      <div className="noise-overlay" />
      
      {/* Background Ambience - Animated Blobs */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[800px] h-[800px] bg-indigo-900/20 rounded-full blur-[120px] animate-blob" />
        <div className="absolute top-[40%] right-[-10%] w-[600px] h-[600px] bg-purple-900/10 rounded-full blur-[120px] animate-blob" style={{ animationDelay: '2s' }} />
        <div className="absolute bottom-[-10%] left-[20%] w-[700px] h-[700px] bg-blue-900/10 rounded-full blur-[120px] animate-blob" style={{ animationDelay: '4s' }} />
      </div>

      {/* --- HERO SECTION --- */}
      <motion.section 
        style={{ opacity: heroOpacity, scale: heroScale }}
        className="relative h-screen flex flex-col items-center justify-center p-6 text-center z-10"
      >
        <motion.div 
          initial={{ opacity: 0, y: 50 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-5xl space-y-8"
        >
          {/* REMOVED: "System Online" Badge */}
          
          <h1 className="text-6xl md:text-8xl font-bold tracking-tighter leading-[1] cursor-hover">
            Resume <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-indigo-400 bg-[length:200%_auto] animate-shine">Intelligence</span>
          </h1>
          
          <p className="text-xl text-white/50 max-w-2xl mx-auto leading-relaxed">
            The advanced architecture for resume optimization.
          </p>
          
          <div className="flex flex-col md:flex-row items-center justify-center gap-4 pt-8">
            <button 
              onClick={scrollToWorkspace}
              className="cursor-hover group relative px-8 py-4 bg-white text-black rounded-full font-bold text-sm tracking-wide overflow-hidden hover:scale-105 transition-all duration-300 shadow-[0_0_40px_-10px_rgba(255,255,255,0.5)]"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-indigo-400 to-blue-400 opacity-0 group-hover:opacity-100 transition-opacity" />
              <span className="relative flex items-center gap-2">
                Launch Workspace <ArrowRight className="w-4 h-4" />
              </span>
            </button>
          </div>
        </motion.div>

        <motion.div 
          animate={{ y: [0, 10, 0] }} 
          transition={{ repeat: Infinity, duration: 2 }}
          className="absolute bottom-10 cursor-pointer text-white/30 hover:text-white transition-colors cursor-hover"
          onClick={scrollToWorkspace}
        >
          <ChevronDown className="w-8 h-8" />
        </motion.div>
      </motion.section>

      {/* --- WORKSPACE SECTION --- */}
      <section ref={workspaceRef} className="min-h-screen py-24 px-4 md:px-8 z-20 relative">
        <div className="max-w-7xl mx-auto space-y-12">
          
          {/* Header */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex items-center justify-between"
          >
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                <Cpu className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Analysis Console</h2>
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <p className="text-xs text-white/40 font-mono">AI ENGINES STANDBY</p>
                </div>
              </div>
            </div>
            {result && (
              <button onClick={reset} className="cursor-hover px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 text-xs font-medium transition-all">
                Reset Console
              </button>
            )}
          </motion.div>

          <AnimatePresence mode="wait">
            {!result ? (
              /* --- DUAL INPUT DASHBOARD --- */
              <motion.div 
                key="upload"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="grid grid-cols-1 md:grid-cols-2 gap-8"
              >
                {/* 1. JD BOX */}
                <SpotlightCard className="rounded-[32px] p-1">
                  <div className="bg-[#0A0A0C] h-full rounded-[28px] p-8 flex flex-col gap-6">
                    <div className="flex justify-between items-center h-10">
                      <div className="flex items-center gap-3">
                         <span className="flex items-center justify-center w-8 h-8 rounded-full bg-indigo-500/10 text-indigo-400 font-bold text-xs">01</span>
                         <label className="text-sm font-bold text-indigo-200 uppercase tracking-widest">Target Job</label>
                      </div>
                      <div className="relative overflow-hidden group">
                         <input type="file" onChange={(e) => {setJdFile(e.target.files?.[0] || null); setJdText('');}} className="absolute inset-0 opacity-0 cursor-pointer z-10 cursor-hover"/>
                         <button className="flex items-center gap-2 text-[10px] bg-white/5 hover:bg-white/10 px-4 py-2 rounded-full transition-colors border border-white/10 cursor-hover">
                           <FileUp className="w-3 h-3" />
                           {jdFile ? "Replace File" : "Import File"}
                         </button>
                      </div>
                    </div>

                    <div className={`
                        relative flex-grow rounded-2xl border transition-all duration-300 min-h-[320px]
                        ${jdFile ? 'border-indigo-500/30 bg-indigo-500/5' : 'border-white/5 bg-white/[0.02] hover:bg-white/[0.04]'}
                    `}>
                        {jdFile ? (
                           <div className="absolute inset-0 flex flex-col items-center justify-center text-indigo-300">
                             <FileText className="w-12 h-12 mb-4 opacity-50" />
                             <span className="font-medium text-lg">{jdFile.name}</span>
                             <span className="text-xs text-white/30 mt-2">Ready for analysis</span>
                             <button onClick={(e) => {e.preventDefault(); setJdFile(null);}} className="mt-6 text-xs text-white/50 hover:text-white transition-colors underline cursor-hover">Remove Attachment</button>
                           </div>
                        ) : (
                           <textarea 
                             value={jdText}
                             onChange={(e) => setJdText(e.target.value)}
                             placeholder="Paste Job Description here..."
                             className="w-full h-full bg-transparent p-6 text-sm text-white/80 placeholder-white/20 resize-none focus:outline-none cursor-hover"
                           />
                        )}
                    </div>
                  </div>
                </SpotlightCard>

                {/* 2. RESUME BOX (Mirroring JD Box) */}
                <SpotlightCard className="rounded-[32px] p-1">
                  <div className="bg-[#0A0A0C] h-full rounded-[28px] p-8 flex flex-col gap-6">
                    <div className="flex justify-between items-center h-10">
                      <div className="flex items-center gap-3">
                         <span className="flex items-center justify-center w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-400 font-bold text-xs">02</span>
                         <label className="text-sm font-bold text-emerald-200 uppercase tracking-widest">Your Resume</label>
                      </div>
                      <div className="relative overflow-hidden group">
                         <input type="file" onChange={(e) => {setFile(e.target.files?.[0] || null); setResumeText('');}} className="absolute inset-0 opacity-0 cursor-pointer z-10 cursor-hover"/>
                         <button className="flex items-center gap-2 text-[10px] bg-white/5 hover:bg-white/10 px-4 py-2 rounded-full transition-colors border border-white/10 cursor-hover">
                           <FileUp className="w-3 h-3" />
                           {file ? "Replace File" : "Import File"}
                         </button>
                      </div>
                    </div>

                    <div className={`
                        relative flex-grow rounded-2xl border transition-all duration-300 min-h-[320px]
                        ${file ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-white/5 bg-white/[0.02] hover:bg-white/[0.04]'}
                    `}>
                        {file ? (
                           <div className="absolute inset-0 flex flex-col items-center justify-center text-emerald-300">
                             <CheckCircle2 className="w-12 h-12 mb-4 opacity-50" />
                             <span className="font-medium text-lg">{file.name}</span>
                             <span className="text-xs text-white/30 mt-2">Ready for analysis</span>
                             <button onClick={(e) => {e.preventDefault(); setFile(null);}} className="mt-6 text-xs text-white/50 hover:text-white transition-colors underline cursor-hover">Remove Attachment</button>
                           </div>
                        ) : (
                           <textarea 
                             value={resumeText}
                             onChange={(e) => setResumeText(e.target.value)}
                             placeholder="Paste Resume text here..."
                             className="w-full h-full bg-transparent p-6 text-sm text-white/80 placeholder-white/20 resize-none focus:outline-none cursor-hover"
                           />
                        )}
                    </div>
                  </div>
                </SpotlightCard>

                {/* ANALYZE BUTTON - Full Width */}
                <div className="md:col-span-2 flex justify-center pt-4">
                    <button 
                      onClick={handleAnalyze}
                      disabled={loading || (!file && !resumeText) || (!jdText && !jdFile)}
                      className="cursor-hover group relative px-12 py-5 bg-white text-black rounded-2xl font-bold text-lg tracking-wide overflow-hidden hover:scale-[1.02] transition-all disabled:opacity-50 disabled:scale-100 disabled:cursor-not-allowed shadow-[0_0_50px_-15px_rgba(255,255,255,0.4)]"
                    >
                       <div className="absolute inset-0 bg-gradient-to-r from-indigo-300 via-white to-indigo-300 opacity-0 group-hover:opacity-50 transition-opacity duration-500" />
                       {loading ? (
                         <span className="flex items-center gap-3 relative z-10"><Sparkles className="w-5 h-5 animate-spin" /> Neural Scan Active...</span>
                       ) : (
                         <span className="flex items-center gap-3 relative z-10">Initiate Sequence <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" /></span>
                       )}
                    </button>
                </div>
              </motion.div>
            ) : (
              /* --- RESULTS GRID --- */
              <motion.div 
                key="results"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="space-y-8"
              >
                {/* 1. VERDICT ROW */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                  {/* Score */}
                  <SpotlightCard className="col-span-1 md:col-span-4 rounded-3xl p-8 flex flex-col items-center justify-center">
                    <div className="relative w-48 h-48">
                      <svg className="w-full h-full transform -rotate-90">
                        <circle cx="50%" cy="50%" r="80" stroke="currentColor" strokeWidth="10" className="text-white/5" fill="transparent" />
                        <motion.circle 
                           initial={{ pathLength: 0 }} animate={{ pathLength: parseInt(result["JD Match"]) / 100 }} transition={{ duration: 1.5, ease: "easeOut" }}
                           cx="50%" cy="50%" r="80" stroke="#6366f1" strokeWidth="10" fill="transparent" strokeLinecap="round" 
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-6xl font-bold tracking-tighter">{result["JD Match"]}</span>
                        <span className="text-xs uppercase tracking-widest text-indigo-300 mt-2">Match Rate</span>
                      </div>
                    </div>
                  </SpotlightCard>

                  {/* Summary */}
                  <SpotlightCard className="col-span-1 md:col-span-8 rounded-3xl p-8 flex flex-col justify-center">
                     <h3 className="text-sm font-bold text-indigo-400 uppercase tracking-widest mb-4">Recruiter Verdict</h3>
                     <p className="text-2xl leading-relaxed text-white font-light">"{result["Profile Summary"]}"</p>
                     
                     <div className="grid grid-cols-2 gap-4 mt-8">
                        <div className="p-4 bg-white/5 rounded-xl border border-white/5">
                           <div className="text-xs text-white/40 uppercase mb-1">Technical Depth</div>
                           <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                              <motion.div initial={{ width: 0 }} animate={{ width: result["TechnicalDepthScore"] }} transition={{ duration: 1 }} className="h-full bg-emerald-500" />
                           </div>
                           <div className="mt-2 text-right text-emerald-400 font-bold">{result["TechnicalDepthScore"] || "N/A"}</div>
                        </div>
                        <div className="p-4 bg-white/5 rounded-xl border border-white/5">
                           <div className="text-xs text-white/40 uppercase mb-1">Cultural Fit</div>
                           <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                              <motion.div initial={{ width: 0 }} animate={{ width: result["CulturalFitScore"] }} transition={{ duration: 1 }} className="h-full bg-purple-500" />
                           </div>
                           <div className="mt-2 text-right text-purple-400 font-bold">{result["CulturalFitScore"] || "N/A"}</div>
                        </div>
                     </div>
                  </SpotlightCard>
                </div>

                {/* 2. DETAILS ROW */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   {/* Missing Keywords */}
                   <SpotlightCard className="rounded-3xl p-8">
                      <div className="flex items-center gap-3 mb-6">
                         <AlertTriangle className="w-5 h-5 text-rose-400"/>
                         <h3 className="font-bold text-lg">Missing Keywords</h3>
                      </div>
                      <div className="flex flex-wrap gap-2">
                         {result["MissingKeywords"]?.map((kw: string, i: number) => (
                           <motion.span 
                             key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.05 }}
                             className="px-4 py-2 text-sm font-medium bg-rose-500/10 text-rose-200 border border-rose-500/20 rounded-lg cursor-hover hover:bg-rose-500/20 transition-colors"
                           >
                             {kw}
                           </motion.span>
                         ))}
                      </div>
                   </SpotlightCard>

                   {/* Improvements */}
                   <SpotlightCard className="rounded-3xl p-8">
                      <div className="flex items-center gap-3 mb-6">
                         <TrendingUp className="w-5 h-5 text-emerald-400"/>
                         <h3 className="font-bold text-lg">Recommended Actions</h3>
                      </div>
                      <ul className="space-y-4">
                        {result["ImprovementSuggestions"]?.map((s: string, i: number) => (
                           <motion.li 
                             key={i} initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: i * 0.1 }}
                             className="flex gap-4 text-sm text-white/80 leading-relaxed"
                           >
                              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0 shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
                              {s}
                           </motion.li>
                        ))}
                      </ul>
                   </SpotlightCard>
                </div>

                {/* 3. COVER LETTER (Full Width) */}
                <SpotlightCard className="rounded-3xl p-10 mt-8 bg-gradient-to-r from-indigo-900/20 to-purple-900/20">
                     <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
                        <div>
                           <div className="flex items-center gap-3 mb-2">
                              <Rocket className="w-6 h-6 text-indigo-400" />
                              <h3 className="text-2xl font-bold text-white">Cover Letter Studio</h3>
                           </div>
                           <p className="text-white/50">Auto-generate a tailored, persuasive letter based on this analysis.</p>
                        </div>
                        
                        {!coverLetter && (
                          <button 
                            onClick={generateCoverLetter}
                            disabled={clLoading}
                            className="cursor-hover px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm transition-all shadow-lg shadow-indigo-500/30 disabled:opacity-50"
                          >
                             {clLoading ? "Drafting..." : "Generate Letter"}
                          </button>
                        )}
                     </div>

                     <AnimatePresence>
                        {coverLetter && (
                           <motion.div 
                             initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                             className="relative"
                           >
                              <div className="absolute top-4 right-4 z-10">
                                 <button 
                                   onClick={() => {navigator.clipboard.writeText(coverLetter); setCopied(true); setTimeout(()=>setCopied(false),2000)}}
                                   className="cursor-hover flex items-center gap-2 px-3 py-1.5 bg-black/50 backdrop-blur-md border border-white/10 rounded-lg text-xs hover:bg-white/10 transition-colors"
                                 >
                                    {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                                    {copied ? "Copied" : "Copy"}
                                 </button>
                              </div>
                              <div className="bg-[#050505] rounded-xl border border-white/10 p-8 font-mono text-sm leading-7 text-indigo-100/90 shadow-inner">
                                 {coverLetter}
                              </div>
                           </motion.div>
                        )}
                     </AnimatePresence>
                </SpotlightCard>

              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>
    </main>
  );
}