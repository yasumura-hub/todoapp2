"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { format, isPast, isToday } from "date-fns";
import { ja } from "date-fns/locale";
import {
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  ChevronDown,
  ChevronUp,
  Filter,
  LayoutList,
  BarChart2,
} from "lucide-react";

type Priority = "高" | "中" | "低";
type Category = "仕事" | "プライベート" | "その他";

interface Todo {
  id: string;
  text: string;
  completed: boolean;
  priority: Priority;
  category: Category;
  deadline: string;
  createdAt: string;
}

const PRIORITIES: Priority[] = ["高", "中", "低"];
const CATEGORIES: Category[] = ["仕事", "プライベート", "その他"];

const PRIORITY_COLORS: Record<Priority, string> = {
  高: "bg-red-100 text-red-700 border-red-300",
  中: "bg-amber-100 text-amber-700 border-amber-300",
  低: "bg-green-100 text-green-700 border-green-300",
};

const PRIORITY_DOT: Record<Priority, string> = {
  高: "bg-red-500",
  中: "bg-amber-400",
  低: "bg-green-500",
};

const CATEGORY_COLORS: Record<Category, string> = {
  仕事: "bg-violet-100 text-violet-700",
  プライベート: "bg-sky-100 text-sky-700",
  その他: "bg-gray-100 text-gray-600",
};

const PIE_COLORS = ["#22c55e", "#d1d5db"];

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function deadlineLabel(dateStr: string): { label: string; color: string } {
  if (!dateStr) return { label: "", color: "" };
  const d = new Date(dateStr);
  if (isToday(d)) return { label: "今日", color: "text-amber-600 font-semibold" };
  if (isPast(d)) return { label: "期限切れ", color: "text-red-600 font-semibold" };
  return { label: format(d, "M月d日(E)", { locale: ja }), color: "text-gray-500" };
}

