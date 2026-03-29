import { useState, useEffect, useCallback } from "react";

// ─── Crypto helpers (SHA-256 via Web Crypto) ───────────────────────────────
async function hashPassword(pw) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pw));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
}

// ─── Initial seed data ─────────────────────────────────────────────────────
const SEED_USERS = [
  { id: "u1", username: "admin", passwordHash: "", role: "admin", name: "Admin User" },
  { id: "u2", username: "staff", passwordHash: "", role: "staff", name: "Staff Member" },
];
const SEED_MENU_ITEMS = [
  { id: "m1", name: "Masala Dosa", price: 80, category: "breakfast" },
  { id: "m2", name: "Idli Sambar", price: 60, category: "breakfast" },
  { id: "m3", name: "Chicken Biryani", price: 220, category: "lunch" },
  { id: "m4", name: "Paneer Butter Masala", price: 180, category: "lunch" },
  { id: "m5", name: "Tandoori Chicken", price: 260, category: "dinner" },
  { id: "m6", name: "Dal Makhani", price: 150, category: "dinner" },
  { id: "m7", name: "Mango Lassi", price: 70, category: "beverages" },
  { id: "m8", name: "Filter Coffee", price: 40, category: "beverages" },
];
// Seed is generated fresh at runtime so dates always match today
const makeSeedMenu = () => SEED_MENU_ITEMS.map(m => ({ ...m, date: today() }));

