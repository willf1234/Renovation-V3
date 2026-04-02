import { useState, useRef, useCallback } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface User { id: number; name: string; color: string; initials: string; }
interface FloorPlan { id: number; src: string; name: string; label: string; addedBy: string; }
interface Cost { id: number; description: string; amount: number; date: string; category: string; source?: "manual" | "todo"; addedBy: string; }
interface Todo { id: number; task: string; done: boolean; estimatedCost: number; url: string; addedBy: string; }
interface BoardItem { id: number; type: "photo" | "note"; src?: string; text?: string; caption?: string; addedBy: string; }
interface Project { id: number; name: string; budget: number; board: BoardItem[]; costs: Cost[]; todos: Todo[]; }
interface Property { id: number; name: string; color: string; floorPlans: FloorPlan[]; generalCosts: Cost[]; projects: Project[]; }
interface ConfirmDelete { type: "property" | "project"; id: number; label: string; }

// ─── Label config (all user-facing strings in one place) ─────────────────────
interface Labels {
  appName: string;
  property: string;
  properties: string;
  project: string;
  projects: string;
  cost: string;
  costs: string;
  task: string;
  tasks: string;
  budget: string;
  generalCosts: string;
  ideaBoard: string;
  floorPlans: string;
  addedBy: string;
}
const DEFAULT_LABELS: Labels = {
  appName: "Renovate",
  property: "Property",
  properties: "Properties",
  project: "Project",
  projects: "Projects",
  cost: "Cost",
  costs: "Costs",
  task: "Task",
  tasks: "Tasks",
  budget: "Budget",
  generalCosts: "General Costs",
  ideaBoard: "Idea Board",
  floorPlans: "Floor Plans",
  addedBy: "Added by",
};

// ─── Initial users ────────────────────────────────────────────────────────────
const INITIAL_USERS: User[] = [
  { id: 1, name: "Alex", color: "#3B82F6", initials: "AX" },
  { id: 2, name: "Sam", color: "#8B5CF6", initials: "SM" },
];

const initialProperties: Property[] = [
  {
    id: 1, name: "Flat 1", color: "#3B82F6",
    floorPlans: [],
    generalCosts: [
      { id: 1, description: "Drill & bit set", amount: 85, date: "2026-01-20", category: "Tools", addedBy: "Alex" },
      { id: 2, description: "Safety goggles & gloves", amount: 32, date: "2026-01-20", category: "Tools", addedBy: "Alex" },
    ],
    projects: [
      {
        id: 11, name: "Kitchen", budget: 25000, board: [],
        costs: [
          { id: 1, description: "Cabinets", amount: 4200, date: "2026-02-10", category: "Materials", addedBy: "Alex" },
          { id: 2, description: "Labour – Demo", amount: 800, date: "2026-02-15", category: "Labour", addedBy: "Sam" },
          { id: 3, description: "Countertop deposit", amount: 1500, date: "2026-02-20", category: "Materials", addedBy: "Alex" },
        ],
        todos: [
          { id: 1, task: "Order appliances", done: true, estimatedCost: 3500, url: "", addedBy: "Alex" },
          { id: 2, task: "Tile flooring", done: false, estimatedCost: 1800, url: "", addedBy: "Sam" },
          { id: 3, task: "Plumbing rough-in", done: false, estimatedCost: 2200, url: "https://www.checkatrade.com", addedBy: "Alex" },
          { id: 4, task: "Electrical panel upgrade", done: false, estimatedCost: 950, url: "", addedBy: "Sam" },
        ],
      },
      {
        id: 12, name: "Bathroom", budget: 12000, board: [],
        costs: [
          { id: 1, description: "Vanity unit", amount: 1100, date: "2026-03-01", category: "Materials", addedBy: "Sam" },
          { id: 2, description: "Tiling", amount: 2400, date: "2026-03-10", category: "Labour", addedBy: "Alex" },
        ],
        todos: [
          { id: 1, task: "Install shower screen", done: false, estimatedCost: 600, url: "", addedBy: "Sam" },
          { id: 2, task: "Paint walls", done: false, estimatedCost: 300, url: "", addedBy: "Sam" },
        ],
      },
    ],
  },
  {
    id: 2, name: "Flat 2", color: "#8B5CF6",
    floorPlans: [], generalCosts: [],
    projects: [
      {
        id: 21, name: "Living Room", budget: 8000, board: [], costs: [],
        todos: [
          { id: 1, task: "Sand & refinish floors", done: false, estimatedCost: 1200, url: "", addedBy: "Alex" },
          { id: 2, task: "Repaint walls", done: false, estimatedCost: 400, url: "", addedBy: "Sam" },
        ],
      },
    ],
  },
];

const COLORS: string[] = ["#3B82F6", "#8B5CF6", "#10B981", "#F59E0B", "#EF4444", "#06B6D4"];
const USER_COLORS: string[] = ["#3B82F6", "#8B5CF6", "#10B981", "#F59E0B", "#EF4444", "#06B6D4", "#EC4899", "#F97316"];
const CATEGORIES: string[] = ["Materials", "Labour", "Fixtures", "Permits", "Other"];
const GEN_CATEGORIES: string[] = ["Tools", "Consumables", "Delivery", "Parking", "Other"];

function initials(name: string): string {
  return name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2);
}

// ─── Avatar chip ──────────────────────────────────────────────────────────────
function Avatar({ name, users, size = 20 }: { name: string; users: User[]; size?: number }) {
  const user = users.find(u => u.name === name);
  const color = user?.color || "#475569";
  const ini = user?.initials || initials(name) || "?";
  return (
    <span title={name} style={{
      display: "inline-flex", alignItems: "center", justifyContent: "center",
      width: size, height: size, borderRadius: "50%", background: color,
      fontSize: size * 0.4, fontWeight: 700, color: "#fff", flexShrink: 0,
      fontFamily: "Inter, sans-serif", letterSpacing: 0,
    }}>{ini}</span>
  );
}

