# TodoApp セットアップスクリプト
# todoapp2フォルダ内で実行: powershell -ExecutionPolicy Bypass -File setup-todoapp.ps1

Set-Content -Path "tailwind.config.ts" -Encoding UTF8 -Value @'
import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/pages/**/*.{js,ts,jsx,tsx,mdx}","./src/components/**/*.{js,ts,jsx,tsx,mdx}","./src/app/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: { colors: { brand: { 50:"#f0fdf4",100:"#dcfce7",200:"#bbf7d0",300:"#86efac",400:"#4ade80",500:"#22c55e",600:"#16a34a",700:"#15803d",800:"#166534",900:"#14532d" } } } },
  plugins: [],
};
export default config;
'@

Set-Content -Path "src/app/globals.css" -Encoding UTF8 -Value @'
@tailwind base;
@tailwind components;
@tailwind utilities;
@layer base {
  * { box-sizing: border-box; }
  body { @apply text-gray-800; }
}
'@

Set-Content -Path "src/app/layout.tsx" -Encoding UTF8 -Value @'
import type { Metadata } from "next";
import { Noto_Sans_JP } from "next/font/google";
import "./globals.css";
const noto = Noto_Sans_JP({ subsets: ["latin"], weight: ["400","500","700"] });
export const metadata: Metadata = { title: "ToDoアプリ", description: "タスク管理アプリ" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (<html lang="ja"><body className={`${noto.className} antialiased bg-green-50 min-h-screen`}>{children}</body></html>);
}
'@

Set-Content -Path "src/app/page.tsx" -Encoding UTF8 -Value @'
import TodoApp from "./components/TodoApp";
export default function Home() { return <TodoApp />; }
'@

New-Item -ItemType Directory -Path "src/app/components" -Force | Out-Null

Set-Content -Path "src/app/components/TodoApp.tsx" -Encoding UTF8 -Value @'
"use client";
import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { format, isPast, isToday } from "date-fns";
import { ja } from "date-fns/locale";
import { Plus, Trash2, CheckCircle2, Circle, ChevronDown, ChevronUp, Filter, LayoutList, BarChart2 } from "lucide-react";

type Priority = "高" | "中" | "低";
type Category = "仕事" | "プライベート" | "その他";
interface Todo { id: string; text: string; completed: boolean; priority: Priority; category: Category; deadline: string; createdAt: string; }

const PRIORITIES: Priority[] = ["高","中","低"];
const CATEGORIES: Category[] = ["仕事","プライベート","その他"];
const P_COLOR: Record<Priority,string> = { 高:"bg-red-100 text-red-700 border-red-300", 中:"bg-amber-100 text-amber-700 border-amber-300", 低:"bg-green-100 text-green-700 border-green-300" };
const P_DOT: Record<Priority,string> = { 高:"bg-red-500", 中:"bg-amber-400", 低:"bg-green-500" };
const C_COLOR: Record<Category,string> = { 仕事:"bg-violet-100 text-violet-700", プライベート:"bg-sky-100 text-sky-700", その他:"bg-gray-100 text-gray-600" };
const PIE = ["#22c55e","#d1d5db"];
function uid() { return Math.random().toString(36).slice(2,10); }
function dl(s: string) {
  if (!s) return {label:"",color:""};
  const d = new Date(s);
  if (isToday(d)) return {label:"今日",color:"text-amber-600 font-semibold"};
  if (isPast(d)) return {label:"期限切れ",color:"text-red-600 font-semibold"};
  return {label:format(d,"M月d日(E)",{locale:ja}),color:"text-gray-500"};
}