// ─── Storage helpers ───────────────────────────────────────────────────────
const DB = {
  get: (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

// ─── Utility ───────────────────────────────────────────────────────────────
const TAX_RATE = 0.05;
const fmt = n => `₹${Number(n).toFixed(2)}`;
const uid = () => Math.random().toString(36).slice(2, 10);
const today = () => new Date().toISOString().split("T")[0];
const now = () => new Date().toLocaleString("en-IN");
const CATS = ["breakfast", "lunch", "dinner", "beverages"];
const CAT_ICONS = { breakfast: "🌅", lunch: "☀️", dinner: "🌙", beverages: "🥤" };
const CAT_COLORS = { breakfast: "#f59e0b", lunch: "#10b981", dinner: "#6366f1", beverages: "#ec4899" };

// ─── Icons (inline SVG) ────────────────────────────────────────────────────
const Icon = ({ name, size = 18 }) => {
  const icons = {
    dashboard: <path d="M3 3h8v8H3zm10 0h8v8h-8zM3 13h8v8H3zm10 5h2v-2h-2zm0-4h2v-2h-2zm4 0h2v-2h-2zm0 4h2v-2h-2z"/>,
    menu: <path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none"/>,
    billing: <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>,
    report: <path d="M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>,
    logout: <path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>,
    plus: <path d="M12 4v16m-8-8h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none"/>,
    edit: <path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>,
    trash: <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>,
    print: <path d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>,
    search: <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round"/>,
    hotel: <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z M9 22V12h6v10" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>,
    users: <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2 M23 21v-2a4 4 0 00-3-3.87 M16 3.13a4 4 0 010 7.75 M9 7a4 4 0 100 8 4 4 0 000-8z" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>,
    check: <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round"/>,
    x: <path d="M6 18L18 6M6 6l12 12" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round"/>,
    cart: <path d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>,
    eye: <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" style={{flexShrink:0}}>
      {icons[name]}
    </svg>
  );
};

// ─── Modal ─────────────────────────────────────────────────────────────────
function Modal({ title, onClose, children }) {
  return (
    <div style={{ position:"fixed",inset:0,background:"rgba(10,10,20,0.7)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:16,backdropFilter:"blur(4px)" }}>
      <div style={{ background:"var(--card)",border:"1px solid var(--border)",borderRadius:16,width:"100%",maxWidth:520,maxHeight:"90vh",overflow:"auto",boxShadow:"0 24px 64px rgba(0,0,0,0.5)" }}>
        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",padding:"20px 24px",borderBottom:"1px solid var(--border)" }}>
          <h3 style={{ margin:0,fontSize:18,fontFamily:"'Playfair Display',serif",color:"var(--text)" }}>{title}</h3>
          <button onClick={onClose} style={{ background:"var(--surface)",border:"1px solid var(--border)",borderRadius:8,width:32,height:32,cursor:"pointer",color:"var(--text-muted)",display:"flex",alignItems:"center",justifyContent:"center" }}><Icon name="x" size={16}/></button>
        </div>
        <div style={{ padding:24 }}>{children}</div>
      </div>
    </div>
  );
}

// ─── Input & Button components ─────────────────────────────────────────────
const Input = ({ label, ...props }) => (
  <div style={{ marginBottom:16 }}>
    {label && <label style={{ display:"block",marginBottom:6,fontSize:13,color:"var(--text-muted)",fontWeight:500,letterSpacing:"0.05em",textTransform:"uppercase" }}>{label}</label>}
    <input {...props} style={{ width:"100%",background:"var(--surface)",border:"1px solid var(--border)",borderRadius:8,padding:"10px 14px",color:"var(--text)",fontSize:14,outline:"none",boxSizing:"border-box",...props.style }}/>
  </div>
);
const Select = ({ label, children, ...props }) => (
  <div style={{ marginBottom:16 }}>
    {label && <label style={{ display:"block",marginBottom:6,fontSize:13,color:"var(--text-muted)",fontWeight:500,letterSpacing:"0.05em",textTransform:"uppercase" }}>{label}</label>}
    <select {...props} style={{ width:"100%",background:"var(--surface)",border:"1px solid var(--border)",borderRadius:8,padding:"10px 14px",color:"var(--text)",fontSize:14,outline:"none",boxSizing:"border-box" }}>{children}</select>
  </div>
);
const Btn = ({ variant="primary", children, ...props }) => {
  const styles = {
    primary: { background:"var(--accent)",color:"#fff",border:"none" },
    secondary: { background:"var(--surface)",color:"var(--text)",border:"1px solid var(--border)" },
    danger: { background:"#ef4444",color:"#fff",border:"none" },
    ghost: { background:"transparent",color:"var(--accent)",border:"1px solid var(--accent)" },
  };
  return <button {...props} style={{ ...styles[variant],borderRadius:8,padding:"9px 18px",cursor:"pointer",fontSize:14,fontWeight:600,display:"inline-flex",alignItems:"center",gap:6,transition:"opacity 0.15s",...props.style }}>{children}</button>;
};

// ─── Toast ─────────────────────────────────────────────────────────────────
function Toast({ message, type, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 2800); return () => clearTimeout(t); }, [onDone]);
  const bg = type === "success" ? "#10b981" : type === "error" ? "#ef4444" : "#6366f1";
  return (
    <div style={{ position:"fixed",bottom:24,right:24,zIndex:2000,background:bg,color:"#fff",padding:"12px 20px",borderRadius:12,fontWeight:500,fontSize:14,boxShadow:"0 8px 24px rgba(0,0,0,0.3)",animation:"slideUp 0.3s ease" }}>
      {message}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════════════════════════════════════════
export default function HotelBillingSystem() {
  const [session, setSession] = useState(null);
  const [page, setPage] = useState("dashboard");
  const [users, setUsers] = useState([]);
  const [menu, setMenu] = useState([]);
  const [bills, setBills] = useState([]);
  const [toast, setToast] = useState(null);
  const [ready, setReady] = useState(false);

  const showToast = useCallback((msg, type="success") => setToast({ msg, type }), []);

  // Initialize DB on mount
  useEffect(() => {
    (async () => {
      let u = DB.get("hbs_users", null);
      if (!u) {
        const hash1 = await hashPassword("admin123");
        const hash2 = await hashPassword("staff123");
        u = [
          { ...SEED_USERS[0], passwordHash: hash1 },
          { ...SEED_USERS[1], passwordHash: hash2 },
        ];
        DB.set("hbs_users", u);
      }
      setUsers(u);
      const m = DB.get("hbs_menu", null) ?? makeSeedMenu();
      DB.set("hbs_menu", m);
      setMenu(m);
      const b = DB.get("hbs_bills", []);
      setBills(b);
      const s = DB.get("hbs_session", null);
      if (s) setSession(s);
      setReady(true);
    })();
  }, []);

  const persistMenu = m => { setMenu(m); DB.set("hbs_menu", m); };
  const persistBills = b => { setBills(b); DB.set("hbs_bills", b); };
  const persistUsers = u => { setUsers(u); DB.set("hbs_users", u); };

  const handleLogin = async (username, password) => {
    const hash = await hashPassword(password);
    const user = users.find(u => u.username === username && u.passwordHash === hash);
    if (!user) return false;
    const s = { ...user, loginTime: new Date().toISOString() };
    setSession(s);
    DB.set("hbs_session", s);
    setPage("dashboard");
    return true;
  };

  const handleLogout = () => {
    setSession(null);
    DB.set("hbs_session", null);
    setPage("dashboard");
  };

  if (!ready) return <div style={{ background:"#0a0a14",height:"100vh",display:"flex",alignItems:"center",justifyContent:"center",color:"#c9a96e",fontFamily:"'Playfair Display',serif",fontSize:24 }}>Loading…</div>;
  if (!session) return <LoginPage onLogin={handleLogin} />;

  const props = { session, menu, bills, users, persistMenu, persistBills, persistUsers, showToast, setPage };

  return (
    <>
      <style>{CSS}</style>
      {toast && <Toast message={toast.msg} type={toast.type} onDone={() => setToast(null)}/>}
      <div style={{ display:"flex",height:"100vh",background:"var(--bg)",color:"var(--text)",fontFamily:"'DM Sans',sans-serif",overflow:"hidden" }}>
        <Sidebar page={page} setPage={setPage} session={session} onLogout={handleLogout}/>
        <main style={{ flex:1,overflow:"auto",padding:32 }}>
          {page === "dashboard"  && <Dashboard {...props}/>}
          {page === "menu"       && <MenuPage {...props}/>}
          {page === "billing"    && <BillingPage {...props}/>}
          {page === "reports"    && <ReportsPage {...props}/>}
          {page === "history"    && <HistoryPage {...props}/>}
          {session.role==="admin" && page === "users" && <UsersPage {...props}/>}
        </main>
      </div>
    </>
  );
}

// ─── CSS ───────────────────────────────────────────────────────────────────
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=DM+Sans:wght@300;400;500;600&display=swap');
  :root {
    --bg: #0d0d1a;
    --card: #131325;
    --surface: #1a1a30;
    --border: #2a2a45;
    --text: #e8e8f0;
    --text-muted: #6b6b8a;
    --accent: #c9a96e;
    --accent2: #8b5cf6;
    --sidebar-w: 220px;
  }
  * { box-sizing: border-box; }
  body { margin: 0; }
  ::-webkit-scrollbar { width: 6px; }
  ::-webkit-scrollbar-track { background: var(--surface); }
  ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 3px; }
  input, select, button { font-family: inherit; }
  @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
  .page-enter { animation: fadeIn 0.3s ease; }
  .stat-card { background: var(--card); border: 1px solid var(--border); border-radius: 14px; padding: 20px; transition: transform 0.2s, border-color 0.2s; }
  .stat-card:hover { transform: translateY(-2px); border-color: var(--accent); }
  .menu-card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 16px; transition: all 0.2s; }
  .menu-card:hover { border-color: var(--accent); background: var(--surface); }
  .nav-item { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-radius: 10px; cursor: pointer; color: var(--text-muted); font-size: 14px; font-weight: 500; transition: all 0.2s; border: none; background: transparent; width: 100%; text-align: left; }
  .nav-item:hover { background: var(--surface); color: var(--text); }
  .nav-item.active { background: rgba(201,169,110,0.12); color: var(--accent); }
  .badge { display: inline-flex; align-items: center; padding: 3px 10px; border-radius: 20px; font-size: 12px; font-weight: 600; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; padding: 10px 14px; font-size: 12px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid var(--border); }
  td { padding: 12px 14px; font-size: 14px; color: var(--text); border-bottom: 1px solid var(--border); }
  tr:last-child td { border-bottom: none; }
  tr:hover td { background: var(--surface); }
  @media print { .no-print { display: none !important; } .print-area { padding: 0; } }
`;

// ─── Login Page ────────────────────────────────────────────────────────────
function LoginPage({ onLogin }) {
  const [un, setUn] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!un || !pw) { setErr("Please fill all fields"); return; }
    setLoading(true); setErr("");
    const ok = await onLogin(un.trim(), pw);
    if (!ok) { setErr("Invalid username or password"); }
    setLoading(false);
  };

  return (
    <>
      <style>{CSS}</style>
      <div style={{ minHeight:"100vh",background:"var(--bg)",display:"flex",alignItems:"center",justifyContent:"center",padding:24,fontFamily:"'DM Sans',sans-serif" }}>
        <div style={{ width:"100%",maxWidth:400 }}>
          <div style={{ textAlign:"center",marginBottom:40 }}>
            <div style={{ width:72,height:72,background:"linear-gradient(135deg,#c9a96e,#a07850)",borderRadius:20,margin:"0 auto 16px",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 8px 32px rgba(201,169,110,0.3)" }}>
              <Icon name="hotel" size={36}/>
            </div>
            <h1 style={{ margin:0,fontFamily:"'Playfair Display',serif",fontSize:30,color:"var(--accent)",letterSpacing:"0.02em" }}>Grand Billing</h1>
            <p style={{ margin:"6px 0 0",color:"var(--text-muted)",fontSize:14 }}>Hotel Management System</p>
          </div>
          <div style={{ background:"var(--card)",border:"1px solid var(--border)",borderRadius:20,padding:32 }}>
            <h2 style={{ margin:"0 0 24px",fontFamily:"'Playfair Display',serif",fontSize:22,color:"var(--text)" }}>Sign In</h2>
            <Input label="Username" value={un} onChange={e=>setUn(e.target.value)} placeholder="admin or staff" onKeyDown={e=>e.key==="Enter"&&submit()}/>
            <Input label="Password" type="password" value={pw} onChange={e=>setPw(e.target.value)} placeholder="••••••••" onKeyDown={e=>e.key==="Enter"&&submit()}/>
            {err && <p style={{ color:"#ef4444",fontSize:13,margin:"-8px 0 12px" }}>{err}</p>}
            <Btn style={{ width:"100%",justifyContent:"center",padding:"12px" }} onClick={submit} disabled={loading}>{loading?"Signing in…":"Sign In"}</Btn>
            <div style={{ marginTop:20,padding:16,background:"var(--surface)",borderRadius:10,fontSize:12,color:"var(--text-muted)",lineHeight:1.7 }}>
              <strong style={{color:"var(--text)"}}>Demo credentials:</strong><br/>
              Admin → admin / admin123<br/>
              Staff → staff / staff123
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// ─── Sidebar ───────────────────────────────────────────────────────────────
function Sidebar({ page, setPage, session, onLogout }) {
  const nav = [
    { id:"dashboard", label:"Dashboard", icon:"dashboard" },
    { id:"menu", label:"Daily Menu", icon:"menu" },
    { id:"billing", label:"New Bill", icon:"billing" },
    { id:"reports", label:"Reports", icon:"report" },
    { id:"history", label:"Bill History", icon:"eye" },
    ...(session.role==="admin"?[{ id:"users", label:"Users", icon:"users" }]:[]),
  ];
  return (
    <div style={{ width:"var(--sidebar-w)",background:"var(--card)",borderRight:"1px solid var(--border)",display:"flex",flexDirection:"column",padding:16,flexShrink:0 }}>
      <div style={{ display:"flex",alignItems:"center",gap:10,padding:"8px 6px 20px",borderBottom:"1px solid var(--border)",marginBottom:12 }}>
        <div style={{ width:36,height:36,background:"linear-gradient(135deg,#c9a96e,#a07850)",borderRadius:10,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
          <Icon name="hotel" size={18}/>
        </div>
        <div>
          <div style={{ fontSize:14,fontWeight:700,color:"var(--accent)",fontFamily:"'Playfair Display',serif",lineHeight:1 }}>Grand</div>
          <div style={{ fontSize:11,color:"var(--text-muted)" }}>Billing System</div>
        </div>
      </div>
      <nav style={{ flex:1,display:"flex",flexDirection:"column",gap:4 }}>
        {nav.map(n => (
          <button key={n.id} className={`nav-item${page===n.id?" active":""}`} onClick={()=>setPage(n.id)}>
            <Icon name={n.icon} size={16}/>{n.label}
          </button>
        ))}
      </nav>
      <div style={{ borderTop:"1px solid var(--border)",paddingTop:16 }}>
        <div style={{ padding:"8px 14px",marginBottom:8 }}>
          <div style={{ fontSize:13,fontWeight:600,color:"var(--text)" }}>{session.name}</div>
          <div style={{ fontSize:11,color:"var(--text-muted)",marginTop:2 }}>
            <span className="badge" style={{ background:"rgba(201,169,110,0.12)",color:"var(--accent)",padding:"2px 8px" }}>{session.role}</span>
          </div>
        </div>
        <button className="nav-item" onClick={onLogout} style={{ color:"#ef4444" }}>
          <Icon name="logout" size={16}/>Logout
        </button>
      </div>
    </div>
  );
}

// ─── Dashboard ─────────────────────────────────────────────────────────────
function Dashboard({ bills, menu, session, setPage }) {
  const todayBills = bills.filter(b => b.date === today());
  const todaySales = todayBills.reduce((s,b)=>s+b.total,0);
  const todayMenu = menu.filter(m=>m.date===today());
  const monthBills = bills.filter(b=>b.date.startsWith(new Date().toISOString().slice(0,7)));
  const monthSales = monthBills.reduce((s,b)=>s+b.total,0);
  const recentBills = [...bills].sort((a,b)=>b.createdAt-a.createdAt).slice(0,5);

  const stats = [
    { label:"Today's Sales", value:fmt(todaySales), sub:`${todayBills.length} bills`, color:"#c9a96e" },
    { label:"Menu Items Today", value:todayMenu.length, sub:"active items", color:"#10b981" },
    { label:"Monthly Revenue", value:fmt(monthSales), sub:`${monthBills.length} bills`, color:"#8b5cf6" },
    { label:"Total Bills", value:bills.length, sub:"all time", color:"#ec4899" },
  ];

  return (
    <div className="page-enter">
      <div style={{ marginBottom:28 }}>
        <h1 style={{ margin:0,fontFamily:"'Playfair Display',serif",fontSize:28,color:"var(--text)" }}>Good {greet()}, {session.name.split(" ")[0]}!</h1>
        <p style={{ margin:"4px 0 0",color:"var(--text-muted)",fontSize:14 }}>{new Date().toLocaleDateString("en-IN",{weekday:"long",year:"numeric",month:"long",day:"numeric"})}</p>
      </div>
      <div style={{ display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:16,marginBottom:28 }}>
        {stats.map(s=>(
          <div key={s.label} className="stat-card">
            <div style={{ fontSize:13,color:"var(--text-muted)",marginBottom:8,fontWeight:500 }}>{s.label}</div>
            <div style={{ fontSize:26,fontWeight:700,color:s.color,fontFamily:"'Playfair Display',serif" }}>{s.value}</div>
            <div style={{ fontSize:12,color:"var(--text-muted)",marginTop:4 }}>{s.sub}</div>
          </div>
        ))}
      </div>
      <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:20 }}>
        <div style={{ background:"var(--card)",border:"1px solid var(--border)",borderRadius:14,padding:20 }}>
          <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16 }}>
            <h3 style={{ margin:0,fontFamily:"'Playfair Display',serif",fontSize:17 }}>Recent Bills</h3>
            <button onClick={()=>setPage("history")} style={{ background:"none",border:"none",color:"var(--accent)",cursor:"pointer",fontSize:13 }}>View all →</button>
          </div>
          {recentBills.length===0?<p style={{color:"var(--text-muted)",fontSize:14}}>No bills yet.</p>:(
            <table><thead><tr><th>Bill #</th><th>Items</th><th>Total</th></tr></thead><tbody>
              {recentBills.map(b=>(
                <tr key={b.id}><td style={{color:"var(--accent)",fontWeight:600}}>{b.billNo}</td><td>{b.items.length} items</td><td style={{fontWeight:600}}>{fmt(b.total)}</td></tr>
              ))}
            </tbody></table>
          )}
        </div>
        <div style={{ background:"var(--card)",border:"1px solid var(--border)",borderRadius:14,padding:20 }}>
          <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16 }}>
            <h3 style={{ margin:0,fontFamily:"'Playfair Display',serif",fontSize:17 }}>Today's Menu</h3>
            <button onClick={()=>setPage("menu")} style={{ background:"none",border:"none",color:"var(--accent)",cursor:"pointer",fontSize:13 }}>Manage →</button>
          </div>
          {CATS.map(cat=>{
            const items = todayMenu.filter(m=>m.category===cat);
            if(!items.length) return null;
            return (
              <div key={cat} style={{ marginBottom:12 }}>
                <div style={{ fontSize:12,fontWeight:600,color:CAT_COLORS[cat],textTransform:"uppercase",letterSpacing:"0.05em",marginBottom:6 }}>{CAT_ICONS[cat]} {cat}</div>
                {items.slice(0,2).map(m=>(
                  <div key={m.id} style={{ display:"flex",justifyContent:"space-between",fontSize:13,color:"var(--text-muted)",padding:"3px 0" }}>
                    <span>{m.name}</span><span style={{color:"var(--accent)"}}>{fmt(m.price)}</span>
                  </div>
                ))}
                {items.length>2&&<div style={{fontSize:12,color:"var(--text-muted)"}}>+{items.length-2} more</div>}
              </div>
            );
          })}
          {todayMenu.length===0&&<p style={{color:"var(--text-muted)",fontSize:14}}>No menu items for today.</p>}
        </div>
      </div>
    </div>
  );
}
function greet(){ const h=new Date().getHours(); return h<12?"Morning":h<17?"Afternoon":"Evening"; }

// ─── Menu Management ───────────────────────────────────────────────────────
function MenuPage({ menu, persistMenu, session, showToast }) {
  const [selDate, setSelDate] = useState(today());
  const [modal, setModal] = useState(null); // null | 'add' | {item}
  const [form, setForm] = useState({ name:"",price:"",category:"breakfast" });
  const [search, setSearch] = useState("");

  const dateMenu = menu.filter(m=>m.date===selDate && m.name.toLowerCase().includes(search.toLowerCase()));
  const grouped = CATS.reduce((a,c)=>({ ...a,[c]:dateMenu.filter(m=>m.category===c) }),{});

  const openAdd = () => { setForm({ name:"",price:"",category:"breakfast" }); setModal("add"); };
  const openEdit = item => { setForm({ name:item.name,price:item.price,category:item.category }); setModal(item); };

  const save = () => {
    if(!form.name.trim()||!form.price) { showToast("Fill all fields","error"); return; }
    const price = parseFloat(form.price);
    if(isNaN(price)||price<=0) { showToast("Invalid price","error"); return; }
    if(modal==="add") {
      persistMenu([...menu,{ id:uid(),name:form.name.trim(),price,category:form.category,date:selDate }]);
      showToast("Item added!");
    } else {
      persistMenu(menu.map(m=>m.id===modal.id?{...m,...form,price}:m));
      showToast("Item updated!");
    }
    setModal(null);
  };

  const del = id => { persistMenu(menu.filter(m=>m.id!==id)); showToast("Item removed","error"); };

  const copyYesterday = () => {
    const yest = new Date(selDate); yest.setDate(yest.getDate()-1);
    const yd = yest.toISOString().split("T")[0];
    const src = menu.filter(m=>m.date===yd);
    if(!src.length){ showToast("No menu found for yesterday","error"); return; }
    const copies = src.map(m=>({...m,id:uid(),date:selDate}));
    persistMenu([...menu,...copies]);
    showToast(`Copied ${copies.length} items from yesterday!`);
  };

  return (
    <div className="page-enter">
      {modal && (
        <Modal title={modal==="add"?"Add Menu Item":"Edit Menu Item"} onClose={()=>setModal(null)}>
          <Input label="Item Name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="e.g. Chicken Biryani"/>
          <Input label="Price (₹)" type="number" value={form.price} onChange={e=>setForm({...form,price:e.target.value})} placeholder="0.00"/>
          <Select label="Category" value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>
            {CATS.map(c=><option key={c} value={c}>{CAT_ICONS[c]} {c.charAt(0).toUpperCase()+c.slice(1)}</option>)}
          </Select>
          <div style={{ display:"flex",gap:10,justifyContent:"flex-end",marginTop:8 }}>
            <Btn variant="secondary" onClick={()=>setModal(null)}>Cancel</Btn>
            <Btn onClick={save}><Icon name="check" size={14}/>Save</Btn>
          </div>
        </Modal>
      )}
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:24 }}>
        <div>
          <h1 style={{ margin:0,fontFamily:"'Playfair Display',serif",fontSize:26 }}>Daily Menu</h1>
          <p style={{ margin:"4px 0 0",color:"var(--text-muted)",fontSize:14 }}>Manage menu items by date</p>
        </div>
        {session.role==="admin" && (
          <div style={{ display:"flex",gap:10 }}>
            <Btn variant="ghost" onClick={copyYesterday}>Copy Yesterday</Btn>
            <Btn onClick={openAdd}><Icon name="plus" size={14}/>Add Item</Btn>
          </div>
        )}
      </div>
      <div style={{ display:"flex",gap:12,marginBottom:24,alignItems:"center" }}>
        <input type="date" value={selDate} onChange={e=>setSelDate(e.target.value)} style={{ background:"var(--card)",border:"1px solid var(--border)",borderRadius:8,padding:"8px 14px",color:"var(--text)",fontSize:14,outline:"none" }}/>
        <div style={{ flex:1,position:"relative" }}>
          <div style={{ position:"absolute",left:12,top:"50%",transform:"translateY(-50%)",color:"var(--text-muted)" }}><Icon name="search" size={15}/></div>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search menu items…" style={{ width:"100%",background:"var(--card)",border:"1px solid var(--border)",borderRadius:8,padding:"8px 14px 8px 36px",color:"var(--text)",fontSize:14,outline:"none",boxSizing:"border-box" }}/>
        </div>
        <span style={{ color:"var(--text-muted)",fontSize:13 }}>{dateMenu.length} items</span>
      </div>
      {CATS.map(cat=>{
        const items = grouped[cat];
        if(!items?.length) return null;
        return (
          <div key={cat} style={{ marginBottom:24 }}>
            <div style={{ display:"flex",alignItems:"center",gap:8,marginBottom:12 }}>
              <span style={{ fontSize:18 }}>{CAT_ICONS[cat]}</span>
              <span style={{ fontWeight:600,fontSize:15,color:CAT_COLORS[cat],textTransform:"uppercase",letterSpacing:"0.08em" }}>{cat}</span>
              <span className="badge" style={{ background:`${CAT_COLORS[cat]}20`,color:CAT_COLORS[cat] }}>{items.length}</span>
            </div>
            <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))",gap:12 }}>
              {items.map(item=>(
                <div key={item.id} className="menu-card">
                  <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start" }}>
                    <div>
                      <div style={{ fontWeight:600,fontSize:15,color:"var(--text)",marginBottom:4 }}>{item.name}</div>
                      <div style={{ fontSize:18,color:"var(--accent)",fontWeight:700,fontFamily:"'Playfair Display',serif" }}>{fmt(item.price)}</div>
                    </div>
                    {session.role==="admin" && (
                      <div style={{ display:"flex",gap:6 }}>
                        <button onClick={()=>openEdit(item)} style={{ background:"var(--surface)",border:"1px solid var(--border)",borderRadius:6,width:30,height:30,cursor:"pointer",color:"var(--text-muted)",display:"flex",alignItems:"center",justifyContent:"center" }}><Icon name="edit" size={13}/></button>
                        <button onClick={()=>del(item.id)} style={{ background:"rgba(239,68,68,0.1)",border:"1px solid rgba(239,68,68,0.2)",borderRadius:6,width:30,height:30,cursor:"pointer",color:"#ef4444",display:"flex",alignItems:"center",justifyContent:"center" }}><Icon name="trash" size={13}/></button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
      {dateMenu.length===0&&<div style={{ textAlign:"center",padding:60,color:"var(--text-muted)" }}>No menu items for this date.{session.role==="admin"&&<><br/><Btn style={{marginTop:16}} onClick={openAdd}><Icon name="plus" size={14}/>Add First Item</Btn></>}</div>}
    </div>
  );
}

// ─── Billing ───────────────────────────────────────────────────────────────
function BillingPage({ menu, bills, persistBills, session, showToast }) {
  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [customer, setCustomer] = useState("");
  const [tableNo, setTableNo] = useState("");
  const [filterCat, setFilterCat] = useState("all");
  const [search, setSearch] = useState("");
  const [billModal, setBillModal] = useState(null);
  const [menuDate, setMenuDate] = useState(today());

  // Items for chosen date; if none found for that date, show all items as fallback
  const dateMenu = menu.filter(m => m.date === menuDate);
  const sourceMenu = dateMenu.length > 0 ? dateMenu : menu;
  const filtered = sourceMenu.filter(m =>
    (filterCat === "all" || m.category === filterCat) &&
    m.name.toLowerCase().includes(search.toLowerCase())
  );

  const addToCart = item => {
    setCart(c=>{
      const ex = c.find(x=>x.id===item.id);
      return ex?c.map(x=>x.id===item.id?{...x,qty:x.qty+1}:x):[...c,{...item,qty:1}];
    });
  };
  const updateQty = (id,delta) => {
    setCart(c=>c.map(x=>x.id===id?{...x,qty:Math.max(0,x.qty+delta)}:x).filter(x=>x.qty>0));
  };

  const subtotal = cart.reduce((s,x)=>s+x.price*x.qty,0);
  const discountAmt = subtotal*(discount/100);
  const taxable = subtotal-discountAmt;
  const tax = taxable*TAX_RATE;
  const total = taxable+tax;

  const billNo = bills.length===0?1001:Math.max(...bills.map(b=>parseInt(b.billNo.replace("B",""))))+1;

  const generateBill = () => {
    if(!cart.length){ showToast("Cart is empty","error"); return; }
    const bill = {
      id:uid(), billNo:`B${billNo}`, customer:customer||"Walk-in Guest",
      tableNo:tableNo||"—", items:[...cart], subtotal, discount:discountAmt,
      tax, total, date:today(), time:new Date().toLocaleTimeString("en-IN"),
      createdAt:Date.now(), generatedBy:session.name,
    };
    persistBills([...bills,bill]);
    setBillModal(bill);
    setCart([]); setDiscount(0); setCustomer(""); setTableNo("");
    showToast(`Bill ${bill.billNo} generated!`);
  };

  return (
    <div className="page-enter">
      {billModal&&<BillPreview bill={billModal} onClose={()=>setBillModal(null)}/>}
      <h1 style={{ margin:"0 0 20px",fontFamily:"'Playfair Display',serif",fontSize:26 }}>New Bill</h1>
      <div style={{ display:"grid",gridTemplateColumns:"1fr 360px",gap:20,height:"calc(100vh - 120px)" }}>
        {/* Left: Menu */}
        <div style={{ overflow:"auto" }}>
          <div style={{ display:"flex",gap:10,marginBottom:16,flexWrap:"wrap",alignItems:"center" }}>
            <input type="date" value={menuDate} onChange={e=>{ setMenuDate(e.target.value); setCart([]); }} style={{ background:"var(--card)",border:"1px solid var(--border)",borderRadius:8,padding:"7px 12px",color:"var(--text)",fontSize:13,outline:"none",flexShrink:0 }}/>
            <div style={{ flex:1,position:"relative",minWidth:140 }}>
              <div style={{ position:"absolute",left:10,top:"50%",transform:"translateY(-50%)",color:"var(--text-muted)" }}><Icon name="search" size={14}/></div>
              <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search…" style={{ width:"100%",background:"var(--card)",border:"1px solid var(--border)",borderRadius:8,padding:"7px 12px 7px 32px",color:"var(--text)",fontSize:13,outline:"none",boxSizing:"border-box" }}/>
            </div>
            {["all",...CATS].map(c=>(
              <button key={c} onClick={()=>setFilterCat(c)} style={{ padding:"7px 12px",borderRadius:8,border:"1px solid",cursor:"pointer",fontSize:12,fontWeight:500,background:filterCat===c?"var(--accent)":"var(--card)",color:filterCat===c?"#0d0d1a":"var(--text-muted)",borderColor:filterCat===c?"var(--accent)":"var(--border)",whiteSpace:"nowrap" }}>
                {c==="all"?"All":CAT_ICONS[c]+" "+c.charAt(0).toUpperCase()+c.slice(1)}
              </button>
            ))}
            {dateMenu.length===0&&menu.length>0&&<span style={{fontSize:12,color:"#f59e0b",whiteSpace:"nowrap"}}>⚠ Showing all items (no menu for this date)</span>}
          </div>
          {filtered.length===0?<p style={{color:"var(--text-muted)",padding:20}}>No items found. Try a different date or add menu items first.</p>:(
            <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(180px,1fr))",gap:10 }}>
              {filtered.map(item=>{
                const inCart = cart.find(x=>x.id===item.id);
                return (
                  <button
                    key={item.id}
                    onClick={() => addToCart(item)}
                    onMouseEnter={e => e.currentTarget.style.borderColor = "var(--accent)"}
                    onMouseLeave={e => e.currentTarget.style.borderColor = inCart ? "var(--accent)" : "var(--border)"}
                    style={{
                      cursor:"pointer",
                      border:`2px solid ${inCart?"var(--accent)":"var(--border)"}`,
                      background: inCart ? "rgba(201,169,110,0.08)" : "var(--card)",
                      borderRadius:12,
                      padding:14,
                      textAlign:"left",
                      width:"100%",
                      transition:"all 0.15s",
                      display:"block",
                      outline:"none",
                      fontFamily:"inherit",
                    }}
                  >
                    <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:6 }}>
                      <span style={{ fontSize:22 }}>{CAT_ICONS[item.category]}</span>
                      <span style={{ background:"var(--accent)",color:"#0d0d1a",borderRadius:"50%",width:22,height:22,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,fontWeight:700,flexShrink:0 }}>+</span>
                    </div>
                    <div style={{ fontWeight:600,fontSize:14,marginBottom:4,color:"var(--text)",lineHeight:1.3 }}>{item.name}</div>
                    <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center" }}>
                      <span style={{ color:"var(--accent)",fontWeight:700,fontSize:15 }}>{fmt(item.price)}</span>
                      {inCart && (
                        <span style={{ background:"var(--accent)",color:"#0d0d1a",borderRadius:20,padding:"2px 9px",fontSize:12,fontWeight:700 }}>
                          ×{inCart.qty}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        {/* Right: Cart */}
        <div style={{ background:"var(--card)",border:"1px solid var(--border)",borderRadius:16,display:"flex",flexDirection:"column",overflow:"hidden" }}>
          <div style={{ padding:"16px 20px",borderBottom:"1px solid var(--border)" }}>
            <h3 style={{ margin:0,fontFamily:"'Playfair Display',serif",fontSize:17 }}><Icon name="cart" size={16}/> Order Summary</h3>
          </div>
          <div style={{ padding:"12px 16px",borderBottom:"1px solid var(--border)",display:"grid",gap:8 }}>
            <input value={customer} onChange={e=>setCustomer(e.target.value)} placeholder="Customer name (optional)" style={{ background:"var(--surface)",border:"1px solid var(--border)",borderRadius:7,padding:"7px 12px",color:"var(--text)",fontSize:13,outline:"none",width:"100%",boxSizing:"border-box" }}/>
            <input value={tableNo} onChange={e=>setTableNo(e.target.value)} placeholder="Table number (optional)" style={{ background:"var(--surface)",border:"1px solid var(--border)",borderRadius:7,padding:"7px 12px",color:"var(--text)",fontSize:13,outline:"none",width:"100%",boxSizing:"border-box" }}/>
          </div>
          <div style={{ flex:1,overflow:"auto",padding:"8px 16px" }}>
            {cart.length===0?<p style={{ color:"var(--text-muted)",fontSize:13,textAlign:"center",marginTop:24 }}>Click menu items to add them</p>:
              cart.map(item=>(
                <div key={item.id} style={{ display:"flex",alignItems:"center",gap:8,padding:"8px 0",borderBottom:"1px solid var(--border)" }}>
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:13,fontWeight:500,color:"var(--text)" }}>{item.name}</div>
                    <div style={{ fontSize:12,color:"var(--text-muted)" }}>{fmt(item.price)} each</div>
                  </div>
                  <div style={{ display:"flex",alignItems:"center",gap:6 }}>
                    <button onClick={()=>updateQty(item.id,-1)} style={{ width:24,height:24,borderRadius:6,border:"1px solid var(--border)",background:"var(--surface)",color:"var(--text)",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,fontWeight:700,lineHeight:1 }}>−</button>
                    <span style={{ minWidth:20,textAlign:"center",fontSize:14,fontWeight:600 }}>{item.qty}</span>
                    <button onClick={()=>updateQty(item.id,1)} style={{ width:24,height:24,borderRadius:6,border:"1px solid var(--border)",background:"var(--surface)",color:"var(--text)",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,fontWeight:700,lineHeight:1 }}>+</button>
                  </div>
                  <div style={{ minWidth:64,textAlign:"right",fontWeight:600,color:"var(--accent)",fontSize:13 }}>{fmt(item.price*item.qty)}</div>
                </div>
              ))
            }
          </div>
          <div style={{ padding:"12px 16px",borderTop:"1px solid var(--border)" }}>
            <div style={{ display:"flex",alignItems:"center",gap:8,marginBottom:12 }}>
              <label style={{ fontSize:12,color:"var(--text-muted)",whiteSpace:"nowrap" }}>Discount %</label>
              <input type="number" min="0" max="100" value={discount} onChange={e=>setDiscount(Math.min(100,Math.max(0,+e.target.value)))} style={{ flex:1,background:"var(--surface)",border:"1px solid var(--border)",borderRadius:7,padding:"6px 10px",color:"var(--text)",fontSize:13,outline:"none",width:"100%",boxSizing:"border-box" }}/>
            </div>
            <div style={{ fontSize:12,color:"var(--text-muted)",display:"grid",gap:4,marginBottom:12 }}>
              <Row label="Subtotal" val={fmt(subtotal)}/>
              {discount>0&&<Row label={`Discount (${discount}%)`} val={`−${fmt(discountAmt)}`} valColor="#10b981"/>}
              <Row label={`Tax (${(TAX_RATE*100).toFixed(0)}%)`} val={fmt(tax)}/>
              <div style={{ borderTop:"1px solid var(--border)",paddingTop:8,marginTop:4,display:"flex",justifyContent:"space-between",fontWeight:700,fontSize:15,color:"var(--text)" }}>
                <span>Total</span><span style={{ color:"var(--accent)",fontFamily:"'Playfair Display',serif" }}>{fmt(total)}</span>
              </div>
            </div>
            <Btn style={{ width:"100%",justifyContent:"center",padding:12 }} onClick={generateBill}><Icon name="billing" size={15}/>Generate Bill</Btn>
          </div>
        </div>
      </div>
    </div>
  );
}
const Row = ({label,val,valColor}) => (
  <div style={{ display:"flex",justifyContent:"space-between" }}>
    <span>{label}</span><span style={{ color:valColor||"var(--text)" }}>{val}</span>
  </div>
);

// ─── Bill Preview / Print ──────────────────────────────────────────────────
function BillPreview({ bill, onClose }) {
  const print = () => {
    const w = window.open("","_blank");
    w.document.write(`
      <html><head><title>Bill ${bill.billNo}</title>
      <style>
        body{font-family:monospace;max-width:360px;margin:0 auto;padding:20px;color:#000}
        .center{text-align:center} h2{margin:4px 0} hr{border:1px dashed #999}
        .row{display:flex;justify-content:space-between;margin:4px 0}
        .total{font-size:18px;font-weight:bold}
      </style></head><body>
      <div class="center"><h2>🏨 GRAND HOTEL</h2><p>Grand Billing System<br/>Date: ${bill.date} ${bill.time}</p></div>
      <hr/><div class="row"><span>Bill No:</span><span>${bill.billNo}</span></div>
      <div class="row"><span>Customer:</span><span>${bill.customer}</span></div>
      <div class="row"><span>Table:</span><span>${bill.tableNo}</span></div><hr/>
      <strong>ORDERED ITEMS</strong><hr/>
      ${bill.items.map(i=>`<div class="row"><span>${i.name} × ${i.qty}</span><span>₹${(i.price*i.qty).toFixed(2)}</span></div>`).join("")}
      <hr/><div class="row"><span>Subtotal</span><span>₹${bill.subtotal.toFixed(2)}</span></div>
      ${bill.discount>0?`<div class="row"><span>Discount</span><span>−₹${bill.discount.toFixed(2)}</span></div>`:""}
      <div class="row"><span>Tax (5%)</span><span>₹${bill.tax.toFixed(2)}</span></div><hr/>
      <div class="row total"><span>TOTAL</span><span>₹${bill.total.toFixed(2)}</span></div><hr/>
      <div class="center"><p>Thank you for visiting!<br/>Have a great day ☀️</p></div>
      </body></html>`);
    w.document.close(); w.print();
  };

  return (
    <Modal title={`Bill Preview — ${bill.billNo}`} onClose={onClose}>
      <div style={{ background:"var(--surface)",borderRadius:10,padding:20,fontFamily:"monospace",fontSize:13 }}>
        <div style={{ textAlign:"center",marginBottom:12 }}>
          <div style={{ fontSize:18,fontWeight:700 }}>🏨 GRAND HOTEL</div>
          <div style={{ color:"var(--text-muted)",fontSize:12,marginTop:4 }}>Grand Billing System</div>
          <div style={{ color:"var(--text-muted)",fontSize:12 }}>{bill.date} · {bill.time}</div>
        </div>
        <hr style={{ border:"none",borderTop:"1px dashed var(--border)",margin:"10px 0" }}/>
        <BRow l="Bill No" r={bill.billNo}/>
        <BRow l="Customer" r={bill.customer}/>
        <BRow l="Table" r={bill.tableNo}/>
        <hr style={{ border:"none",borderTop:"1px dashed var(--border)",margin:"10px 0" }}/>
        <div style={{ fontWeight:700,marginBottom:6,color:"var(--text-muted)",fontSize:11,textTransform:"uppercase" }}>Ordered Items</div>
        {bill.items.map(i=><BRow key={i.id} l={`${i.name} ×${i.qty}`} r={fmt(i.price*i.qty)}/>)}
        <hr style={{ border:"none",borderTop:"1px dashed var(--border)",margin:"10px 0" }}/>
        <BRow l="Subtotal" r={fmt(bill.subtotal)}/>
        {bill.discount>0&&<BRow l="Discount" r={`−${fmt(bill.discount)}`} rc="#10b981"/>}
        <BRow l="Tax (5%)" r={fmt(bill.tax)}/>
        <hr style={{ border:"none",borderTop:"1px dashed var(--border)",margin:"10px 0" }}/>
        <div style={{ display:"flex",justifyContent:"space-between",fontWeight:700,fontSize:16,color:"var(--accent)" }}>
          <span>TOTAL</span><span>{fmt(bill.total)}</span>
        </div>
        <div style={{ textAlign:"center",marginTop:12,color:"var(--text-muted)",fontSize:12 }}>Thank you for visiting! ☀️</div>
      </div>
      <div style={{ display:"flex",justifyContent:"flex-end",gap:10,marginTop:16 }}>
        <Btn variant="secondary" onClick={onClose}>Close</Btn>
        <Btn onClick={print}><Icon name="print" size={14}/>Print Bill</Btn>
      </div>
    </Modal>
  );
}
const BRow = ({l,r,rc}) => <div style={{ display:"flex",justifyContent:"space-between",marginBottom:4,color:rc||"var(--text)" }}><span style={{color:"var(--text-muted)"}}>{l}</span><span>{r}</span></div>;

// ─── Reports ───────────────────────────────────────────────────────────────
function ReportsPage({ bills }) {
  const [range, setRange] = useState("daily");
  const now2 = new Date();
  const todayStr = today();
  const weekStart = new Date(now2); weekStart.setDate(now2.getDate()-6);

  const filtered = bills.filter(b => {
    const d = new Date(b.date);
    if(range==="daily") return b.date===todayStr;
    if(range==="weekly") return d>=weekStart;
    return b.date.startsWith(`${now2.getFullYear()}-${String(now2.getMonth()+1).padStart(2,"0")}`);
  });

  const revenue = filtered.reduce((s,b)=>s+b.total,0);
  const tax = filtered.reduce((s,b)=>s+b.tax,0);
  const avg = filtered.length?revenue/filtered.length:0;

  // By category
  const catTotals = {};
  filtered.forEach(b=>b.items.forEach(i=>{
    catTotals[i.category] = (catTotals[i.category]||0)+i.price*i.qty;
  }));
  const maxCat = Math.max(...Object.values(catTotals),1);

  // By day (for weekly/monthly)
  const dayMap = {};
  filtered.forEach(b=>{ dayMap[b.date]=(dayMap[b.date]||0)+b.total; });
  const days = Object.entries(dayMap).sort((a,b)=>a[0].localeCompare(b[0]));
  const maxDay = Math.max(...days.map(d=>d[1]),1);

  return (
    <div className="page-enter">
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:24 }}>
        <h1 style={{ margin:0,fontFamily:"'Playfair Display',serif",fontSize:26 }}>Sales Reports</h1>
        <div style={{ display:"flex",gap:8 }}>
          {["daily","weekly","monthly"].map(r=>(
            <button key={r} onClick={()=>setRange(r)} style={{ padding:"7px 16px",borderRadius:8,border:"1px solid",cursor:"pointer",fontSize:13,fontWeight:500,background:range===r?"var(--accent)":"var(--card)",color:range===r?"#0d0d1a":"var(--text-muted)",borderColor:range===r?"var(--accent)":"var(--border)" }}>
              {r.charAt(0).toUpperCase()+r.slice(1)}
            </button>
          ))}
        </div>
      </div>
      <div style={{ display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14,marginBottom:24 }}>
        {[
          { label:"Revenue", val:fmt(revenue), color:"#c9a96e" },
          { label:"Bills", val:filtered.length, color:"#10b981" },
          { label:"Tax Collected", val:fmt(tax), color:"#8b5cf6" },
          { label:"Avg Bill", val:fmt(avg), color:"#ec4899" },
        ].map(s=>(
          <div key={s.label} className="stat-card">
            <div style={{ fontSize:12,color:"var(--text-muted)",marginBottom:6 }}>{s.label}</div>
            <div style={{ fontSize:22,fontWeight:700,color:s.color,fontFamily:"'Playfair Display',serif" }}>{s.val}</div>
          </div>
        ))}
      </div>
      <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:20 }}>
        <div style={{ background:"var(--card)",border:"1px solid var(--border)",borderRadius:14,padding:20 }}>
          <h3 style={{ margin:"0 0 16px",fontFamily:"'Playfair Display',serif",fontSize:16 }}>Sales by Category</h3>
          {Object.keys(catTotals).length===0?<p style={{color:"var(--text-muted)",fontSize:13}}>No data.</p>:
            CATS.filter(c=>catTotals[c]).map(c=>(
              <div key={c} style={{ marginBottom:12 }}>
                <div style={{ display:"flex",justifyContent:"space-between",fontSize:13,marginBottom:5 }}>
                  <span style={{ color:"var(--text)" }}>{CAT_ICONS[c]} {c.charAt(0).toUpperCase()+c.slice(1)}</span>
                  <span style={{ fontWeight:600,color:CAT_COLORS[c] }}>{fmt(catTotals[c])}</span>
                </div>
                <div style={{ background:"var(--surface)",borderRadius:4,height:8,overflow:"hidden" }}>
                  <div style={{ height:"100%",borderRadius:4,background:CAT_COLORS[c],width:`${(catTotals[c]/maxCat)*100}%`,transition:"width 0.5s ease" }}/>
                </div>
              </div>
            ))
          }
        </div>
        <div style={{ background:"var(--card)",border:"1px solid var(--border)",borderRadius:14,padding:20 }}>
          <h3 style={{ margin:"0 0 16px",fontFamily:"'Playfair Display',serif",fontSize:16 }}>Revenue Over Time</h3>
          {days.length===0?<p style={{color:"var(--text-muted)",fontSize:13}}>No data.</p>:
            days.slice(-14).map(([date,val])=>(
              <div key={date} style={{ marginBottom:8 }}>
                <div style={{ display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:3,color:"var(--text-muted)" }}>
                  <span>{date}</span><span style={{ color:"var(--accent)" }}>{fmt(val)}</span>
                </div>
                <div style={{ background:"var(--surface)",borderRadius:3,height:6 }}>
                  <div style={{ height:"100%",borderRadius:3,background:"var(--accent)",width:`${(val/maxDay)*100}%` }}/>
                </div>
              </div>
            ))
          }
        </div>
      </div>
    </div>
  );
}

// ─── Bill History ──────────────────────────────────────────────────────────
function HistoryPage({ bills }) {
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [viewBill, setViewBill] = useState(null);

  const filtered = [...bills].filter(b=>{
    const matchSearch = !search || b.billNo.toLowerCase().includes(search.toLowerCase()) || b.customer.toLowerCase().includes(search.toLowerCase());
    const matchFrom = !from || b.date>=from;
    const matchTo = !to || b.date<=to;
    return matchSearch&&matchFrom&&matchTo;
  }).sort((a,b)=>b.createdAt-a.createdAt);

  return (
    <div className="page-enter">
      {viewBill&&<BillPreview bill={viewBill} onClose={()=>setViewBill(null)}/>}
      <h1 style={{ margin:"0 0 20px",fontFamily:"'Playfair Display',serif",fontSize:26 }}>Bill History</h1>
      <div style={{ display:"flex",gap:10,marginBottom:20,flexWrap:"wrap",alignItems:"center" }}>
        <div style={{ position:"relative",flex:1,minWidth:180 }}>
          <div style={{ position:"absolute",left:10,top:"50%",transform:"translateY(-50%)",color:"var(--text-muted)" }}><Icon name="search" size={14}/></div>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by Bill No or Customer…" style={{ width:"100%",background:"var(--card)",border:"1px solid var(--border)",borderRadius:8,padding:"8px 12px 8px 32px",color:"var(--text)",fontSize:13,outline:"none",boxSizing:"border-box" }}/>
        </div>
        <input type="date" value={from} onChange={e=>setFrom(e.target.value)} style={{ background:"var(--card)",border:"1px solid var(--border)",borderRadius:8,padding:"8px 12px",color:"var(--text)",fontSize:13,outline:"none" }}/>
        <span style={{ color:"var(--text-muted)",fontSize:13 }}>to</span>
        <input type="date" value={to} onChange={e=>setTo(e.target.value)} style={{ background:"var(--card)",border:"1px solid var(--border)",borderRadius:8,padding:"8px 12px",color:"var(--text)",fontSize:13,outline:"none" }}/>
        <span style={{ color:"var(--text-muted)",fontSize:13 }}>{filtered.length} bills</span>
      </div>
      <div style={{ background:"var(--card)",border:"1px solid var(--border)",borderRadius:14,overflow:"hidden" }}>
        {filtered.length===0?<p style={{ textAlign:"center",padding:40,color:"var(--text-muted)" }}>No bills found.</p>:(
          <table>
            <thead><tr><th>Bill No</th><th>Date</th><th>Customer</th><th>Table</th><th>Items</th><th>Total</th><th>Actions</th></tr></thead>
            <tbody>
              {filtered.map(b=>(
                <tr key={b.id}>
                  <td><span style={{ color:"var(--accent)",fontWeight:700 }}>{b.billNo}</span></td>
                  <td style={{ color:"var(--text-muted)" }}>{b.date} {b.time}</td>
                  <td>{b.customer}</td>
                  <td>{b.tableNo}</td>
                  <td>{b.items.length} items</td>
                  <td style={{ fontWeight:700,color:"var(--accent)" }}>{fmt(b.total)}</td>
                  <td>
                    <button onClick={()=>setViewBill(b)} style={{ background:"rgba(201,169,110,0.1)",border:"1px solid rgba(201,169,110,0.2)",borderRadius:6,padding:"5px 12px",cursor:"pointer",color:"var(--accent)",fontSize:12,fontWeight:600 }}>
                      <Icon name="eye" size={12}/> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ─── Users (Admin only) ────────────────────────────────────────────────────
function UsersPage({ users, persistUsers, showToast }) {
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ name:"",username:"",password:"",role:"staff" });

  const addUser = async () => {
    if(!form.name||!form.username||!form.password){ showToast("Fill all fields","error"); return; }
    if(users.find(u=>u.username===form.username)){ showToast("Username taken","error"); return; }
    const passwordHash = await hashPassword(form.password);
    persistUsers([...users,{ id:uid(),name:form.name,username:form.username,passwordHash,role:form.role }]);
    showToast("User created!"); setModal(false); setForm({ name:"",username:"",password:"",role:"staff" });
  };
  const delUser = id => { if(users.length<=1){ showToast("Cannot delete last user","error"); return; } persistUsers(users.filter(u=>u.id!==id)); showToast("User removed","error"); };

  return (
    <div className="page-enter">
      {modal&&(
        <Modal title="Add User" onClose={()=>setModal(false)}>
          <Input label="Full Name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/>
          <Input label="Username" value={form.username} onChange={e=>setForm({...form,username:e.target.value})}/>
          <Input label="Password" type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/>
          <Select label="Role" value={form.role} onChange={e=>setForm({...form,role:e.target.value})}>
            <option value="staff">Staff</option><option value="admin">Admin</option>
          </Select>
          <div style={{ display:"flex",gap:10,justifyContent:"flex-end" }}>
            <Btn variant="secondary" onClick={()=>setModal(false)}>Cancel</Btn>
            <Btn onClick={addUser}><Icon name="check" size={14}/>Create User</Btn>
          </div>
        </Modal>
      )}
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:24 }}>
        <h1 style={{ margin:0,fontFamily:"'Playfair Display',serif",fontSize:26 }}>User Management</h1>
        <Btn onClick={()=>setModal(true)}><Icon name="plus" size={14}/>Add User</Btn>
      </div>
      <div style={{ background:"var(--card)",border:"1px solid var(--border)",borderRadius:14,overflow:"hidden" }}>
        <table>
          <thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Actions</th></tr></thead>
          <tbody>
            {users.map(u=>(
              <tr key={u.id}>
                <td style={{ fontWeight:600 }}>{u.name}</td>
                <td style={{ color:"var(--text-muted)" }}>@{u.username}</td>
                <td><span className="badge" style={{ background:u.role==="admin"?"rgba(201,169,110,0.12)":"rgba(99,102,241,0.12)",color:u.role==="admin"?"var(--accent)":"#8b5cf6" }}>{u.role}</span></td>
                <td><button onClick={()=>delUser(u.id)} style={{ background:"rgba(239,68,68,0.1)",border:"1px solid rgba(239,68,68,0.2)",borderRadius:6,padding:"5px 12px",cursor:"pointer",color:"#ef4444",fontSize:12,fontWeight:600 }}><Icon name="trash" size={12}/> Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
