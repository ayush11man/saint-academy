import { useEffect, useState } from "react";

const AUTH_PAGES = ["login","signup","dashboard","teacher"];
const NAV_SECTIONS = ["features","pricing","contact"];

export default function Navbar({ page, setPage, user, role, profile, onLogout }) {
  const [scrolled,   setScrolled]   = useState(false);
  const [scrollPct,  setScrollPct]  = useState(0);
  const [activeSection, setActiveSection] = useState("");
  const isAuthPage = AUTH_PAGES.includes(page);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 20);

      const total = document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(total > 0 ? (window.scrollY / total) * 100 : 0);

      // Highlight nav section based on scroll position
      let current = "";
      for (const id of NAV_SECTIONS) {
        const el = document.getElementById(id);
        if (el) {
          const top = el.getBoundingClientRect().top;
          if (top <= 120) current = id;
        }
      }
      // If scrolled near top, highlight nothing (hero)
      if (window.scrollY < 100) current = "";
      setActiveSection(current);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollTo = (id) => {
    if (page !== "landing") {
      setPage("landing");
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior:"smooth" });
      }, 150);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior:"smooth" });
    }
  };

  const initials = profile?.name
    ? profile.name.split(" ").map(w=>w[0]).join("").toUpperCase().slice(0,2)
    : "ST";

  return (
    <nav style={{
      position:"fixed", top:0, left:0, width:"100%", zIndex:100,
      background: scrolled ? "rgba(14,13,11,0.86)" : "transparent",
      backdropFilter: scrolled ? "blur(20px)" : "none",
      borderBottom: scrolled ? "1px solid var(--rule)" : "1px solid transparent",
      transition:"all 0.3s ease",
    }}>
      <div className="nav-inner" style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"14px 32px",maxWidth:1200,margin:"0 auto",gap:12}}>

        {/* Logo */}
        <div className="nav-brand" onClick={()=>setPage("landing")} style={{display:"flex",alignItems:"center",gap:10,cursor:"pointer",flexShrink:0}}>
          <div style={{width:30,height:30,borderRadius:2,background:"var(--a900)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:700,color:"#160F08",fontFamily:"var(--font-mono)",letterSpacing:"0.02em"}}>SA</div>
          <span style={{fontSize:19,fontWeight:400,fontFamily:"var(--font-head)",letterSpacing:"-0.025em",color:"var(--text)"}}>Saint Academy</span>
        </div>

        {/* Center nav links — only on landing */}
        {!isAuthPage && page === "landing" && (
          <div className="nav-sections" style={{display:"flex",gap:26,alignItems:"center"}}>
            {NAV_SECTIONS.map(id => (
              <button key={id} onClick={()=>scrollTo(id)} style={{
                background:"none",
                border:"none",
                borderBottom: activeSection===id ? "1px solid var(--a900)" : "1px solid transparent",
                borderRadius:0,
                cursor:"pointer",
                color: activeSection===id ? "var(--text)" : "var(--text2)",
                fontSize:14,
                fontFamily:"var(--font-body)",
                fontWeight:500,
                textTransform:"capitalize",
                transition:"color 0.3s var(--ease), border-color 0.3s var(--ease)",
                padding:"5px 2px",
              }}>
                {id}
              </button>
            ))}
          </div>
        )}

        {/* Right side */}
        <div className="nav-actions" style={{display:"flex",gap:8,alignItems:"center",flexShrink:0}}>
          {user ? (
            <>
              {role==="teacher" && page!=="teacher" && (
                <button onClick={()=>setPage("teacher")} style={{padding:"8px 16px",borderRadius:2,border:"1px solid var(--border2)",background:"transparent",color:"var(--a900)",fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"var(--font-body)"}}>
                  Teacher Portal
                </button>
              )}
              {role==="student" && page!=="dashboard" && (
                <button onClick={()=>setPage("dashboard")} style={{padding:"8px 16px",borderRadius:2,border:"1px solid var(--border2)",background:"transparent",color:"var(--a900)",fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"var(--font-body)"}}>
                  Dashboard
                </button>
              )}
              <div style={{width:34,height:34,borderRadius:"50%",background:"var(--a900)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:700,color:"#160F08",cursor:"pointer",fontFamily:"var(--font-mono)"}} title={profile?.name||"Profile"}>
                {initials}
              </div>
              <button onClick={onLogout} style={{padding:"8px 14px",borderRadius:2,border:"1px solid var(--border)",background:"transparent",color:"var(--text2)",fontSize:13,cursor:"pointer",fontFamily:"var(--font-body)"}}>
                Sign Out
              </button>
            </>
          ) : (
            <>
              {!isAuthPage && (
                <button onClick={()=>setPage("login")} style={{padding:"8px 18px",borderRadius:2,border:"1px solid var(--border2)",background:"transparent",color:"var(--text)",fontSize:14,fontWeight:500,cursor:"pointer",fontFamily:"var(--font-body)",transition:"border-color 0.2s"}}>
                  Login
                </button>
              )}
              {!isAuthPage && (
                <button onClick={()=>setPage("signup")} className="grad-btn" style={{padding:"8px 18px",fontSize:14}}>
                  Get Started
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Progress bar */}
      {page==="landing" && (
        <div style={{height:1,background:"transparent"}}>
          <div style={{height:"100%",background:"var(--a900)",width:`${scrollPct}%`,transition:"width 0.1s linear"}}/>
        </div>
      )}
    </nav>
  );
}