function AddedByChip({ name, users, label }: { name: string; users: User[]; label: string }) {
  const user = users.find(u => u.name === name);
  const color = user?.color || "#475569";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10, color: "#475569", fontFamily: "Inter, sans-serif" }}>
      <Avatar name={name} users={users} size={14} />
      <span style={{ color }}>{label}: {name}</span>
    </span>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function RenovationApp() {
  const [properties, setProperties] = useState<Property[]>(initialProperties);
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [currentUser, setCurrentUser] = useState<User>(INITIAL_USERS[0]);
  const [labels, setLabels] = useState<Labels>(DEFAULT_LABELS);
  const [selectedPropId, setSelectedPropId] = useState<number | null>(null);
  const [selectedProjId, setSelectedProjId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<string>("costs");
  const [modal, setModal] = useState<string | null>(null);
  const [newProp, setNewProp] = useState({ name: "" });
  const [newProj, setNewProj] = useState({ name: "", budget: "" });
  const [newCost, setNewCost] = useState({ description: "", amount: "", date: "", category: "Materials" });
  const [newGenCost, setNewGenCost] = useState({ description: "", amount: "", date: "", category: "Tools" });
  const [newTodo, setNewTodo] = useState({ task: "", estimatedCost: "", url: "" });
  const [newNote, setNewNote] = useState({ text: "", caption: "" });
  const [newUser, setNewUser] = useState({ name: "" });
  const [editLabels, setEditLabels] = useState<Labels>(DEFAULT_LABELS);
  const [viewFP, setViewFP] = useState<FloorPlan | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<ConfirmDelete | null>(null);
  const floorPlanRef = useRef<HTMLInputElement | null>(null);
  const boardPhotoRef = useRef<HTMLInputElement | null>(null);

  const selectedProp = properties.find(p => p.id === selectedPropId);
  const selectedProj = selectedProp?.projects.find(p => p.id === selectedProjId);
  const who = currentUser.name;

  const totalIncurred = (proj: Project) => proj.costs.reduce((s, c) => s + c.amount, 0);
  const totalEstimated = (proj: Project) => proj.todos.filter(t => !t.done).reduce((s, t) => s + (t.estimatedCost || 0), 0);
  const totalProjected = (proj: Project) => totalIncurred(proj) + totalEstimated(proj);
  const budgetRemaining = (proj: Project) => proj.budget - totalProjected(proj);
  const propTotalIncurred = (prop: Property) => prop.projects.reduce((s, p) => s + totalIncurred(p), 0) + (prop.generalCosts || []).reduce((s, c) => s + c.amount, 0);
  const propTotalBudget = (prop: Property) => prop.projects.reduce((s, p) => s + p.budget, 0);
  const propTotalProjected = (prop: Property) => prop.projects.reduce((s, p) => s + totalProjected(p), 0) + (prop.generalCosts || []).reduce((s, c) => s + c.amount, 0);
  const fmt = (n: number) => `£${Number(n).toLocaleString("en-GB", { minimumFractionDigits: 0 })}`;

  const updateProp = (propId: number, fn: (p: Property) => Property) =>
    setProperties(prev => prev.map(p => p.id === propId ? fn(p) : p));
  const updateProj = (projId: number, fn: (p: Project) => Project) =>
    setProperties(prev => prev.map(prop => ({ ...prop, projects: prop.projects.map(p => p.id === projId ? fn(p) : p) })));

  // ── Actions ───────────────────────────────────────────────────────────────────
  const addProperty = () => {
    if (!newProp.name.trim()) return;
    const prop: Property = { id: Date.now(), name: newProp.name, color: COLORS[properties.length % COLORS.length], floorPlans: [], generalCosts: [], projects: [] };
    setProperties(prev => [...prev, prop]);
    setNewProp({ name: "" }); setModal(null); setSelectedPropId(prop.id); setSelectedProjId(null);
  };
  const deleteProperty = (propId: number) => {
    setProperties(prev => prev.filter(p => p.id !== propId));
    if (selectedPropId === propId) { setSelectedPropId(null); setSelectedProjId(null); }
    setConfirmDelete(null);
  };
  const addProject = () => {
    if (!newProj.name.trim() || !selectedPropId) return;
    const proj: Project = { id: Date.now(), name: newProj.name, budget: parseFloat(newProj.budget) || 0, board: [], costs: [], todos: [] };
    updateProp(selectedPropId, p => ({ ...p, projects: [...p.projects, proj] }));
    setNewProj({ name: "", budget: "" }); setModal(null); setSelectedProjId(proj.id); setActiveTab("costs");
  };
  const deleteProject = (projId: number) => {
    if (!selectedPropId) return;
    updateProp(selectedPropId, p => ({ ...p, projects: p.projects.filter(pr => pr.id !== projId) }));
    if (selectedProjId === projId) setSelectedProjId(null);
    setConfirmDelete(null);
  };
  const addCost = () => {
    if (!newCost.description || !newCost.amount) return;
    updateProj(selectedProjId!, p => ({ ...p, costs: [...p.costs, { id: Date.now(), ...newCost, amount: parseFloat(newCost.amount), source: "manual" as const, addedBy: who }] }));
    setNewCost({ description: "", amount: "", date: "", category: "Materials" }); setModal(null);
  };
  const deleteCost = (costId: number) => updateProj(selectedProjId!, p => ({ ...p, costs: p.costs.filter(c => c.id !== costId) }));
  const addGenCost = () => {
    if (!newGenCost.description || !newGenCost.amount || !selectedPropId) return;
    updateProp(selectedPropId, p => ({ ...p, generalCosts: [...(p.generalCosts || []), { id: Date.now(), ...newGenCost, amount: parseFloat(newGenCost.amount), addedBy: who }] }));
    setNewGenCost({ description: "", amount: "", date: "", category: "Tools" }); setModal(null);
  };
  const deleteGenCost = (costId: number) => { if (!selectedPropId) return; updateProp(selectedPropId, p => ({ ...p, generalCosts: p.generalCosts.filter(c => c.id !== costId) })); };
  const addTodo = () => {
    if (!newTodo.task.trim()) return;
    updateProj(selectedProjId!, p => ({ ...p, todos: [...p.todos, { id: Date.now(), ...newTodo, estimatedCost: parseFloat(newTodo.estimatedCost) || 0, done: false, addedBy: who }] }));
    setNewTodo({ task: "", estimatedCost: "", url: "" }); setModal(null);
  };
  const toggleTodo = (todoId: number) => {
    updateProj(selectedProjId!, p => {
      const todo = p.todos.find(t => t.id === todoId);
      if (!todo) return p;
      const nowDone = !todo.done;
      let costs = p.costs;
      if (nowDone && todo.estimatedCost > 0) {
        costs = [...costs, { id: Date.now(), description: todo.task, amount: todo.estimatedCost, date: new Date().toISOString().split("T")[0], category: "Labour", source: "todo" as const, addedBy: who }];
      }
      if (!nowDone) costs = costs.filter(c => !(c.source === "todo" && c.description === todo.task));
      return { ...p, todos: p.todos.map(t => t.id === todoId ? { ...t, done: nowDone } : t), costs };
    });
  };
  const deleteTodo = (todoId: number) => updateProj(selectedProjId!, p => ({ ...p, todos: p.todos.filter(t => t.id !== todoId) }));

  const handleFloorPlanUpload = (files: FileList | null) => {
    if (!files || !selectedPropId) return;
    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => updateProp(selectedPropId!, p => ({
        ...p,
        floorPlans: [...(p.floorPlans || []), { id: Date.now() + Math.random(), src: e.target?.result as string, name: file.name, label: file.name.replace(/\.[^/.]+$/, ""), addedBy: who }],
      }));
      reader.readAsDataURL(file);
    });
  };
  const deleteFloorPlan = (fpId: number) => { if (!selectedPropId) return; updateProp(selectedPropId, p => ({ ...p, floorPlans: p.floorPlans.filter(f => f.id !== fpId) })); };

  const handleBoardPhoto = useCallback((files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => updateProj(selectedProjId!, p => ({
        ...p, board: [...(p.board || []), { id: Date.now() + Math.random(), type: "photo" as const, src: e.target?.result as string, caption: "", addedBy: who }],
      }));
      reader.readAsDataURL(file);
    });
  }, [selectedProjId, who]);

  const addBoardNote = () => {
    if (!newNote.text.trim()) return;
    updateProj(selectedProjId!, p => ({ ...p, board: [...(p.board || []), { id: Date.now(), type: "note" as const, text: newNote.text, caption: newNote.caption, addedBy: who }] }));
    setNewNote({ text: "", caption: "" }); setModal(null);
  };
  const deleteBoardItem = (itemId: number) => updateProj(selectedProjId!, p => ({ ...p, board: p.board.filter(b => b.id !== itemId) }));
  const updateBoardCaption = (itemId: number, caption: string) => updateProj(selectedProjId!, p => ({ ...p, board: p.board.map(b => b.id === itemId ? { ...b, caption } : b) }));

  const addUser = () => {
    if (!newUser.name.trim()) return;
    const u: User = { id: Date.now(), name: newUser.name.trim(), color: USER_COLORS[users.length % USER_COLORS.length], initials: initials(newUser.name.trim()) };
    setUsers(prev => [...prev, u]);
    setNewUser({ name: "" });
  };
  const deleteUser = (id: number) => { if (users.length <= 1) return; setUsers(prev => prev.filter(u => u.id !== id)); if (currentUser.id === id) setCurrentUser(users.find(u => u.id !== id)!); };

  const saveLabels = () => { setLabels(editLabels); setModal(null); };

  const goHome = () => { setSelectedPropId(null); setSelectedProjId(null); };
  const goProp = (id: number) => { setSelectedPropId(id); setSelectedProjId(null); };

  const L = labels;

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: "100vh", background: "#0F172A", fontFamily: "Inter, system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        .btn-primary { background: #3B82F6; color: #fff; border: none; border-radius: 8px; padding: 9px 18px; cursor: pointer; font-family: Inter, sans-serif; font-size: 13px; font-weight: 600; transition: all .15s; }
        .btn-primary:hover { background: #2563EB; transform: translateY(-1px); box-shadow: 0 4px 14px rgba(59,130,246,.4); }
        .btn-secondary { background: rgba(255,255,255,.07); color: #CBD5E1; border: 1px solid rgba(255,255,255,.1); border-radius: 8px; padding: 9px 16px; cursor: pointer; font-family: Inter, sans-serif; font-size: 13px; font-weight: 500; transition: all .15s; }
        .btn-secondary:hover { background: rgba(255,255,255,.12); color: #fff; }
        .btn-ghost-light { background: transparent; color: #64748B; border: 1px solid #334155; border-radius: 8px; padding: 8px 14px; cursor: pointer; font-family: Inter, sans-serif; font-size: 13px; transition: all .15s; }
        .btn-ghost-light:hover { background: #1E293B; color: #CBD5E1; }
        .btn-danger { background: transparent; color: #F87171; border: 1px solid #F87171; border-radius: 8px; padding: 8px 14px; cursor: pointer; font-family: Inter, sans-serif; font-size: 13px; transition: all .15s; }
        .btn-danger:hover { background: rgba(248,113,113,.1); }
        .btn-icon-del { background: none; border: none; color: #475569; cursor: pointer; padding: 4px 6px; border-radius: 5px; font-size: 13px; transition: all .15s; flex-shrink: 0; }
        .btn-icon-del:hover { color: #F87171; background: rgba(248,113,113,.1); }
        .card { background: #1E293B; border-radius: 14px; border: 1px solid #334155; padding: 22px 24px; }
        .card-hover { background: #1E293B; border-radius: 14px; border: 1px solid #334155; padding: 20px 22px; cursor: pointer; transition: all .18s; position: relative; }
        .card-hover:hover { border-color: #3B82F6; transform: translateY(-2px); box-shadow: 0 8px 30px rgba(0,0,0,.4); }
        .card-hover .del-reveal { position: absolute; top: 10px; right: 10px; opacity: 0; transition: opacity .15s; }
        .card-hover:hover .del-reveal { opacity: 1; }
        .input { width: 100%; background: #0F172A; border: 1px solid #334155; border-radius: 8px; padding: 10px 14px; font-family: Inter, sans-serif; font-size: 14px; color: #F1F5F9; outline: none; transition: border .15s; }
        .input:focus { border-color: #3B82F6; box-shadow: 0 0 0 3px rgba(59,130,246,.15); }
        .input::placeholder { color: #475569; }
        textarea.input { resize: vertical; min-height: 90px; }
        select.input { appearance: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%2364748B' stroke-width='1.5' fill='none'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 12px center; padding-right: 32px; background-color: #0F172A; }
        input[type="date"]::-webkit-calendar-picker-indicator { filter: invert(0.5); }
        .tab { background: none; border: none; cursor: pointer; padding: 10px 16px; font-family: Inter, sans-serif; font-size: 13px; font-weight: 500; color: #64748B; border-bottom: 2px solid transparent; transition: all .15s; white-space: nowrap; }
        .tab.on { color: #3B82F6; border-bottom-color: #3B82F6; }
        .tab:hover { color: #CBD5E1; }
        .badge { font-size: 11px; padding: 3px 9px; border-radius: 20px; font-weight: 600; white-space: nowrap; font-family: Inter, sans-serif; }
        .badge-blue { background: rgba(59,130,246,.15); color: #60A5FA; }
        .badge-purple { background: rgba(139,92,246,.15); color: #A78BFA; }
        .badge-green { background: rgba(16,185,129,.15); color: #34D399; }
        .badge-slate { background: rgba(100,116,139,.15); color: #94A3B8; }
        .lbl { font-size: 10px; font-weight: 700; letter-spacing: 1.6px; text-transform: uppercase; color: #475569; margin-bottom: 10px; font-family: Inter, sans-serif; }
        .bar { height: 4px; background: #1E293B; border-radius: 2px; overflow: hidden; margin-top: 12px; border: 1px solid #334155; }
        .bar-fill { height: 100%; border-radius: 2px; transition: width .5s ease; }
        .stat-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 10px; margin-bottom: 24px; }
        .stat-box { background: #1E293B; border: 1px solid #334155; border-radius: 12px; padding: 16px 18px; }
        .cost-row { display: grid; grid-template-columns: 1fr auto auto auto; gap: 10px; align-items: center; padding: 12px 14px; background: #0F172A; border-radius: 8px; margin-bottom: 6px; border: 1px solid #1E293B; transition: border .15s; }
        .cost-row:hover { border-color: #334155; }
        .cost-row.from-todo { border-left: 3px solid #3B82F6; }
        .todo-item { display: flex; align-items: flex-start; gap: 12px; padding: 12px 14px; background: #0F172A; border: 1px solid #1E293B; border-radius: 8px; margin-bottom: 6px; transition: border .15s; }
        .todo-item:hover { border-color: #334155; }
        .todo-item.done { opacity: .45; }
        .chk { width: 20px; height: 20px; border-radius: 6px; border: 2px solid #334155; cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: all .15s; background: transparent; margin-top: 1px; }
        .chk.on { background: #3B82F6; border-color: #3B82F6; }
        .chk:hover:not(.on) { border-color: #3B82F6; }
        .overlay { position: fixed; inset: 0; background: rgba(0,0,0,.75); display: flex; align-items: center; justify-content: center; z-index: 200; backdrop-filter: blur(6px); }
        .mbox { background: #1E293B; border: 1px solid #334155; border-radius: 18px; padding: 32px; width: 92%; max-width: 460px; box-shadow: 0 24px 64px rgba(0,0,0,.5); max-height: 90vh; overflow-y: auto; }
        .mbox-wide { max-width: 640px; }
        .drop { border: 2px dashed #334155; border-radius: 10px; padding: 28px; text-align: center; cursor: pointer; transition: all .2s; background: #0F172A; }
        .drop:hover { border-color: #3B82F6; background: rgba(59,130,246,.04); }
        .crumb { font-family: Inter, sans-serif; font-size: 13px; color: #475569; cursor: pointer; background: none; border: none; padding: 0; transition: color .15s; }
        .crumb:hover { color: #CBD5E1; }
        .crumb.cur { color: #F1F5F9; font-weight: 600; cursor: default; }
        .board-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 14px; margin-top: 16px; }
        .board-item { background: #1E293B; border: 1px solid #334155; border-radius: 12px; overflow: hidden; position: relative; transition: transform .18s, border-color .18s; }
        .board-item:hover { transform: translateY(-2px); border-color: #475569; }
        .board-item:hover .board-del { opacity: 1; }
        .board-del { position: absolute; top: 7px; right: 7px; z-index: 2; background: rgba(15,23,42,.85); color: #94A3B8; border: none; border-radius: 50%; width: 24px; height: 24px; cursor: pointer; font-size: 13px; display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity .15s; }
        .board-del:hover { color: #F87171; }
        .board-photo img { width: 100%; aspect-ratio: 1; object-fit: cover; display: block; }
        .board-note { padding: 18px; min-height: 150px; display: flex; flex-direction: column; justify-content: center; background: linear-gradient(135deg, #1E293B, #0F172A); }
        .cap-input { width: 100%; border: none; background: rgba(0,0,0,.2); font-family: Inter, sans-serif; font-size: 12px; color: #64748B; padding: 8px 12px; outline: none; border-top: 1px solid #334155; }
        .cap-input::placeholder { color: #334155; }
        /* Floor plan grid */
        .fp-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 14px; margin-top: 14px; }
        .fp-card { background: #0F172A; border: 1px solid #334155; border-radius: 12px; overflow: hidden; cursor: pointer; transition: all .18s; position: relative; }
        .fp-card:hover { border-color: #3B82F6; transform: translateY(-2px); }
        .fp-card:hover .fp-del { opacity: 1; }
        .fp-del { position: absolute; top: 7px; right: 7px; z-index: 2; background: rgba(15,23,42,.85); color: #94A3B8; border: none; border-radius: 50%; width: 24px; height: 24px; cursor: pointer; font-size: 13px; display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity .15s; }
        .fp-del:hover { color: #F87171; }
        .fp-img { width: 100%; aspect-ratio: 4/3; object-fit: cover; display: block; background: #0F172A; }
        /* Lightbox */
        .lightbox { position: fixed; inset: 0; background: rgba(0,0,0,.92); display: flex; align-items: center; justify-content: center; z-index: 300; cursor: pointer; }
        .lightbox img { max-width: 90vw; max-height: 88vh; border-radius: 10px; object-fit: contain; }
        /* User switcher */
        .user-pill { display: flex; align-items: center; gap: 6px; background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.1); border-radius: 20px; padding: 4px 10px 4px 6px; cursor: pointer; transition: all .15s; }
        .user-pill:hover { background: rgba(255,255,255,.1); }
        /* Rename table */
        .rename-row { display: grid; grid-template-columns: 160px 1fr; gap: 10px; align-items: center; margin-bottom: 10px; }
        .rename-key { font-size: 12px; color: #64748B; font-family: Inter, sans-serif; }
        a.task-link { color: #60A5FA; font-size: 11px; font-weight: 500; text-decoration: none; display: inline-flex; align-items: center; gap: 3px; margin-top: 3px; }
        a.task-link:hover { text-decoration: underline; }
        ::-webkit-scrollbar { width: 6px; } ::-webkit-scrollbar-track { background: #0F172A; } ::-webkit-scrollbar-thumb { background: #334155; border-radius: 3px; }
      `}</style>

      {/* ── Header ── */}
      <header style={{ background: "#0A0F1E", borderBottom: "1px solid #1E293B", padding: "0 24px", position: "sticky", top: 0, zIndex: 100 }}>
        <div style={{ maxWidth: 1180, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", height: 60 }}>
          <button style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 10 }} onClick={goHome}>
            <div style={{ width: 32, height: 32, background: "linear-gradient(135deg,#3B82F6,#8B5CF6)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>🏗️</div>
            <span style={{ color: "#F1F5F9", fontSize: 17, fontWeight: 700, letterSpacing: -.3 }}>{L.appName}</span>
          </button>

          {/* Right side controls */}
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {/* Rename labels */}
            <button className="btn-secondary" style={{ fontSize: 12, padding: "6px 12px" }} onClick={() => { setEditLabels(labels); setModal("renameLabels"); }}>✏️ Rename</button>
            {/* Manage users */}
            <button className="btn-secondary" style={{ fontSize: 12, padding: "6px 12px" }} onClick={() => setModal("manageUsers")}>👥 Users</button>
            {/* Current user switcher */}
            <div className="user-pill" onClick={() => setModal("switchUser")}>
              <Avatar name={currentUser.name} users={users} size={22} />
              <span style={{ fontSize: 13, color: "#CBD5E1", fontWeight: 500 }}>{currentUser.name}</span>
              <span style={{ fontSize: 10, color: "#475569" }}>▾</span>
            </div>
            <button className="btn-primary" onClick={() => setModal("newProp")}>+ {L.property}</button>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1180, margin: "0 auto", padding: "28px 24px 80px" }}>

        {/* Breadcrumb */}
        {(selectedPropId || selectedProjId) && (
          <div style={{ display: "flex", alignItems: "center", marginBottom: 24, gap: 2, flexWrap: "wrap" }}>
            <button className="crumb" onClick={goHome}>{L.properties}</button>
            {selectedProp && <>
              <span style={{ color: "#334155", margin: "0 8px" }}>/</span>
              <button className={`crumb${!selectedProjId ? " cur" : ""}`} onClick={() => goProp(selectedProp.id)}>{selectedProp.name}</button>
            </>}
            {selectedProj && <>
              <span style={{ color: "#334155", margin: "0 8px" }}>/</span>
              <button className="crumb cur">{selectedProj.name}</button>
            </>}
          </div>
        )}

        {/* ════ VIEW 1: All Properties ════ */}
        {!selectedPropId && (
          <div>
            <p className="lbl" style={{ marginBottom: 16 }}>Your {L.properties}</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(270px,1fr))", gap: 14 }}>
              {properties.map(prop => {
                const spent = propTotalIncurred(prop);
                const budget = propTotalBudget(prop);
                const projected = propTotalProjected(prop);
                const over = budget > 0 && projected > budget;
                const pct = budget > 0 ? Math.min(100, (spent / budget) * 100) : 0;
                return (
                  <div key={prop.id} className="card-hover" onClick={() => goProp(prop.id)}>
                    <button className="del-reveal btn-icon-del" onClick={(e) => { e.stopPropagation(); setConfirmDelete({ type: "property", id: prop.id, label: prop.name }); }}>✕</button>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
                      <div style={{ width: 36, height: 36, borderRadius: 10, background: prop.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>🏠</div>
                      <div>
                        <p style={{ fontSize: 16, fontWeight: 700, color: "#F1F5F9" }}>{prop.name}</p>
                        <p style={{ fontSize: 12, color: "#64748B", marginTop: 1 }}>{prop.projects.length} {L.projects.toLowerCase()}</p>
                      </div>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                      <span style={{ fontSize: 12, color: "#64748B" }}>Spent <span style={{ color: "#CBD5E1", fontWeight: 600 }}>{fmt(spent)}</span></span>
                      <span style={{ fontSize: 12, fontWeight: 600, color: over ? "#F87171" : "#34D399" }}>
                        {budget === 0 ? `No ${L.budget.toLowerCase()}` : over ? `${fmt(projected - budget)} over` : `${fmt(budget - projected)} left`}
                      </span>
                    </div>
                    <div className="bar"><div className="bar-fill" style={{ width: `${pct}%`, background: over ? "#EF4444" : prop.color }} /></div>
                    <p style={{ fontSize: 11, color: "#475569", marginTop: 8 }}>{L.budget} {fmt(budget)}</p>
                  </div>
                );
              })}
              <div className="card-hover" onClick={() => setModal("newProp")}
                style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 130, border: "1px dashed #334155", background: "transparent" }}>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 22, color: "#334155" }}>+</div>
                  <p style={{ fontSize: 13, color: "#475569", marginTop: 4 }}>Add {L.property}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ════ VIEW 2: Property Overview ════ */}
        {selectedProp && !selectedProjId && (
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: selectedProp.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🏠</div>
                <h2 style={{ fontSize: 22, fontWeight: 700, color: "#F1F5F9" }}>{selectedProp.name}</h2>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button className="btn-secondary" onClick={() => setActiveTab(activeTab === "floorplans" ? "costs" : "floorplans")}>🗺 {L.floorPlans}</button>
                <button className="btn-secondary" onClick={() => setModal("addGenCost")}>+ {L.generalCosts}</button>
                <button className="btn-primary" onClick={() => setModal("newProj")}>+ {L.project}</button>
              </div>
            </div>

            {selectedProp.projects.length > 0 && (
              <div className="stat-grid">
                {([
                  { label: `Total ${L.costs} Incurred`, val: fmt(propTotalIncurred(selectedProp)), sub: `incl. ${L.generalCosts.toLowerCase()}`, accent: "#60A5FA" },
                  { label: `Total ${L.budget}`, val: fmt(propTotalBudget(selectedProp)), sub: `combined ${L.budget.toLowerCase()}s`, accent: "#A78BFA" },
                  { label: "Total Projected", val: fmt(propTotalProjected(selectedProp)), sub: "incurred + estimated", accent: "#34D399" },
                  {
                    label: "Variance",
                    val: fmt(Math.abs(propTotalBudget(selectedProp) - propTotalProjected(selectedProp))),
                    sub: propTotalProjected(selectedProp) > propTotalBudget(selectedProp) ? "over budget" : "under budget",
                    accent: propTotalProjected(selectedProp) > propTotalBudget(selectedProp) ? "#F87171" : "#34D399",
                  },
                ] as { label: string; val: string; sub: string; accent: string }[]).map(item => (
                  <div key={item.label} className="stat-box">
                    <p className="lbl" style={{ marginBottom: 8 }}>{item.label}</p>
                    <p style={{ fontSize: 20, fontWeight: 700, color: item.accent }}>{item.val}</p>
                    <p style={{ fontSize: 11, color: "#475569", marginTop: 4 }}>{item.sub}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Floor Plans */}
            {activeTab === "floorplans" && (
              <div className="card" style={{ marginBottom: 18 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <p className="lbl" style={{ margin: 0 }}>{L.floorPlans}</p>
                  <button className="btn-primary" style={{ fontSize: 12, padding: "7px 14px" }} onClick={() => floorPlanRef.current?.click()}>+ Upload</button>
                </div>
                <input ref={floorPlanRef} type="file" accept="image/*" multiple style={{ display: "none" }} onChange={e => handleFloorPlanUpload(e.target.files)} />
                {(!selectedProp.floorPlans || selectedProp.floorPlans.length === 0) ? (
                  <div className="drop" onClick={() => floorPlanRef.current?.click()}>
                    <p style={{ fontSize: 28 }}>🗺</p>
                    <p style={{ fontSize: 13, color: "#475569", marginTop: 8 }}>Click to upload {L.floorPlans.toLowerCase()} (images)</p>
                  </div>
                ) : (
                  <div className="fp-grid">
                    {selectedProp.floorPlans.map(fp => (
                      <div key={fp.id} className="fp-card" onClick={() => setViewFP(fp)}>
                        <button className="fp-del" onClick={(e) => { e.stopPropagation(); deleteFloorPlan(fp.id); }}>✕</button>
                        <img src={fp.src} alt={fp.name} className="fp-img" />
                        <div style={{ padding: "8px 12px", borderTop: "1px solid #1E293B" }}>
                          <p style={{ fontSize: 12, color: "#CBD5E1", fontWeight: 500 }}>{fp.label}</p>
                          <AddedByChip name={fp.addedBy} users={users} label={L.addedBy} />
                        </div>
                      </div>
                    ))}
                    <div className="fp-card" style={{ border: "1px dashed #334155", background: "transparent", display: "flex", alignItems: "center", justifyContent: "center", minHeight: 140, cursor: "pointer" }}
                      onClick={() => floorPlanRef.current?.click()}>
                      <span style={{ color: "#475569", fontSize: 13 }}>+ Add more</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* General Costs */}
            {(selectedProp.generalCosts?.length > 0 || activeTab === "floorplans") && (
              <div className="card" style={{ marginBottom: 18 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <div>
                    <p className="lbl" style={{ margin: 0 }}>{L.generalCosts}</p>
                    <p style={{ fontSize: 12, color: "#475569", marginTop: 3 }}>Tools, consumables & shared expenses</p>
                  </div>
                  <button className="btn-secondary" style={{ fontSize: 12, padding: "6px 12px" }} onClick={() => setModal("addGenCost")}>+ Add</button>
                </div>
                {selectedProp.generalCosts?.map(c => (
                  <div key={c.id} className="cost-row">
                    <div>
                      <p style={{ fontSize: 14, color: "#CBD5E1", fontWeight: 500 }}>{c.description}</p>
                      <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 3, flexWrap: "wrap" }}>
                        {c.date && <span style={{ fontSize: 11, color: "#475569" }}>{c.date}</span>}
                        <AddedByChip name={c.addedBy} users={users} label={L.addedBy} />
                      </div>
                    </div>
                    <span className="badge badge-green">{c.category}</span>
                    <p style={{ fontSize: 14, fontWeight: 700, color: "#F1F5F9", whiteSpace: "nowrap" }}>{fmt(c.amount)}</p>
                    <button className="btn-icon-del" onClick={() => deleteGenCost(c.id)}>✕</button>
                  </div>
                ))}
                {selectedProp.generalCosts?.length > 0 && (
                  <div style={{ marginTop: 10, padding: "10px 14px", background: "rgba(59,130,246,.08)", borderRadius: 8, border: "1px solid rgba(59,130,246,.2)", display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontSize: 13, color: "#60A5FA" }}>Total {L.generalCosts.toLowerCase()}</span>
                    <span style={{ fontSize: 15, fontWeight: 700, color: "#60A5FA" }}>{fmt(selectedProp.generalCosts.reduce((s, c) => s + c.amount, 0))}</span>
                  </div>
                )}
              </div>
            )}

            <p className="lbl" style={{ marginBottom: 14 }}>{L.projects}</p>
            {selectedProp.projects.length === 0 && <Empty icon="🔨" text={`No ${L.projects.toLowerCase()} yet — add one above`} />}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(250px,1fr))", gap: 12 }}>
              {selectedProp.projects.map(proj => {
                const inc = totalIncurred(proj);
                const pj = totalProjected(proj);
                const over = pj > proj.budget;
                const pct = proj.budget > 0 ? Math.min(100, (inc / proj.budget) * 100) : 0;
                return (
                  <div key={proj.id} className="card-hover" onClick={() => { setSelectedProjId(proj.id); setActiveTab("costs"); }}>
                    <button className="del-reveal btn-icon-del" onClick={(e) => { e.stopPropagation(); setConfirmDelete({ type: "project", id: proj.id, label: proj.name }); }}>✕</button>
                    <p style={{ fontSize: 15, fontWeight: 700, color: "#F1F5F9", marginBottom: 6 }}>{proj.name}</p>
                    <p style={{ fontSize: 12, color: over ? "#F87171" : "#34D399", fontWeight: 600, marginBottom: 10 }}>
                      {over ? `${fmt(pj - proj.budget)} over ${L.budget.toLowerCase()}` : `${fmt(proj.budget - pj)} remaining`}
                    </p>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                      <span style={{ fontSize: 12, color: "#64748B" }}>Spent <b style={{ color: "#CBD5E1" }}>{fmt(inc)}</b></span>
                      <span style={{ fontSize: 12, color: "#64748B" }}>{L.budget} <b style={{ color: "#CBD5E1" }}>{fmt(proj.budget)}</b></span>
                    </div>
                    <div className="bar"><div className="bar-fill" style={{ width: `${pct}%`, background: over ? "#EF4444" : selectedProp.color }} /></div>
                    <div style={{ display: "flex", gap: 6, marginTop: 12 }}>
                      <span className="badge badge-blue">{proj.costs.length} {L.costs.toLowerCase()}</span>
                      <span className="badge badge-purple">{proj.todos.filter(t => !t.done).length} {L.tasks.toLowerCase()}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ════ VIEW 3: Project Detail ════ */}
        {selectedProj && (
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
              <div>
                <h2 style={{ fontSize: 22, fontWeight: 700, color: "#F1F5F9" }}>{selectedProj.name}</h2>
                <p style={{ fontSize: 13, color: "#475569", marginTop: 2 }}>{selectedProp!.name}</p>
              </div>
              <button className="btn-danger" onClick={() => setConfirmDelete({ type: "project", id: selectedProj.id, label: selectedProj.name })}>Delete {L.project}</button>
            </div>

            <div className="stat-grid">
              {([
                { label: `${L.costs} Incurred`, val: fmt(totalIncurred(selectedProj)), sub: "actual spend", accent: "#60A5FA" },
                { label: "Est. Remaining", val: fmt(totalEstimated(selectedProj)), sub: `from open ${L.tasks.toLowerCase()}`, accent: "#A78BFA" },
                { label: "Total Projected", val: fmt(totalProjected(selectedProj)), sub: "incurred + estimated", accent: "#34D399" },
                { label: L.budget, val: fmt(selectedProj.budget), sub: budgetRemaining(selectedProj) >= 0 ? `${fmt(budgetRemaining(selectedProj))} remaining` : `${fmt(Math.abs(budgetRemaining(selectedProj)))} over`, accent: budgetRemaining(selectedProj) < 0 ? "#F87171" : "#94A3B8" },
              ] as { label: string; val: string; sub: string; accent: string }[]).map(item => (
                <div key={item.label} className="stat-box">
                  <p className="lbl" style={{ marginBottom: 8 }}>{item.label}</p>
                  <p style={{ fontSize: 20, fontWeight: 700, color: item.accent }}>{item.val}</p>
                  <p style={{ fontSize: 11, color: "#475569", marginTop: 4 }}>{item.sub}</p>
                </div>
              ))}
            </div>

            <div style={{ borderBottom: "1px solid #1E293B", marginBottom: 22, display: "flex", overflowX: "auto" }}>
              {(["costs", "todos", "board"] as const).map(id => (
                <button key={id} className={`tab${activeTab === id ? " on" : ""}`} onClick={() => setActiveTab(id)}>
                  {{ costs: `💸 ${L.costs}`, todos: `✅ ${L.tasks}`, board: `🖼 ${L.ideaBoard}` }[id]}
                </button>
              ))}
            </div>

            {/* COSTS */}
            {activeTab === "costs" && (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <p className="lbl" style={{ margin: 0 }}>{L.costs} Log</p>
                  <button className="btn-primary" onClick={() => setModal("addCost")}>+ Add {L.cost}</button>
                </div>
                {selectedProj.costs.length === 0 && <Empty icon="💳" text={`No ${L.costs.toLowerCase()} recorded yet`} />}
                {selectedProj.costs.map(c => (
                  <div key={c.id} className={`cost-row${c.source === "todo" ? " from-todo" : ""}`}>
                    <div>
                      <p style={{ fontSize: 14, color: "#CBD5E1", fontWeight: 500 }}>{c.description}</p>
                      <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 3, flexWrap: "wrap" }}>
                        {c.date && <span style={{ fontSize: 11, color: "#475569" }}>{c.date}</span>}
                        {c.source === "todo" && <span style={{ fontSize: 10, color: "#60A5FA", fontWeight: 700 }}>FROM {L.tasks.toUpperCase()}</span>}
                        <AddedByChip name={c.addedBy} users={users} label={L.addedBy} />
                      </div>
                    </div>
                    <span className="badge badge-slate">{c.category}</span>
                    <p style={{ fontSize: 14, fontWeight: 700, color: "#F1F5F9", whiteSpace: "nowrap" }}>{fmt(c.amount)}</p>
                    <button className="btn-icon-del" onClick={() => deleteCost(c.id)}>✕</button>
                  </div>
                ))}
                {selectedProj.costs.length > 0 && (
                  <div style={{ marginTop: 14, padding: "14px 18px", background: "rgba(59,130,246,.1)", border: "1px solid rgba(59,130,246,.25)", borderRadius: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: 13, color: "#60A5FA", fontWeight: 600 }}>Total Incurred</span>
                    <span style={{ fontSize: 22, fontWeight: 700, color: "#60A5FA" }}>{fmt(totalIncurred(selectedProj))}</span>
                  </div>
                )}
              </div>
            )}

            {/* TODOS */}
            {activeTab === "todos" && (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <div>
                    <p className="lbl" style={{ margin: 0 }}>{L.tasks} List</p>
                    <p style={{ fontSize: 11, color: "#475569", marginTop: 3 }}>Ticking a {L.task.toLowerCase()} transfers its {L.cost.toLowerCase()} to the log</p>
                  </div>
                  <button className="btn-primary" onClick={() => setModal("addTodo")}>+ Add {L.task}</button>
                </div>
                <div style={{ marginBottom: 14 }} />
                {selectedProj.todos.length === 0 && <Empty icon="📋" text={`No ${L.tasks.toLowerCase()} yet`} />}
                {selectedProj.todos.map(t => (
                  <div key={t.id} className={`todo-item${t.done ? " done" : ""}`}>
                    <div className={`chk${t.done ? " on" : ""}`} onClick={() => toggleTodo(t.id)}>
                      {t.done && <span style={{ color: "#fff", fontSize: 12, fontWeight: 700 }}>✓</span>}
                    </div>
                    <div style={{ flex: 1 }}>
                      <p style={{ fontSize: 14, color: "#CBD5E1", textDecoration: t.done ? "line-through" : "none" }}>{t.task}</p>
                      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 3 }}>
                        {t.url && <a href={t.url} target="_blank" rel="noopener noreferrer" className="task-link" onClick={e => e.stopPropagation()}>🔗 {t.url.replace(/^https?:\/\//, "").split("/")[0]}</a>}
                        <AddedByChip name={t.addedBy} users={users} label={L.addedBy} />
                      </div>
                    </div>
                    {t.estimatedCost > 0 && <span style={{ fontSize: 13, fontWeight: 600, color: t.done ? "#334155" : "#A78BFA", whiteSpace: "nowrap" }}>~{fmt(t.estimatedCost)}</span>}
                    <button className="btn-icon-del" onClick={() => deleteTodo(t.id)}>✕</button>
                  </div>
                ))}
                {selectedProj.todos.length > 0 && (
                  <div className="card" style={{ marginTop: 20 }}>
                    <p className="lbl" style={{ marginBottom: 14 }}>{L.costs} Summary</p>
                    {([
                      [`✅ Completed ${L.tasks.toLowerCase()}`, fmt(selectedProj.todos.filter(t => t.done).reduce((s, t) => s + t.estimatedCost, 0))],
                      [`⏳ Remaining estimated`, fmt(totalEstimated(selectedProj))],
                      [`💳 ${L.costs} incurred`, fmt(totalIncurred(selectedProj))],
                    ] as [string, string][]).map(([l, v]) => (
                      <div key={l} style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                        <span style={{ fontSize: 13, color: "#64748B" }}>{l}</span>
                        <span style={{ fontSize: 13, fontWeight: 600, color: "#CBD5E1" }}>{v}</span>
                      </div>
                    ))}
                    <hr style={{ border: "none", borderTop: "1px solid #1E293B", margin: "14px 0" }} />
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: 14, fontWeight: 600, color: "#CBD5E1" }}>Total Projected</span>
                      <span style={{ fontSize: 20, fontWeight: 700, color: totalProjected(selectedProj) > selectedProj.budget ? "#F87171" : "#60A5FA" }}>{fmt(totalProjected(selectedProj))}</span>
                    </div>
                    <div style={{ marginTop: 12, background: budgetRemaining(selectedProj) >= 0 ? "rgba(16,185,129,.1)" : "rgba(239,68,68,.1)", border: `1px solid ${budgetRemaining(selectedProj) >= 0 ? "rgba(16,185,129,.25)" : "rgba(239,68,68,.25)"}`, borderRadius: 8, padding: "10px 14px", display: "flex", justifyContent: "space-between" }}>
                      <span style={{ fontSize: 13, fontWeight: 600, color: budgetRemaining(selectedProj) >= 0 ? "#34D399" : "#F87171" }}>{budgetRemaining(selectedProj) >= 0 ? "✅ Under budget by" : "⚠️ Over budget by"}</span>
                      <span style={{ fontSize: 13, fontWeight: 700, color: budgetRemaining(selectedProj) >= 0 ? "#34D399" : "#F87171" }}>{fmt(Math.abs(budgetRemaining(selectedProj)))}</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* BOARD */}
            {activeTab === "board" && (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <div>
                    <p className="lbl" style={{ margin: 0 }}>{L.ideaBoard}</p>
                    <p style={{ fontSize: 11, color: "#475569", marginTop: 3 }}>Photos, mood images & written ideas</p>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button className="btn-secondary" onClick={() => boardPhotoRef.current?.click()}>📷 Photo</button>
                    <button className="btn-primary" onClick={() => setModal("addNote")}>✏️ Note</button>
                  </div>
                </div>
                <input ref={boardPhotoRef} type="file" accept="image/*" multiple style={{ display: "none" }} onChange={e => handleBoardPhoto(e.target.files)} />
                {(!selectedProj.board || selectedProj.board.length === 0) ? (
                  <div className="drop" style={{ marginTop: 16 }}
                    onDragOver={e => { e.preventDefault(); (e.currentTarget as HTMLDivElement).style.borderColor = "#3B82F6"; }}
                    onDragLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor = "#334155"; }}
                    onDrop={e => { e.preventDefault(); (e.currentTarget as HTMLDivElement).style.borderColor = "#334155"; handleBoardPhoto(e.dataTransfer.files); }}
                    onClick={() => boardPhotoRef.current?.click()}>
                    <p style={{ fontSize: 30 }}>🖼</p>
                    <p style={{ fontSize: 13, color: "#475569", marginTop: 10 }}>Drag photos here or click to upload</p>
                  </div>
                ) : (
                  <div className="board-grid" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); handleBoardPhoto(e.dataTransfer.files); }}>
                    {selectedProj.board.map(item => (
                      <div key={item.id} className="board-item">
                        <button className="board-del" onClick={() => deleteBoardItem(item.id)}>✕</button>
                        {item.type === "photo" ? (
                          <div className="board-photo">
                            <img src={item.src} alt="board" />
                            <div style={{ padding: "4px 12px 0" }}><AddedByChip name={item.addedBy} users={users} label={L.addedBy} /></div>
                            <input className="cap-input" placeholder="Add a caption..." value={item.caption || ""} onChange={e => updateBoardCaption(item.id, e.target.value)} />
                          </div>
                        ) : (
                          <div className="board-note">
                            <p style={{ fontSize: 14, color: "#CBD5E1", lineHeight: 1.6, wordBreak: "break-word" }}>{item.text}</p>
                            {item.caption && <p style={{ fontSize: 11, color: "#475569", marginTop: 6 }}>{item.caption}</p>}
                            <div style={{ marginTop: 10 }}><AddedByChip name={item.addedBy} users={users} label={L.addedBy} /></div>
                          </div>
                        )}
                      </div>
                    ))}
                    <div className="board-item" style={{ border: "1px dashed #334155", background: "transparent", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 160, cursor: "pointer" }} onClick={() => boardPhotoRef.current?.click()}>
                      <span style={{ fontSize: 22, color: "#334155" }}>+</span>
                      <span style={{ fontSize: 12, color: "#475569", marginTop: 6 }}>Add photo</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {!selectedPropId && properties.length === 0 && (
          <div style={{ textAlign: "center", padding: "100px 0" }}>
            <div style={{ fontSize: 48 }}>🏗️</div>
            <p style={{ fontSize: 18, color: "#475569", marginTop: 16 }}>Add your first {L.property.toLowerCase()} to get started</p>
          </div>
        )}
      </main>

      {/* ── Floor plan lightbox ── */}
      {viewFP && (
        <div className="lightbox" onClick={() => setViewFP(null)}>
          <div style={{ textAlign: "center" }} onClick={e => e.stopPropagation()}>
            <img src={viewFP.src} alt={viewFP.label} />
            <div style={{ marginTop: 12, display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
              <p style={{ color: "#CBD5E1", fontSize: 14, fontWeight: 600 }}>{viewFP.label}</p>
              <AddedByChip name={viewFP.addedBy} users={users} label={L.addedBy} />
            </div>
            <button className="btn-ghost-light" style={{ marginTop: 14 }} onClick={() => setViewFP(null)}>Close</button>
          </div>
        </div>
      )}

      {/* ════ MODALS ════ */}
      {modal === "newProp" && (
        <Overlay onClose={() => setModal(null)}>
          <ModalTitle>New {L.property}</ModalTitle>
          <Fld label={`${L.property} Name`}><input className="input" placeholder={`e.g. Flat 1, House A`} value={newProp.name} onChange={e => setNewProp({ name: e.target.value })} /></Fld>
          <Btns onCancel={() => setModal(null)} onConfirm={addProperty} label={`Create ${L.property}`} />
        </Overlay>
      )}
      {modal === "newProj" && (
        <Overlay onClose={() => setModal(null)}>
          <ModalTitle sub={`Under ${selectedProp?.name}`}>New {L.project}</ModalTitle>
          <Fld label={`${L.project} Name`}><input className="input" placeholder="e.g. Kitchen, Bathroom" value={newProj.name} onChange={e => setNewProj(p => ({ ...p, name: e.target.value }))} /></Fld>
          <Fld label={`${L.budget} (£)`}><input className="input" type="number" placeholder="e.g. 15000" value={newProj.budget} onChange={e => setNewProj(p => ({ ...p, budget: e.target.value }))} /></Fld>
          <Btns onCancel={() => setModal(null)} onConfirm={addProject} label={`Create ${L.project}`} />
        </Overlay>
      )}
      {modal === "addCost" && (
        <Overlay onClose={() => setModal(null)}>
          <ModalTitle>Add {L.cost}</ModalTitle>
          <Fld label="Description"><input className="input" placeholder="e.g. Timber flooring" value={newCost.description} onChange={e => setNewCost(p => ({ ...p, description: e.target.value }))} /></Fld>
          <Fld label="Amount (£)"><input className="input" type="number" placeholder="0.00" value={newCost.amount} onChange={e => setNewCost(p => ({ ...p, amount: e.target.value }))} /></Fld>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Fld label="Date"><input className="input" type="date" value={newCost.date} onChange={e => setNewCost(p => ({ ...p, date: e.target.value }))} /></Fld>
            <Fld label="Category"><select className="input" value={newCost.category} onChange={e => setNewCost(p => ({ ...p, category: e.target.value }))}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></Fld>
          </div>
          <Btns onCancel={() => setModal(null)} onConfirm={addCost} label={`Add ${L.cost}`} />
        </Overlay>
      )}
      {modal === "addGenCost" && (
        <Overlay onClose={() => setModal(null)}>
          <ModalTitle sub={`Tools & shared expenses — ${selectedProp?.name}`}>Add {L.generalCosts}</ModalTitle>
          <Fld label="Description"><input className="input" placeholder="e.g. Drill set, masking tape" value={newGenCost.description} onChange={e => setNewGenCost(p => ({ ...p, description: e.target.value }))} /></Fld>
          <Fld label="Amount (£)"><input className="input" type="number" placeholder="0.00" value={newGenCost.amount} onChange={e => setNewGenCost(p => ({ ...p, amount: e.target.value }))} /></Fld>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Fld label="Date"><input className="input" type="date" value={newGenCost.date} onChange={e => setNewGenCost(p => ({ ...p, date: e.target.value }))} /></Fld>
            <Fld label="Category"><select className="input" value={newGenCost.category} onChange={e => setNewGenCost(p => ({ ...p, category: e.target.value }))}>{GEN_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></Fld>
          </div>
          <Btns onCancel={() => setModal(null)} onConfirm={addGenCost} label="Add Cost" />
        </Overlay>
      )}
      {modal === "addTodo" && (
        <Overlay onClose={() => setModal(null)}>
          <ModalTitle>Add {L.task}</ModalTitle>
          <Fld label={L.task}><input className="input" placeholder="e.g. Install skirting boards" value={newTodo.task} onChange={e => setNewTodo(p => ({ ...p, task: e.target.value }))} /></Fld>
          <Fld label={`Estimated ${L.cost} (£)`}><input className="input" type="number" placeholder="0.00" value={newTodo.estimatedCost} onChange={e => setNewTodo(p => ({ ...p, estimatedCost: e.target.value }))} /></Fld>
          <Fld label="Reference URL (optional)"><input className="input" type="url" placeholder="https://..." value={newTodo.url} onChange={e => setNewTodo(p => ({ ...p, url: e.target.value }))} /></Fld>
          <Btns onCancel={() => setModal(null)} onConfirm={addTodo} label={`Add ${L.task}`} />
        </Overlay>
      )}
      {modal === "addNote" && (
        <Overlay onClose={() => setModal(null)}>
          <ModalTitle>Add Idea / Note</ModalTitle>
          <Fld label="Your Idea"><textarea className="input" placeholder="e.g. Herringbone tiles, warm tones, open shelving..." value={newNote.text} onChange={e => setNewNote(p => ({ ...p, text: e.target.value }))} /></Fld>
          <Fld label="Label (optional)"><input className="input" placeholder="e.g. Flooring, Colour scheme" value={newNote.caption} onChange={e => setNewNote(p => ({ ...p, caption: e.target.value }))} /></Fld>
          <Btns onCancel={() => setModal(null)} onConfirm={addBoardNote} label="Add to Board" />
        </Overlay>
      )}

      {/* Switch user */}
      {modal === "switchUser" && (
        <Overlay onClose={() => setModal(null)}>
          <ModalTitle>Switch User</ModalTitle>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 }}>
            {users.map(u => (
              <button key={u.id} onClick={() => { setCurrentUser(u); setModal(null); }}
                style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 14px", background: currentUser.id === u.id ? "rgba(59,130,246,.15)" : "#0F172A", border: `1px solid ${currentUser.id === u.id ? "#3B82F6" : "#334155"}`, borderRadius: 10, cursor: "pointer", transition: "all .15s" }}>
                <Avatar name={u.name} users={users} size={32} />
                <span style={{ fontSize: 15, color: "#F1F5F9", fontWeight: currentUser.id === u.id ? 700 : 400 }}>{u.name}</span>
                {currentUser.id === u.id && <span style={{ marginLeft: "auto", color: "#3B82F6", fontSize: 12, fontWeight: 700 }}>Active</span>}
              </button>
            ))}
          </div>
          <button className="btn-ghost-light" style={{ width: "100%" }} onClick={() => setModal(null)}>Close</button>
        </Overlay>
      )}

      {/* Manage users */}
      {modal === "manageUsers" && (
        <Overlay onClose={() => setModal(null)}>
          <ModalTitle>Manage Users</ModalTitle>
          <div style={{ marginBottom: 18 }}>
            {users.map(u => (
              <div key={u.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: "1px solid #1E293B" }}>
                <Avatar name={u.name} users={users} size={28} />
                <span style={{ flex: 1, color: "#CBD5E1", fontSize: 14 }}>{u.name}</span>
                {users.length > 1 && <button className="btn-icon-del" onClick={() => deleteUser(u.id)}>✕</button>}
              </div>
            ))}
          </div>
          <Fld label="New User Name">
            <div style={{ display: "flex", gap: 8 }}>
              <input className="input" placeholder="e.g. Jordan" value={newUser.name} onChange={e => setNewUser({ name: e.target.value })} onKeyDown={e => { if (e.key === "Enter") addUser(); }} />
              <button className="btn-primary" style={{ whiteSpace: "nowrap" }} onClick={addUser}>Add</button>
            </div>
          </Fld>
          <button className="btn-ghost-light" style={{ width: "100%", marginTop: 4 }} onClick={() => setModal(null)}>Done</button>
        </Overlay>
      )}

      {/* Rename labels */}
      {modal === "renameLabels" && (
        <Overlay onClose={() => setModal(null)}>
          <div className="mbox-wide" style={{ maxWidth: 560 }}>
            <ModalTitle sub="Change any label throughout the app">Rename Labels</ModalTitle>
            <div style={{ maxHeight: "55vh", overflowY: "auto", paddingRight: 4 }}>
              {(Object.keys(DEFAULT_LABELS) as (keyof Labels)[]).map(key => (
                <div key={key} className="rename-row">
                  <span className="rename-key">{DEFAULT_LABELS[key]}</span>
                  <input className="input" style={{ fontSize: 13, padding: "8px 12px" }} value={editLabels[key]} onChange={e => setEditLabels(prev => ({ ...prev, [key]: e.target.value }))} />
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "space-between", marginTop: 20 }}>
              <button className="btn-ghost-light" onClick={() => { setEditLabels(DEFAULT_LABELS); }}>Reset to defaults</button>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="btn-ghost-light" onClick={() => setModal(null)}>Cancel</button>
                <button className="btn-primary" onClick={saveLabels}>Save Labels</button>
              </div>
            </div>
          </div>
        </Overlay>
      )}

      {/* Confirm delete */}
      {confirmDelete && (
        <Overlay onClose={() => setConfirmDelete(null)}>
          <ModalTitle>Delete {confirmDelete.type === "property" ? L.property : L.project}?</ModalTitle>
          <p style={{ fontSize: 14, color: "#64748B", marginBottom: 24 }}>
            Are you sure you want to delete <b style={{ color: "#CBD5E1" }}>"{confirmDelete.label}"</b>? This cannot be undone.
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <button className="btn-ghost-light" onClick={() => setConfirmDelete(null)}>Cancel</button>
            <button className="btn-danger" onClick={() => confirmDelete.type === "property" ? deleteProperty(confirmDelete.id) : deleteProject(confirmDelete.id)}>Yes, Delete</button>
          </div>
        </Overlay>
      )}
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function Empty({ icon, text }: { icon: string; text: string }) {
  return (
    <div style={{ textAlign: "center", padding: "40px 0" }}>
      <p style={{ fontSize: 30 }}>{icon}</p>
      <p style={{ fontFamily: "Inter, sans-serif", marginTop: 10, fontSize: 14, color: "#475569" }}>{text}</p>
    </div>
  );
}
function ModalTitle({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div style={{ marginBottom: 22 }}>
      <p style={{ fontSize: 19, fontWeight: 700, color: "#F1F5F9" }}>{children}</p>
      {sub && <p style={{ fontSize: 13, color: "#475569", marginTop: 4 }}>{sub}</p>}
    </div>
  );
}
function Fld({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: "#475569", letterSpacing: 1.4, textTransform: "uppercase", display: "block", marginBottom: 6, fontWeight: 700 }}>{label}</label>
      {children}
    </div>
  );
}
function Overlay({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="mbox" onClick={e => e.stopPropagation()}>{children}</div>
    </div>
  );
}
function Btns({ onCancel, onConfirm, label }: { onCancel: () => void; onConfirm: () => void; label: string }) {
  return (
    <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 10 }}>
      <button className="btn-ghost-light" onClick={onCancel}>Cancel</button>
      <button className="btn-primary" onClick={onConfirm}>{label}</button>
    </div>
  );
}