export default function TodoApp() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [text, setText] = useState("");
  const [priority, setPriority] = useState<Priority>("中");
  const [category, setCategory] = useState<Category>("その他");
  const [deadline, setDeadline] = useState("");
  const [filterPriority, setFilterPriority] = useState<Priority | "すべて">("すべて");
  const [filterCategory, setFilterCategory] = useState<Category | "すべて">("すべて");
  const [showForm, setShowForm] = useState(false);
  const [activeTab, setActiveTab] = useState<"list" | "chart">("list");

  useEffect(() => {
    const saved = localStorage.getItem("todos-v2");
    if (saved) setTodos(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem("todos-v2", JSON.stringify(todos));
  }, [todos]);

  const addTodo = () => {
    if (!text.trim()) return;
    const todo: Todo = {
      id: uid(),
      text: text.trim(),
      completed: false,
      priority,
      category,
      deadline,
      createdAt: new Date().toISOString(),
    };
    setTodos((prev) => [todo, ...prev]);
    setText("");
    setPriority("中");
    setCategory("その他");
    setDeadline("");
    setShowForm(false);
  };

  const toggleTodo = (id: string) => {
    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  };

  const deleteTodo = (id: string) => {
    setTodos((prev) => prev.filter((t) => t.id !== id));
  };

  const filtered = useMemo(() => {
    return todos.filter((t) => {
      if (filterPriority !== "すべて" && t.priority !== filterPriority) return false;
      if (filterCategory !== "すべて" && t.category !== filterCategory) return false;
      return true;
    });
  }, [todos, filterPriority, filterCategory]);

  const total = todos.length;
  const done = todos.filter((t) => t.completed).length;
  const rate = total === 0 ? 0 : Math.round((done / total) * 100);
  const pieData = [
    { name: "完了", value: done },
    { name: "未完了", value: total - done },
  ];

  const categoryData = CATEGORIES.map((c) => ({
    name: c,
    全体: todos.filter((t) => t.category === c).length,
    完了: todos.filter((t) => t.category === c && t.completed).length,
  }));

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50 p-4 md:p-8">
      <div className="max-w-2xl mx-auto space-y-6">

        {/* ヘッダー */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <h1 className="text-3xl font-bold text-green-700">✅ ToDoリスト</h1>
          <p className="text-sm text-green-500 mt-1">タスクを整理して、毎日をスッキリ</p>
        </motion.div>

        {/* 進捗サマリー */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-2xl shadow-sm border border-green-100 p-4 flex items-center gap-4"
        >
          <div className="flex-1">
            <p className="text-xs text-gray-500 mb-1">完了率</p>
            <div className="flex items-end gap-2">
              <span className="text-3xl font-bold text-green-600">{rate}%</span>
              <span className="text-sm text-gray-400 mb-1">{done}/{total} タスク</span>
            </div>
            <div className="mt-2 h-2 bg-green-100 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-green-500 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${rate}%` }}
                transition={{ duration: 0.6, ease: "easeOut" }}
              />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <button
              onClick={() => setActiveTab("list")}
              className={`p-2 rounded-xl transition ${activeTab === "list" ? "bg-green-100 text-green-700" : "text-gray-400 hover:bg-gray-100"}`}
              title="リスト表示"
            >
              <LayoutList size={18} />
            </button>
            <button
              onClick={() => setActiveTab("chart")}
              className={`p-2 rounded-xl transition ${activeTab === "chart" ? "bg-green-100 text-green-700" : "text-gray-400 hover:bg-gray-100"}`}
              title="グラフ表示"
            >
              <BarChart2 size={18} />
            </button>
          </div>
        </motion.div>

        {/* グラフビュー */}
        <AnimatePresence mode="wait">
          {activeTab === "chart" && (
            <motion.div
              key="chart"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-white rounded-2xl shadow-sm border border-green-100 p-4 overflow-hidden"
            >
              <h2 className="text-sm font-semibold text-gray-600 mb-4">完了状況グラフ</h2>
              <div className="flex flex-col md:flex-row gap-6 items-center">
                <ResponsiveContainer width={200} height={200}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value">
                      {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-3 w-full">
                  {categoryData.map((c) => (
                    <div key={c.name}>
                      <div className="flex justify-between text-xs text-gray-500 mb-1">
                        <span>{c.name}</span>
                        <span>{c.完了}/{c.全体}</span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-400 rounded-full transition-all duration-500"
                          style={{ width: c.全体 === 0 ? "0%" : `${(c.完了 / c.全体) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* タスク追加ボタン */}
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => setShowForm(!showForm)}
          className="w-full flex items-center justify-between bg-green-600 hover:bg-green-700 text-white rounded-2xl px-5 py-3.5 shadow-md transition font-semibold"
        >
          <span className="flex items-center gap-2">
            <Plus size={20} />
            新しいタスクを追加
          </span>
          {showForm ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </motion.button>

        {/* 追加フォーム */}
        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="bg-white rounded-2xl shadow-sm border border-green-100 p-5 space-y-4"
            >
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">タスク名</label>
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addTodo()}
                  placeholder="何をしますか？"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400 transition"
                  autoFocus
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">優先度</label>
                  <div className="flex gap-1.5">
                    {PRIORITIES.map((p) => (
                      <button
                        key={p}
                        onClick={() => setPriority(p)}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition ${priority === p ? PRIORITY_COLORS[p] : "border-gray-200 text-gray-400 hover:border-gray-300"}`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">カテゴリ</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Category)}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400 transition bg-white"
                  >
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">締め切り日（任意）</label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400 transition"
                />
              </div>
              <button
                onClick={addTodo}
                disabled={!text.trim()}
                className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-40 text-white rounded-xl py-2.5 text-sm font-semibold transition"
              >
                タスクを追加する
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* フィルター */}
        <div className="bg-white rounded-2xl shadow-sm border border-green-100 p-3.5">
          <div className="flex items-center gap-2 mb-2.5 text-xs font-semibold text-gray-500">
            <Filter size={13} />
            フィルター
          </div>
          <div className="flex flex-wrap gap-2 mb-2">
            {(["すべて", ...PRIORITIES] as const).map((p) => (
              <button
                key={p}
                onClick={() => setFilterPriority(p)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${filterPriority === p ? (p === "すべて" ? "bg-green-600 text-white border-green-600" : PRIORITY_COLORS[p as Priority]) : "border-gray-200 text-gray-400 hover:border-gray-300"}`}
              >
                {p === "すべて" ? "優先度：すべて" : `優先度：${p}`}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {(["すべて", ...CATEGORIES] as const).map((c) => (
              <button
                key={c}
                onClick={() => setFilterCategory(c)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${filterCategory === c ? (c === "すべて" ? "bg-green-600 text-white border-green-600" : `${CATEGORY_COLORS[c as Category]} border-transparent`) : "border-gray-200 text-gray-400 hover:border-gray-300"}`}
              >
                {c === "すべて" ? "カテゴリ：すべて" : c}
              </button>
            ))}
          </div>
        </div>

        {/* タスクリスト */}
        <AnimatePresence mode="wait">
          {activeTab === "list" && (
            <motion.div
              key="list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-2.5"
            >
              {filtered.length === 0 && (
                <div className="text-center text-gray-400 py-12 text-sm">
                  <p className="text-4xl mb-3">🌿</p>
                  <p>タスクがありません。追加してみましょう！</p>
                </div>
              )}
              <AnimatePresence>
                {filtered.map((todo) => {
                  const dl = deadlineLabel(todo.deadline);
                  return (
                    <motion.div
                      key={todo.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      layout
                      className={`bg-white rounded-2xl border shadow-sm p-4 flex items-start gap-3 group transition ${todo.completed ? "border-green-100 opacity-70" : "border-gray-100 hover:border-green-200"}`}
                    >
                      <button onClick={() => toggleTodo(todo.id)} className="mt-0.5 flex-shrink-0">
                        <motion.div animate={todo.completed ? { scale: [1, 1.3, 1] } : {}} transition={{ duration: 0.3 }}>
                          {todo.completed
                            ? <CheckCircle2 size={22} className="text-green-500" />
                            : <Circle size={22} className="text-gray-300 group-hover:text-green-400" />
                          }
                        </motion.div>
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium leading-snug ${todo.completed ? "line-through text-gray-400" : ""}`}>
                          {todo.text}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          <span className="flex items-center gap-1">
                            <span className={`w-2 h-2 rounded-full ${PRIORITY_DOT[todo.priority]}`} />
                            <span className="text-xs text-gray-500">{todo.priority}優先</span>
                          </span>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${CATEGORY_COLORS[todo.category]}`}>
                            {todo.category}
                          </span>
                          {dl.label && (
                            <span className={`text-xs ${dl.color}`}>📅 {dl.label}</span>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => deleteTodo(todo.id)}
                        className="text-gray-300 hover:text-red-400 transition opacity-0 group-hover:opacity-100 flex-shrink-0"
                        title="削除"
                      >
                        <Trash2 size={16} />
                      </button>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

        <p className="text-center text-xs text-gray-300 pb-4">
          Made with Next.js + Tailwind CSS + Framer Motion
        </p>
      </div>
    </div>
  );
}
