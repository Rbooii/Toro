"use client";

import { useState, useRef, FormEvent, ChangeEvent, useEffect } from "react";
import { format } from "date-fns";
import { Camera, Settings, X, Loader2, Sparkles, Trash2, Flame, FlameKindling, Activity, Droplets, Target, User, Send, Edit3, MoreHorizontal } from "lucide-react";
import { useDailyLog, LogEntry } from "@/lib/storage";

type PendingTask = {
  id: string;
  inputText: string;
  status: 'loading' | 'calculated';
  result?: Omit<LogEntry, "id" | "timestamp">;
};

function PendingListItem({ task, onConfirm, onRemove }: { task: PendingTask, onConfirm: (t: PendingTask) => void, onRemove: (id: string) => void }) {
  const [loadingText, setLoadingText] = useState("Thinking");

  useEffect(() => {
    if (task.status === 'calculated') return;
    const texts = ["Thinking", "Researching", "Calculating"];
    let i = 0;
    const interval = setInterval(() => {
      i = (i + 1) % texts.length;
      setLoadingText(texts[i]);
    }, 2000);
    return () => clearInterval(interval);
  }, [task.status]);

  return (
    <li className="group relative flex items-start justify-between">
      <div className="flex-1 pr-4">
        <p className="text-[17px] font-medium text-gray-900 leading-snug">{task.inputText}</p>
      </div>
      <div className="flex items-center gap-3 shrink-0 pt-0.5">
        {task.status === 'calculated' && task.result ? (
          <>
            <button 
               onClick={() => onConfirm(task)}
               className="text-[15px] font-semibold text-blue-500 hover:text-blue-600 transition-colors"
            >
              + {task.result.calories} cal
            </button>
            <button 
              onClick={() => onRemove(task.id)}
              className="text-gray-300 hover:text-red-500 transition-colors sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
              title="Remove entry"
            >
             <Trash2 className="w-[18px] h-[18px]" />
            </button>
          </>
        ) : (
          <p className="text-[15px] text-gray-400 animate-pulse">{loadingText}</p>
        )}
      </div>
    </li>
  );
}