export default function TodoApp() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [text, setText] = useState("");
  const [priority, setPriority] = useState<Priority>("中");
  const [category, setCategory] = useState<Category>("その他");
  const [deadline, setDeadline] = useState("");
  const [fp, setFp] = useState<Priority|"すべて">("すべて");
  const [fc, setFc] = useState<Category|"すべて">("すべて");
  const [showForm, setShowForm] = useState(false);
  const [tab, setTab] = useState<"list"|"chart">("list");

  useEffect(() => { const s = localStorage.getItem("todos"); if (s) setTodos(JSON.parse(s)); }, []);
  useEffect(() => { localStorage.setItem("todos", JSON.stringify(todos)); }, [todos]);

  const add = () => {
    if (!text.trim()) return;
    setTodos(p => [{id:uid(),text:text.trim(),completed:false,priority,category,deadline,createdAt:new Date().toISOString()},...p]);
    setText(""); setPriority("中"); setCategory("その他"); setDeadline(""); setShowForm(false);
  };
  const toggle = (id: string) => setTodos(p => p.map(t => t.id===id ? {...t,completed:!t.completed} : t));
  const del = (id: string) => setTodos(p => p.filter(t => t.id!==id));
  const filtered = useMemo(() => todos.filter(t => (fp==="すべて"||t.priority===fp)&&(fc==="すべて"||t.category===fc)), [todos,fp,fc]);
  const total = todos.length, done = todos.filter(t=>t.completed).length;
  const rate = total===0 ? 0 : Math.round(done/total*100);
  const pieData = [{name:"完了",value:done},{name:"未完了",value:total-done}];
  const catData = CATEGORIES.map(c=>({name:c,全体:todos.filter(t=>t.category===c).length,完了:todos.filter(t=>t.category===c&&t.completed).length}));

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50 p-4 md:p-8">
      <div className="max-w-2xl mx-auto space-y-5">
        <motion.div initial={{opacity:0,y:-20}} animate={{opacity:1,y:0}} className="text-center">
          <h1 className="text-3xl font-bold text-green-700">✅ ToDoリスト</h1>
          <p className="text-sm text-green-500 mt-1">タスクを整理して、毎日をスッキリ</p>
        </motion.div>

        <div className="bg-white rounded-2xl border border-green-100 shadow-sm p-4 flex items-center gap-4">
          <div className="flex-1">
            <p className="text-xs text-gray-400 mb-1">完了率</p>
            <div className="flex items-end gap-2">
              <span className="text-3xl font-bold text-green-600">{rate}%</span>
              <span className="text-sm text-gray-400 mb-1">{done}/{total}</span>
            </div>
            <div className="mt-2 h-2 bg-green-100 rounded-full overflow-hidden">
              <motion.div className="h-full bg-green-500 rounded-full" initial={{width:0}} animate={{width:`${rate}%`}} transition={{duration:0.6}} />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <button onClick={()=>setTab("list")} className={`p-2 rounded-xl ${tab==="list"?"bg-green-100 text-green-700":"text-gray-300"}`}><LayoutList size={18}/></button>
            <button onClick={()=>setTab("chart")} className={`p-2 rounded-xl ${tab==="chart"?"bg-green-100 text-green-700":"text-gray-300"}`}><BarChart2 size={18}/></button>
          </div>
        </div>

        <AnimatePresence>
          {tab==="chart" && (
            <motion.div key="chart" initial={{opacity:0,height:0}} animate={{opacity:1,height:"auto"}} exit={{opacity:0,height:0}} className="bg-white rounded-2xl border border-green-100 p-4 overflow-hidden">
              <div className="flex flex-col md:flex-row gap-4 items-center">
                <ResponsiveContainer width={180} height={180}>
                  <PieChart><Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={3} dataKey="value">
                    {pieData.map((_,i)=><Cell key={i} fill={PIE[i]}/>)}
                  </Pie><Tooltip/><Legend/></PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-3 w-full">
                  {catData.map(c=>(
                    <div key={c.name}>
                      <div className="flex justify-between text-xs text-gray-400 mb-1"><span>{c.name}</span><span>{c.完了}/{c.全体}</span></div>
                      <div className="h-2 bg-gray-100 rounded-full"><div className="h-full bg-green-400 rounded-full" style={{width:c.全体===0?"0%":`${c.完了/c.全体*100}%`}}/></div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button whileTap={{scale:0.97}} onClick={()=>setShowForm(!showForm)} className="w-full flex items-center justify-between bg-green-600 hover:bg-green-700 text-white rounded-2xl px-5 py-3.5 font-semibold shadow-md">
          <span className="flex items-center gap-2"><Plus size={20}/>新しいタスクを追加</span>
          {showForm?<ChevronUp size={18}/>:<ChevronDown size={18}/>}
        </motion.button>

        <AnimatePresence>
          {showForm && (
            <motion.div initial={{opacity:0,y:-10}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-10}} className="bg-white rounded-2xl border border-green-100 p-5 space-y-4">
              <div>
                <label className="text-xs font-semibold text-gray-400 block mb-1">タスク名</label>
                <input value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>e.key==="Enter"&&add()} placeholder="何をしますか？" autoFocus className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"/>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-400 block mb-1">優先度</label>
                  <div className="flex gap-1">
                    {PRIORITIES.map(p=><button key={p} onClick={()=>setPriority(p)} className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border ${priority===p?P_COLOR[p]:"border-gray-200 text-gray-400"}`}>{p}</button>)}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-400 block mb-1">カテゴリ</label>
                  <select value={category} onChange={e=>setCategory(e.target.value as Category)} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400 bg-white">
                    {CATEGORIES.map(c=><option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-400 block mb-1">締め切り日（任意）</label>
                <input type="date" value={deadline} onChange={e=>setDeadline(e.target.value)} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"/>
              </div>
              <button onClick={add} disabled={!text.trim()} className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-40 text-white rounded-xl py-2.5 text-sm font-semibold">タスクを追加する</button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="bg-white rounded-2xl border border-green-100 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-400 mb-2"><Filter size={13}/>フィルター</div>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {(["すべて",...PRIORITIES] as const).map(p=>(
              <button key={p} onClick={()=>setFp(p)} className={`px-3 py-1 rounded-full text-xs font-semibold border ${fp===p?(p==="すべて"?"bg-green-600 text-white border-green-600":P_COLOR[p as Priority]):"border-gray-200 text-gray-400"}`}>
                {p==="すべて"?"優先度：すべて":`優先度：${p}`}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(["すべて",...CATEGORIES] as const).map(c=>(
              <button key={c} onClick={()=>setFc(c)} className={`px-3 py-1 rounded-full text-xs font-semibold border ${fc===c?(c==="すべて"?"bg-green-600 text-white border-green-600":`${C_COLOR[c as Category]} border-transparent`):"border-gray-200 text-gray-400"}`}>
                {c==="すべて"?"カテゴリ：すべて":c}
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence>
          {tab==="list" && (
            <motion.div initial={{opacity:0}} animate={{opacity:1}} className="space-y-2.5">
              {filtered.length===0 && <div className="text-center text-gray-400 py-12"><p className="text-4xl mb-3">🌿</p><p className="text-sm">タスクがありません！</p></div>}
              <AnimatePresence>
                {filtered.map(todo=>{
                  const d = dl(todo.deadline);
                  return (
                    <motion.div key={todo.id} initial={{opacity:0,x:-20}} animate={{opacity:1,x:0}} exit={{opacity:0,x:20}} layout className={`bg-white rounded-2xl border shadow-sm p-4 flex items-start gap-3 group ${todo.completed?"border-green-100 opacity-70":"border-gray-100 hover:border-green-200"}`}>
                      <button onClick={()=>toggle(todo.id)} className="mt-0.5 flex-shrink-0">
                        <motion.div animate={todo.completed?{scale:[1,1.3,1]}:{}} transition={{duration:0.3}}>
                          {todo.completed?<CheckCircle2 size={22} className="text-green-500"/>:<Circle size={22} className="text-gray-300 group-hover:text-green-400"/>}
                        </motion.div>
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium ${todo.completed?"line-through text-gray-400":""}`}>{todo.text}</p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          <span className="flex items-center gap-1"><span className={`w-2 h-2 rounded-full ${P_DOT[todo.priority]}`}/><span className="text-xs text-gray-400">{todo.priority}優先</span></span>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${C_COLOR[todo.category]}`}>{todo.category}</span>
                          {d.label && <span className={`text-xs ${d.color}`}>📅 {d.label}</span>}
                        </div>
                      </div>
                      <button onClick={()=>del(todo.id)} className="text-gray-300 hover:text-red-400 opacity-0 group-hover:opacity-100 flex-shrink-0"><Trash2 size={16}/></button>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
        <p className="text-center text-xs text-gray-300 pb-4">Made with Next.js + Tailwind + Framer Motion</p>
      </div>
    </div>
  );
}
'@

Write-Host "✅ セットアップ完了！次を実行してください: npm run dev" -ForegroundColor Green