export default function Home() {
  const { dailyLog, totals, addEntry, removeEntry, updateGoal, isLoaded } = useDailyLog();
  
  const [inputText, setInputText] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const [newGoal, setNewGoal] = useState("");
  
  const [pendingTasks, setPendingTasks] = useState<PendingTask[]>([]);
  const [taskToConfirm, setTaskToConfirm] = useState<PendingTask | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleTextSubmit = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim()) return;

    const currentText = inputText.trim();
    setInputText("");
    const taskId = Math.random().toString(36).substring(2, 9);
    
    setPendingTasks(prev => [...prev, { id: taskId, inputText: currentText, status: 'loading' }]);

    try {
      const res = await fetch("/api/gemini/calorie", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: currentText }),
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || "Failed to analyze");

      setPendingTasks(prev => prev.map(t => t.id === taskId ? {
        ...t,
        status: 'calculated',
        result: {
          foodName: data.foodName,
          calories: data.calories,
          macros: {
            proteinGrams: data.proteinGrams,
            carbsGrams: data.carbsGrams,
            fatGrams: data.fatGrams,
          },
          reasoning: data.reasoning,
        }
      } : t));
    } catch (err) {
      console.error(err);
      setPendingTasks(prev => prev.filter(t => t.id !== taskId));
      alert("Failed to analyze food. Please try again.");
    }
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const taskId = Math.random().toString(36).substring(2, 9);
    setPendingTasks(prev => [...prev, { id: taskId, inputText: "Image uploaded...", status: 'loading' }]);

    try {
      const mimeType = file.type;
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        reader.onload = () => {
          const result = reader.result as string;
          resolve(result.split(",")[1]);
        };
        reader.onerror = reject;
      });
      reader.readAsDataURL(file);
      const imageBase64 = await base64Promise;

      const res = await fetch("/api/gemini/calorie", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64, mimeType }),
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to analyze");

      setPendingTasks(prev => prev.map(t => t.id === taskId ? {
        ...t,
        status: 'calculated',
        result: {
          foodName: data.foodName,
          calories: data.calories,
          macros: {
            proteinGrams: data.proteinGrams,
            carbsGrams: data.carbsGrams,
            fatGrams: data.fatGrams,
          },
          reasoning: data.reasoning,
        }
      } : t));
    } catch (err) {
      console.error(err);
      setPendingTasks(prev => prev.filter(t => t.id !== taskId));
      alert("Failed to analyze image. Please try again.");
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const saveGoal = () => {
    const parsed = parseInt(newGoal, 10);
    if (!isNaN(parsed) && parsed > 0) {
      updateGoal(parsed);
    }
    setShowSettings(false);
  };

  if (!isLoaded) return null;

  return (
    <main className="mx-auto max-w-md min-h-screen bg-[#FFFDF9] text-[#1D1D1D] flex flex-col relative font-sans sm:border-x sm:border-gray-100 sm:shadow-2xl sm:shadow-orange-900/5">
      {/* Header */}
      <header className="px-6 pt-12 pb-4 flex items-center justify-between z-10 w-full shrink-0">
        <div className="flex items-center gap-2 text-indigo-700 font-bold text-xl cursor-default tracking-tight">
          <Activity className="w-6 h-6 stroke-[3]" />
          <span>Toro</span>
        </div>
        
        <div className="bg-white px-5 py-2 rounded-full shadow-sm shadow-black/[0.03] border border-gray-100 text-sm font-semibold tracking-wide flex items-center">
          Today
        </div>

        <button 
          onClick={() => {
            setNewGoal(dailyLog.calorieGoal.toString());
            setShowSettings(true);
          }}
          className="bg-white px-3 py-2 rounded-full shadow-sm shadow-black/[0.03] border border-gray-100 flex items-center gap-2 hover:bg-gray-50 transition-colors"
        >
          <span className="flex items-center gap-1 text-sm font-bold"><FlameKindling className="w-4 h-4 text-orange-500 fill-orange-500" /> 2</span>
          <Settings className="w-4 h-4 text-gray-700" />
        </button>
      </header>

      {/* Main List */}
      <section className="flex-1 overflow-y-auto w-full px-6 pt-6 pb-32">
        {dailyLog.entries.length === 0 && pendingTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-gray-400 mt-20 opacity-60">
            <Edit3 className="w-8 h-8 mb-4 stroke-1" />
            <p className="text-lg tracking-tight font-medium">Nothing logged yet.</p>
          </div>
        ) : (
          <ul className="space-y-6">
            {dailyLog.entries.map((entry) => (
              <li key={entry.id} className="group relative flex items-start justify-between">
                <div className="flex-1 pr-4">
                  <p className="text-[17px] font-medium text-gray-900 leading-snug">{entry.foodName}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0 pt-0.5">
                  <p className="text-[15px] text-gray-400">{entry.calories} cal</p>
                  <button 
                    onClick={() => removeEntry(entry.id)}
                    className="text-gray-300 hover:text-red-500 transition-colors sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                    title="Remove entry"
                  >
                   <Trash2 className="w-[18px] h-[18px]" />
                  </button>
                </div>
              </li>
            ))}
            {pendingTasks.map((task) => (
              <PendingListItem 
                key={task.id} 
                task={task} 
                onConfirm={setTaskToConfirm} 
                onRemove={(id) => setPendingTasks(prev => prev.filter(t => t.id !== id))} 
              />
            ))}
          </ul>
        )}
      </section>

      {/* Input Area */}
      <div className="absolute bottom-0 left-0 right-0 p-4 shrink-0 bg-gradient-to-t from-[#FFFDF9] via-[#FFFDF9] to-transparent pt-12">
        <form 
          onSubmit={handleTextSubmit}
          className="flex items-center gap-2 bg-white border border-gray-200 rounded-full p-1.5 shadow-lg shadow-black/5 transition-all focus-within:border-gray-300 w-full"
        >
           <button 
              type="button" 
              onClick={() => fileInputRef.current?.click()}
              className="w-10 h-10 flex-shrink-0 flex items-center justify-center rounded-full bg-gray-50 hover:bg-gray-100 text-gray-700 transition-colors"
            >
              <Camera className="w-[18px] h-[18px]" />
            </button>
            <input type="file" ref={fileInputRef} accept="image/*" capture="environment" className="hidden" onChange={handleImageUpload} />
            
            <input 
              type="text" 
              placeholder="e.g. 1 apple and a coffee..."
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              className="flex-1 bg-transparent text-[16px] outline-none px-2 placeholder-gray-400 text-gray-900 min-w-0 font-medium"
            />
            
            <button 
              type="submit" 
              disabled={!inputText.trim()}
              className="w-10 h-10 flex-shrink-0 flex items-center justify-center rounded-full bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 transition-colors shadow-sm"
            >
               <Send className="w-[18px] h-[18px] ml-0.5" />
            </button>
        </form>
      </div>
      
      {/* Scanned Result Modal */}
      {taskToConfirm && taskToConfirm.result && (
        <div className="absolute inset-0 z-50 bg-[#FFFDF9]/80 backdrop-blur-sm flex flex-col items-center justify-center animate-in fade-in duration-200 px-4 py-6">
           
           <div className="w-full flex-1 flex flex-col items-center justify-center max-w-sm">
             <div className="w-full bg-white rounded-3xl shadow-xl shadow-black/5 border border-gray-100 p-6 flex flex-col animate-in slide-in-from-bottom-8 duration-300 relative">
                
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-sm font-semibold text-gray-900">Nutrition Details</h3>
                  <button onClick={() => setTaskToConfirm(null)} className="text-gray-400 hover:text-gray-900 transition-colors bg-gray-50 hover:bg-gray-100 rounded-full p-1 -mr-2 -mt-2">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                <h2 className="text-2xl font-bold text-gray-900 leading-tight mb-6 pr-4">{taskToConfirm.result.foodName}</h2>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 mb-6 relative overflow-hidden">
                   <div className="flex items-center justify-center gap-2 mb-6">
                      <FlameKindling className="w-8 h-8 text-orange-500 fill-orange-500" />
                      <span className="text-5xl font-bold tracking-tighter text-gray-900">{taskToConfirm.result.calories}</span>
                      <span className="text-sm font-medium text-gray-500 mt-2">total calories</span>
                   </div>

                   <div className="grid grid-cols-3 gap-2">
                      <div className="flex flex-col items-center text-center">
                         <span className="text-lg font-bold text-gray-900">{taskToConfirm.result.macros.proteinGrams.toFixed(1)} <span className="text-sm font-medium text-gray-500">g</span></span>
                         <span className="text-[11px] font-semibold text-gray-500 flex items-center gap-1 mt-1"><span className="w-2 h-2 rounded-full bg-yellow-400"></span> Protein</span>
                      </div>
                      <div className="flex flex-col items-center text-center">
                         <span className="text-lg font-bold text-gray-900">{taskToConfirm.result.macros.carbsGrams.toFixed(1)} <span className="text-sm font-medium text-gray-500">g</span></span>
                         <span className="text-[11px] font-semibold text-gray-500 flex items-center gap-1 mt-1"><span className="w-2 h-2 rounded-full bg-red-500"></span> Carbs</span>
                      </div>
                      <div className="flex flex-col items-center text-center">
                         <span className="text-lg font-bold text-gray-900">{taskToConfirm.result.macros.fatGrams.toFixed(1)} <span className="text-sm font-medium text-gray-500">g</span></span>
                         <span className="text-[11px] font-semibold text-gray-500 flex items-center gap-1 mt-1"><span className="w-2 h-2 rounded-full bg-purple-500"></span> Fat</span>
                      </div>
                   </div>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 relative">
                   <div className="flex items-center gap-2 mb-3">
                     <Activity className="w-5 h-5 text-indigo-500" />
                     <h4 className="text-sm font-medium text-gray-500">Toro's thought process</h4>
                   </div>
                   <p className="text-[15px] font-medium text-gray-800 leading-relaxed">{taskToConfirm.result.reasoning}</p>
                </div>

                <button 
                  onClick={() => {
                      // Safe because of the && taskToConfirm.result check
                      addEntry(taskToConfirm.result!);
                      setPendingTasks(prev => prev.filter(t => t.id !== taskToConfirm.id));
                      setTaskToConfirm(null);
                  }}
                  className="w-full bg-indigo-600 text-white rounded-2xl py-4 font-bold text-[16px] hover:bg-indigo-700 transition-colors mt-6 shadow-md shadow-indigo-600/20"
                >
                  Save to Log
                </button>
             </div>
           </div>
        </div>
      )}

      {/* Goals Modal (Settings) */}
      {showSettings && (
        <div className="absolute inset-0 z-50 bg-[#FFFDF9]/60 backdrop-blur-sm flex flex-col items-center justify-end animate-in fade-in duration-200">
           <div className="bg-white w-full max-w-md rounded-t-[2.5rem] shadow-[0_-10px_40px_rgba(0,0,0,0.08)] border-t border-gray-100 p-8 pb-10 flex flex-col animate-in slide-in-from-bottom-12 duration-300">
              
              <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-8 absolute top-4 left-1/2 -translate-x-1/2"></div>
              
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Goals</h2>
                <button onClick={() => setShowSettings(false)} className="bg-gray-100 hover:bg-gray-200 p-2 rounded-full text-gray-600 transition-colors -mr-2">
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="space-y-6">
                {/* Calories */}
                <div>
                   <div className="flex justify-between items-baseline mb-2">
                      <div className="flex items-center gap-2 font-semibold text-gray-800">
                        <FlameKindling className="w-5 h-5 text-orange-500 fill-orange-500" /> Calories
                      </div>
                      <div className="font-bold text-gray-900">
                         {totals.calories} / {dailyLog.calorieGoal}
                      </div>
                   </div>
                   <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden">
                     <div className="h-full bg-yellow-400 rounded-full transition-all duration-500" style={{ width: `${Math.min(100, (totals.calories / dailyLog.calorieGoal) * 100)}%` }}></div>
                   </div>
                </div>

                {/* Macros approximation (hardcoded targets for visual parity) */}
                <div>
                   <div className="flex justify-between items-baseline mb-2">
                      <div className="flex items-center gap-2 font-semibold text-gray-800">
                        <span className="w-3 h-3 rounded-full bg-red-500 ml-1"></span> Carbs
                      </div>
                      <div className="font-bold text-gray-900">
                         {totals.carbs} / 250g
                      </div>
                   </div>
                   <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden">
                     <div className="h-full bg-red-500 rounded-full transition-all duration-500" style={{ width: `${Math.min(100, (totals.carbs / 250) * 100)}%` }}></div>
                   </div>
                </div>

                <div>
                   <div className="flex justify-between items-baseline mb-2">
                      <div className="flex items-center gap-2 font-semibold text-gray-800">
                         <span className="w-3 h-3 rounded-full bg-yellow-400 ml-1"></span> Protein
                      </div>
                      <div className="font-bold text-gray-900">
                         {totals.protein} / 120g
                      </div>
                   </div>
                   <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden flex">
                     <div className="h-full bg-red-500 transition-all duration-500" style={{ width: `${Math.min(100, (totals.protein / 120) * 100)}%` }}></div>
                   </div>
                </div>

                <div>
                   <div className="flex justify-between items-baseline mb-2">
                      <div className="flex items-center gap-2 font-semibold text-gray-800">
                         <span className="w-3 h-3 rounded-full bg-purple-500 ml-1"></span> Fat
                      </div>
                      <div className="font-bold text-gray-900">
                         {totals.fat} / 65g
                      </div>
                   </div>
                   <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden">
                     <div className="h-full bg-green-500 rounded-full transition-all duration-500" style={{ width: `${Math.min(100, (totals.fat / 65) * 100)}%` }}></div>
                   </div>
                </div>
              </div>

              {/* Goal Edit Input */}
              <div className="mt-8 pt-6 border-t border-gray-100">
                 <label className="text-sm font-semibold text-gray-600 mb-2 block">Edit Calorie Target</label>
                 <div className="flex gap-3">
                   <input 
                      type="number" 
                      value={newGoal}
                      onChange={(e) => setNewGoal(e.target.value)}
                      className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 font-bold text-gray-900 outline-none focus:ring-2 focus:ring-indigo-500/50"
                   />
                   <button 
                     onClick={saveGoal}
                     className="bg-indigo-600 text-white rounded-xl px-6 py-3 font-bold hover:bg-indigo-700 transition-colors"
                   >
                     Update
                   </button>
                 </div>
              </div>

           </div>
        </div>
      )}

    </main>
  );
}

