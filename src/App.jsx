import Login from "./Login";
import Arcade from "./arcade/arcade";
import { useEffect, useMemo, useState } from "react";
import {
  Home, MessageCircle, UserRound, Megaphone, Gamepad2, CircleHelp, ShieldCheck, Trophy,
  Bell, LogOut, Search, Send, Globe2, Users, LockKeyhole, Radio,
  CalendarDays, Sparkles, Settings, Trash2, Plus, ArrowLeft, Eye,
  CheckCheck, MoreHorizontal, Crown, Star, Image as ImageIcon, X,
  Pencil, KeyRound, UserX, UserCheck, Save
} from "lucide-react";
import "./App.css";
import { supabase } from './lib/supabase'
async function sendDiscordNotification(message) {
  const { error } = await supabase.functions.invoke("discord-notify", {
    body: { message },
  });

  if (error) {
    console.error("Discord notification failed:", error);
  }
}

const navItems = [
  { id: "circle", label: "Circle", icon: Home },
  { id: "chats", label: "Chats", icon: MessageCircle },
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "rankings", label: "Rankings", icon: Trophy },
  { id: "influencers", label: "Influencers’ Room", icon: Crown },
  
  { id: "production", label: "Production", icon: ShieldCheck },
];

function Avatar({ player, size = "normal" }) {
  return (
    <div className={`avatar avatar-${player?.colour || "blue"} avatar-${size}`}>
      {player?.avatar_url
        ? <img src={player.avatar_url} alt={`${player?.name || "Contestant"} avatar`} />
        : (player?.emoji || player?.name?.charAt(0)?.toUpperCase() || "?")}
    </div>
  );
}

function ProductionMessage({ message }) {
  return (
    <article className="message production-message">
      <div className="production-message-top">
        <span className="production-mark"><ShieldCheck size={15} /> JS REALITY</span>
        <span className="production-tag">PRODUCTION</span>
        <time>{message.time}</time>
      </div>
      <p>{message.text}</p>
    </article>
  );
}

function ContestantMessage({ message, player }) {
  return (
    <article className="message contestant-message">
      <Avatar player={player} size="small" />
      <div className="message-content">
        <div className="message-meta"><strong>{message.sender}</strong><time>{message.time}</time></div>
        <p>{message.text}</p>
      </div>
    </article>
  );
}


function ChatPage({ isProduction, isSpectator = false, session }) {
  const [people,setPeople]=useState([]),[conversations,setConversations]=useState([]),[activeConversation,setActiveConversation]=useState(null),[messages,setMessages]=useState([]),[draft,setDraft]=useState(""),[loading,setLoading]=useState(true),[error,setError]=useState(""),[busy,setBusy]=useState(false),[mobileChatOpen,setMobileChatOpen]=useState(false);
  const [showGroupCreator,setShowGroupCreator]=useState(false),[groupTitle,setGroupTitle]=useState(""),[selectedInvitees,setSelectedInvitees]=useState([]);
  const [conversationMembers,setConversationMembers]=useState([]),[showMembers,setShowMembers]=useState(false),[membersLoading,setMembersLoading]=useState(false);
  const [unreadCounts,setUnreadCounts]=useState({});
  const canSend = !isSpectator && (isProduction || Boolean(session?.user?.id));
  const loadConversations=async()=>{const {data,error}=await supabase.rpc("get_chat_conversations");if(error){setError(error.message);return;}const rows=Array.isArray(data)?data:[];setConversations(rows);setActiveConversation(old=>old&&rows.some(r=>r.id===old)?old:(rows.find(r=>r.kind==="group")?.id||rows[0]?.id||null));};
  const loadMessages=async(id=activeConversation)=>{
    if(!id) return;
    const result = await supabase.rpc("get_chat_messages",{p_conversation_id:id});
    if(result.error) setError(result.error.message);
    else setMessages(Array.isArray(result.data)?result.data:[]);
  };
  const loadPeople = async () => {
    if (isSpectator || !session?.user?.id) return;
    const { data, error } = await supabase.rpc("get_chat_people");
    if (error) {
      console.warn("Could not refresh chat presence:", error.message);
      return;
    }
    setPeople(Array.isArray(data) ? data : []);
  };
  const loadUnreadCounts=async()=>{
    if(isSpectator)return;
    const {data,error}=await supabase.rpc("get_chat_unread_counts");
    if(error){setError(error.message);return;}
    const next={};
    (Array.isArray(data)?data:[]).forEach(row=>{next[row.conversation_id]=Number(row.unread_count)||0;});
    setUnreadCounts(next);
  };
  const markConversationRead=async(id)=>{
    if(!id||isSpectator)return;
    const {error}=await supabase.rpc("mark_chat_conversation_read",{p_conversation_id:id});
    if(error){setError(error.message);return;}
    await loadUnreadCounts();
    window.dispatchEvent(new Event("chat-unread-updated"));
  };
  useEffect(()=>{let alive=true;const start=async()=>{setLoading(true);setError("");const c = await supabase.rpc("get_chat_conversations");if(!alive)return;if(c.error)setError(c.error.message);else{const rows=(Array.isArray(c.data)?c.data:[]).filter(r=>!isSpectator || r.kind==="group");setConversations(rows);setActiveConversation(rows.find(r=>r.kind==="group")?.id||null);}if(!isSpectator){const p=await supabase.rpc("get_chat_people");if(!alive)return;if(p.error)setError(p.error.message);else setPeople(Array.isArray(p.data)?p.data:[]);}if(alive)setLoading(false);};start();return()=>{alive=false;};},[session?.user?.id,isSpectator]);
  // Keep the signed-in user's presence alive and refresh other contestants' status.
  useEffect(()=>{
    if (isSpectator || !session?.user?.id) return;
    let alive = true;
    const heartbeat = async () => {
      const { error } = await supabase.rpc("update_chat_presence");
      if (error) console.warn("Could not update chat presence:", error.message);
      if (alive) await loadPeople();
    };
    heartbeat();
    const heartbeatTimer = window.setInterval(heartbeat, 30000);
    const refreshTimer = window.setInterval(loadPeople, 15000);
    const onVisible = () => { if (document.visibilityState === "visible") heartbeat(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      window.clearInterval(heartbeatTimer);
      window.clearInterval(refreshTimer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [session?.user?.id, isSpectator]);
  useEffect(()=>{if(activeConversation)loadMessages(activeConversation);else setMessages([]);},[activeConversation,conversations]);
  useEffect(()=>{
    if(isSpectator)return;
    loadUnreadCounts();
    const timer=window.setInterval(loadUnreadCounts,5000);
    return()=>window.clearInterval(timer);
  },[session?.user?.id,isSpectator]);
  useEffect(()=>{
    if(activeConversation&&!isSpectator)markConversationRead(activeConversation);
  },[activeConversation,isSpectator]);
  useEffect(()=>{
    let alive=true;
    const activeRow=conversations.find(c=>c.id===activeConversation);
    setConversationMembers([]);
    setShowMembers(false);
    if(activeRow?.kind==="private_group"){
      setMembersLoading(true);
      supabase.rpc("get_chat_conversation_members",{p_conversation_id:activeConversation}).then(({data,error})=>{
        if(!alive)return;
        if(error)setError(error.message);
        else setConversationMembers(Array.isArray(data)?data:[]);
        setMembersLoading(false);
      });
    }
    return()=>{alive=false;};
  },[activeConversation,conversations]);
  useEffect(()=>{const t=window.setInterval(()=>{if(activeConversation)loadMessages(activeConversation);if(!isSpectator)loadUnreadCounts();},4000);return()=>window.clearInterval(t);},[activeConversation,isSpectator]);
  const openPrivate=async p=>{
    if(isSpectator) return;setError("");const {data,error}=await supabase.rpc("open_private_chat",{p_other_user_id:p.user_id});if(error){setError(error.message);return;}await loadConversations();setActiveConversation(data);setMobileChatOpen(true);};
  const toggleInvitee=id=>setSelectedInvitees(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);
  const createGroup=async()=>{
    if(!groupTitle.trim()||selectedInvitees.length<1||busy)return;
    setBusy(true);setError("");
    const {data,error}=await supabase.rpc("create_private_group_chat",{p_title:groupTitle.trim(),p_invited_user_ids:selectedInvitees});
    if(error)setError(error.message);
    else{
      setGroupTitle("");setSelectedInvitees([]);setShowGroupCreator(false);
      const {data:rows,error:loadError}=await supabase.rpc("get_chat_conversations");
      if(loadError)setError(loadError.message);
      else{const list=Array.isArray(rows)?rows:[];setConversations(list);setActiveConversation(data);setMobileChatOpen(true);}
    }
    setBusy(false);
  };
  const send=async()=>{
    const content=draft.trim();
    if(!content||busy||!canSend) return;
    setBusy(true); setError("");
    let result;
    if (isProduction) {
      result = await supabase.rpc("production_send_conversation_message",{p_conversation_id:activeConversation,p_content:content});
    } else {
      result = await supabase.rpc("send_chat_message",{p_conversation_id:activeConversation,p_content:content});
    }
    if(result.error) setError(result.error.message);
    else { setDraft(""); await loadMessages(activeConversation); await markConversationRead(activeConversation); }
    setBusy(false);
  };
  const remove=async id=>{const {error}=await supabase.rpc("delete_chat_message",{p_message_id:id});if(error)setError(error.message);else await loadMessages(activeConversation);};
  const active=conversations.find(c=>c.id===activeConversation);
  const activePrivatePerson = active?.kind === "private" ? people.find(p => p.profile_name === active.title) : null;
  const onlineDot = (online) => <span aria-label={online ? "Online" : "Offline"} title={online ? "Online" : "Offline"} style={{display:"inline-block",width:9,height:9,borderRadius:"50%",background:online?"#35d477":"#718096",boxShadow:online?"0 0 0 3px rgba(53,212,119,.13)":"none",flex:"none"}} />;
  return <div className="page chat-page"><div className="page-heading"><div></div></div>
    <div className={`chat-layout persistent-chat-layout ${mobileChatOpen?"mobile-chat-open":"mobile-chat-list"}`}><aside className="chat-sidebar panel"><div className="chat-sidebar-title"><strong>Messages</strong></div>
      {conversations.map(c=><button key={c.id} className={`chat-choice ${activeConversation===c.id?"active":""}`} onClick={()=>{setActiveConversation(c.id);setMobileChatOpen(true);}}><span className="chat-choice-icon">{c.kind==="group"||c.kind==="private_group"?<Users size={19}/>:<MessageCircle size={19}/>}</span><span className="chat-choice-copy"><strong>{c.kind==="group"?"Group Chat":c.title}</strong><small>{c.kind==="private"?"Private conversation":c.kind==="private_group"?"Private group chat": "Contestants"}</small></span>{c.kind==="private" && onlineDot(Boolean(people.find(p=>p.profile_name===c.title)?.is_online))}{!isSpectator&&(unreadCounts[c.id]||0)>0&&<span className="chat-unread-badge" style={{flex:"none",minWidth:20,height:20,padding:"0 6px",display:"inline-flex",alignItems:"center",justifyContent:"center",borderRadius:999,background:"#e5485d",color:"#fff",fontSize:10,fontWeight:900,boxShadow:"0 0 0 2px rgba(10,18,30,.9)"}}>{unreadCounts[c.id]>99?"99+":unreadCounts[c.id]}</span>}</button>)}
      {!isSpectator && !isProduction && <div className="private-group-create">
        <style>{`
          .private-group-create{margin:12px 0 18px}
          .private-group-create>.primary-button{width:100%;min-height:46px;justify-content:center;gap:9px;border-radius:12px;font-weight:800;letter-spacing:.02em}
          .private-group-form{margin-top:12px;padding:16px 13px 14px;border:1px solid rgba(102,214,232,.2);border-radius:16px;background:linear-gradient(160deg,rgba(65,196,218,.09),rgba(15,25,42,.96) 42%);box-shadow:0 12px 28px rgba(0,0,0,.18)}
          .private-group-form-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:14px}
          .private-group-form-heading strong{display:block;font-size:14px;color:#f4f8ff}
          .private-group-form-heading small{display:block;margin-top:4px;color:#8fa2b9;font-size:11px;line-height:1.4}
          .private-group-selected-count{flex:none;padding:5px 8px;border:1px solid rgba(83,210,229,.25);border-radius:999px;background:rgba(83,210,229,.1);color:#75deed;font-size:10px;font-weight:800;white-space:nowrap}
          .private-group-form>label{display:block;margin-bottom:7px;color:#aebed0;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
          .private-group-form>input{box-sizing:border-box;width:100%;min-height:42px;padding:0 11px;border:1px solid rgba(151,177,203,.22);border-radius:9px;background:#0b1422;color:#f4f8ff;font:inherit;font-size:13px;outline:none}
          .private-group-form>input:focus{border-color:#54cfe2;box-shadow:0 0 0 3px rgba(84,207,226,.12)}
          .private-group-invite-heading{display:flex;align-items:center;justify-content:space-between;margin:17px 0 8px}
          .private-group-invite-heading strong{color:#b8c8d9;font-size:10px;letter-spacing:.1em}
          .private-group-invite-heading span{color:#71869e;font-size:10px}
          .private-group-people{display:grid;gap:6px;max-height:230px;overflow-y:auto;padding:2px 4px 2px 0;scrollbar-width:thin;scrollbar-color:rgba(105,205,222,.45) transparent}
          .private-group-person{display:flex;align-items:center;gap:10px;min-height:48px;padding:6px 9px;border:1px solid rgba(139,164,190,.12);border-radius:11px;background:rgba(255,255,255,.025);cursor:pointer;transition:background .15s,border-color .15s}
          .private-group-person:hover{background:rgba(83,210,229,.07);border-color:rgba(83,210,229,.3)}
          .private-group-person.selected{background:rgba(83,210,229,.11);border-color:rgba(83,210,229,.48)}
          .private-group-person .avatar{flex:none}
          .private-group-person-name{flex:1;min-width:0;color:#e7eef7;font-size:12px;font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
          .private-group-person input{width:17px;height:17px;flex:none;margin:0;accent-color:#53cfe2;cursor:pointer}
          .private-group-empty{padding:14px 8px;text-align:center;color:#879bb1;font-size:12px}
          .private-group-submit{width:100%;min-height:44px;margin-top:13px;justify-content:center;border-radius:11px;font-size:11px;font-weight:850;letter-spacing:.035em}
          .private-group-submit:disabled{opacity:.48;cursor:not-allowed}
          .chat-unread-badge{flex:none;min-width:20px;height:20px;padding:0 6px;display:inline-flex;align-items:center;justify-content:center;border-radius:999px;background:#e5485d;color:#fff;font-size:10px;font-weight:900;box-shadow:0 0 0 2px rgba(10,18,30,.9)}
        `}</style>
        <button type="button" className="primary-button" onClick={()=>setShowGroupCreator(v=>!v)}>
          {showGroupCreator?<X size={16}/>:<Plus size={16}/>}
          {showGroupCreator?"CANCEL":"CREATE PRIVATE GROUP"}
        </button>
        {showGroupCreator && <div className="private-group-form">
          <div className="private-group-form-heading">
            <div><strong>Create a private group</strong><small>Choose a name and invite the contestants you want in the conversation.</small></div>
            <span className="private-group-selected-count">{selectedInvitees.length} selected</span>
          </div>
          <label htmlFor="private-group-title">Group name</label>
          <input id="private-group-title" value={groupTitle} maxLength={40} onChange={e=>setGroupTitle(e.target.value)} placeholder="e.g. The big 4"/>
          <div className="private-group-invite-heading"><strong>INVITE CONTESTANTS</strong><span>{people.length} available</span></div>
          <div className="private-group-people">
            {people.length ? people.map(p=><label key={p.user_id} className={`private-group-person ${selectedInvitees.includes(p.user_id)?"selected":""}`}>
              <Avatar player={{name:p.profile_name,avatar_url:p.avatar_url}} size="small"/>
              <span className="private-group-person-name">{p.profile_name}</span>
              <input type="checkbox" checked={selectedInvitees.includes(p.user_id)} onChange={()=>toggleInvitee(p.user_id)} aria-label={`Invite ${p.profile_name}`}/>
            </label>) : <div className="private-group-empty">No contestants available to invite.</div>}
          </div>
          <button type="button" className="primary-button private-group-submit" onClick={createGroup} disabled={busy||!groupTitle.trim()||selectedInvitees.length===0}>
            {busy?"CREATING GROUP...":`CREATE GROUP · ${selectedInvitees.length} INVITED`}
          </button>
        </div>}
      </div>}
      {!isSpectator && <><div className="sidebar-label">START A PRIVATE CHAT</div>{people.map(p=><button key={p.user_id} className="chat-choice" onClick={()=>openPrivate(p)}><Avatar player={{name:p.profile_name,avatar_url:p.avatar_url}} size="small"/><span className="chat-choice-copy"><strong>{p.profile_name}</strong><small>Message privately</small></span>{onlineDot(Boolean(p.is_online))}</button>)}</>}</aside>
      <section className={`conversation panel ${mobileChatOpen?"mobile-conversation-visible":""}`}><header className="conversation-header"><button className="chat-back-button" onClick={()=>setMobileChatOpen(false)} aria-label="Back to conversations"><ArrowLeft size={21}/></button>{active?.kind==="private"?<Avatar player={{name:active.title,avatar_url:active.avatar_url||people.find(p=>p.profile_name===active.title)?.avatar_url}} size="small"/>:<div className="conversation-title-icon"><MessageCircle size={21}/></div>}<div className="conversation-title"><strong>{active?.title||"Conversations"}</strong><small>{active?.kind==="private"?"Private conversation":active?.kind==="private_group"?"Private group chat":active?.kind==="group"?"Contestants":"Conversation"}</small></div>{active?.kind==="private" && onlineDot(Boolean(activePrivatePerson?.is_online))}{active?.kind==="private_group"&&<button type="button" className="secondary-button" onClick={()=>setShowMembers(v=>!v)} style={{marginLeft:"auto",whiteSpace:"nowrap"}}>{showMembers?"HIDE MEMBERS":`MEMBERS (${conversationMembers.length})`}</button>}<span className="live-pill"><span/> LIVE</span></header>
        {active?.kind==="private_group"&&showMembers&&<div className="chat-members-panel" style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap",padding:"12px 18px",borderBottom:"1px solid rgba(255,255,255,.08)"}}><strong style={{fontSize:12,letterSpacing:".08em"}}>GROUP MEMBERS</strong>{membersLoading?<span>Loading...</span>:conversationMembers.map(member=><div key={member.user_id} style={{display:"flex",alignItems:"center",gap:7}}><Avatar player={{name:member.profile_name,avatar_url:member.avatar_url}} size="small"/><span style={{fontSize:13}}>{member.profile_name}</span></div>)}</div>}
        <div className="message-list">{loading?<div className="empty-state"><strong>Loading messages...</strong></div>:messages.map(m=><article key={m.id} className={`message ${m.is_production?"production-message":"contestant-message"}`}>{m.is_production?<div className="production-message-top"><Avatar player={{name:m.sender_name||"JS REALITY",avatar_url:m.sender_avatar_url||m.author_avatar_url}} size="small"/><strong>{m.sender_name||m.author_name||"JS REALITY"}</strong><span className="production-tag">PRODUCTION</span><time>{new Date(m.created_at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</time></div>:<div className="message-meta"><span className="message-author"><Avatar player={{name:m.sender_name||"Contestant",avatar_url:m.sender_avatar_url}} size="small"/><strong>{m.sender_name||"Contestant"}</strong></span><time>{new Date(m.created_at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</time></div>}<div className="message-content-row" style={{display:"flex",alignItems:"flex-start",gap:12,width:"100%"}}><p style={{flex:"1 1 auto",minWidth:0,margin:"0 0 8px",overflowWrap:"anywhere"}}>{m.content}</p>{isProduction&&<button className="icon-button danger-button" style={{position:"static",flex:"0 0 auto",marginLeft:"auto",alignSelf:"flex-start"}} onClick={()=>remove(m.id)} aria-label="Delete message"><Trash2 size={15}/></button>}</div></article>)}
        {!loading&&messages.length===0&&<div className="empty-state"><MessageCircle size={28}/><strong>No messages yet</strong><span>Start the conversation.</span></div>}</div>
        {canSend ? <footer className="composer-area"><div className="composer"><input value={draft} maxLength={1000} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder="Write a message..."/><button className="send-button" onClick={send} disabled={!draft.trim()||busy}><Send size={18}/></button></div><small className="chat-footnote">Messages are stored in Supabase. Production can review contestant conversations.</small></footer> : <footer className="composer-area"><small className="chat-footnote">You are viewing the Group Chat in read-only mode.</small></footer>}
      </section></div>{error&&<div className="contestant-notice error chat-error">{error}</div>}</div>;
}

function CircleFeed({ posts, loading, error, onPost, onDelete, onReact, isProduction = false, canPost = false, userId = null }) {
  const [draft, setDraft] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [imageUrls, setImageUrls] = useState({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [reactionBusy, setReactionBusy] = useState(null);
  const [canReact, setCanReact] = useState(false);

  useEffect(() => {
    let alive = true;
    const updateReactionAccess = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (alive) setCanReact(Boolean(session?.user?.id && !session.user.is_anonymous));
    };
    updateReactionAccess();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (alive) setCanReact(Boolean(session?.user?.id && !session.user.is_anonymous));
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    let alive = true;
    const resolveImages = async () => {
      const entries = await Promise.all((posts || []).filter(post => post.image_path).map(async post => {
        const { data, error: urlError } = await supabase.storage
          .from("circle-feed-media")
          .createSignedUrl(post.image_path, 3600);
        return [String(post.id), urlError ? "" : (data?.signedUrl || "")];
      }));
      if (alive) setImageUrls(Object.fromEntries(entries));
    };
    resolveImages();
    return () => { alive = false; };
  }, [posts]);

  useEffect(() => {
    if (!selectedImage) { setImagePreview(""); return; }
    const url = URL.createObjectURL(selectedImage);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedImage]);

  const publish = async () => {
    const content = draft.trim();
    if ((!content && !selectedImage) || busy) return;
    if (selectedImage && !userId) { const { data } = await supabase.auth.getUser(); if (data?.user?.id) userId = data.user.id; }
    if (selectedImage && !userId) { setNotice("Please sign in again before uploading a photo."); return; }
    if (selectedImage && !selectedImage.type.startsWith("image/")) { setNotice("Please choose an image file."); return; }
    if (selectedImage && selectedImage.size > 8 * 1024 * 1024) { setNotice("Images must be 8 MB or smaller."); return; }
    setBusy(true); setNotice("");
    let imagePath = null;
    if (selectedImage) {
      const ext = (selectedImage.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      imagePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: uploadError } = await supabase.storage.from("circle-feed-media").upload(imagePath, selectedImage, {
        upsert: false, contentType: selectedImage.type, cacheControl: "3600"
      });
      if (uploadError) {
        setNotice(`Photo upload failed: ${uploadError.message}`); setBusy(false); return;
      }
    }
    const result = await onPost(content, imagePath);
    if (result?.error) {
      setNotice(result.error);
      if (imagePath) await supabase.storage.from("circle-feed-media").remove([imagePath]);
    } else {
      setDraft(""); setSelectedImage(null); setImagePreview("");
    }
    setBusy(false);
  };

  const react = async (postId, reaction) => {
    if (!canReact) {
      setNotice("Please sign in with your account to like or dislike posts.");
      return;
    }
    if (!onReact || reactionBusy) return;
    setReactionBusy(`${postId}-${reaction}`); setNotice("");
    const result = await onReact(postId, reaction);
    if (result?.error) setNotice(result.error);
    setReactionBusy(null);
  };

  return (
    <section className="circle-feed-section">
      <style>{`.feed-reactions{display:flex;align-items:center;gap:10px;margin-top:14px;padding-top:12px;border-top:1px solid var(--border,rgba(255,255,255,.12))}.feed-reaction-button{display:inline-flex;align-items:center;gap:7px;padding:7px 12px;border:1px solid var(--border,rgba(255,255,255,.18));border-radius:999px;background:transparent;color:inherit;cursor:pointer;font:inherit}.feed-reaction-button.selected{border-color:var(--accent,#8b7cff);background:rgba(139,124,255,.14)}.feed-reaction-button:disabled{cursor:not-allowed;opacity:.65}.feed-photo-preview{display:flex;align-items:center;gap:12px;margin-top:12px}.feed-photo-preview img{width:92px;height:92px;object-fit:cover;border-radius:12px}.feed-photo-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.feed-photo-button{display:inline-flex;align-items:center;gap:7px;cursor:pointer}`}</style>
      <div className="section-heading"><div><div className="eyebrow">THE CIRCLE · SOCIAL FEED</div><h2>{isProduction ? "Circle Feed moderation" : "The Circle Feed"}</h2></div><span className="count-pill">{posts.length} posts</span></div>
      {canPost && <div className="feed-composer panel">
        <label htmlFor="circle-feed-draft">Share something with the Circle</label>
        <textarea id="circle-feed-draft" value={draft} maxLength={500} onChange={(e) => setDraft(e.target.value)} placeholder="What's on your mind?" rows={3} />
        <div className="feed-compose-footer"><small>{draft.length}/500 characters</small><div className="feed-photo-actions"><label className="secondary-button feed-photo-button"><ImageIcon size={16}/> Add photo<input type="file" accept="image/*" hidden onChange={e=>setSelectedImage(e.target.files?.[0] || null)}/></label><button className="primary-button" onClick={publish} disabled={(!draft.trim()&&!selectedImage)||busy}><Send size={16} />{busy ? "Posting..." : "Post to the Circle"}</button></div></div>
        {imagePreview && <div className="feed-photo-preview"><img src={imagePreview} alt="Selected photo preview"/><button type="button" className="secondary-button" onClick={()=>setSelectedImage(null)}><X size={15}/> Remove photo</button></div>}
        {notice && <p className="feed-error">{notice}</p>}
      </div>}
      {isProduction && <p className="hero-subtitle">Review contestant posts and remove anything that breaks the rules.</p>}
      {loading ? <div className="empty-state"><strong>Loading the Circle Feed...</strong></div> : error ? <div className="contestant-notice error">{error}</div> : posts.length === 0 ? <div className="empty-state"><MessageCircle size={28} /><strong>No posts yet</strong><span>Be the first to share something with the Circle.</span></div> : (
        <div className="circle-feed-list">{posts.map((post) => (
          <article className={`feed-post panel ${post.is_production ? "feed-post-production" : ""}`} key={post.id}>
            <div className="feed-post-header">
              {post.is_production && !post.author_avatar_url ? <div className="feed-production-avatar"><ShieldCheck size={20} /></div> : <Avatar player={{ name: post.author_name || "JS REALITY", avatar_url: post.author_avatar_url }} size="small" />}
              <div className="feed-post-author"><strong>{post.author_name || (post.is_production ? "JS REALITY" : "Contestant")}</strong><small>{post.is_production ? "PRODUCTION" : "THE CIRCLE"} · {new Date(post.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</small></div>
              {post.is_production && <span className="production-tag">PRODUCTION</span>}
              {(isProduction || post.is_mine) && <button className="icon-button danger-button" onClick={() => onDelete(post.id)} aria-label="Delete post"><Trash2 size={17} /></button>}
            </div>
            {post.content && <p className="feed-post-content">{post.content}</p>}
            {post.image_path && imageUrls[String(post.id)] && <div className="feed-post-image-wrap"><img className="feed-post-image" src={imageUrls[String(post.id)]} alt={`Photo shared by ${post.author_name || "a contestant"}`} loading="lazy" /></div>}
            {post.image_path && !imageUrls[String(post.id)] && <div className="feed-error">Photo could not be loaded.</div>}
            <div className="feed-reactions" aria-label="Post reactions">
              <button type="button" className={`feed-reaction-button ${post.my_reaction === "like" ? "selected" : ""}`} onClick={() => react(post.id, "like")} disabled={!canReact || !onReact || Boolean(reactionBusy)} aria-pressed={post.my_reaction === "like"} title={canReact ? "Like this post" : "Sign in to react"}>👍 <span>{Number(post.likes || 0)}</span></button>
              <button type="button" className={`feed-reaction-button ${post.my_reaction === "dislike" ? "selected" : ""}`} onClick={() => react(post.id, "dislike")} disabled={!canReact || !onReact || Boolean(reactionBusy)} aria-pressed={post.my_reaction === "dislike"} title={canReact ? "Dislike this post" : "Sign in to react"}>👎 <span>{Number(post.dislikes || 0)}</span></button>
            </div>
            {!canReact && <small className="feed-reaction-login-note">Sign in to like or dislike posts.</small>}
          </article>
        ))}</div>
      )}
    </section>
  );
}

function CircleRatings() {
  const [state, setState] = useState(null);
  const [ranking, setRanking] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = async () => {
    const { data, error } = await supabase.rpc("get_my_circle_rating_state");
    if (error) setError(error.message);
    else {
      setError("");
      setState(data || null);
      if (data?.status === "open" && !data.submitted) {
        setRanking(old => {
          const players = data.players || [];
const oldIds = old.map(p => p.user_id).sort().join(",");
const newIds = players.map(p => p.user_id).sort().join(",");
return oldIds === newIds && old.length === players.length ? old : players;
        });
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
    const timer = window.setInterval(load, 5000);
    return () => window.clearInterval(timer);
  }, []);

  const movePlayer = (index, direction) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= ranking.length) return;
    setRanking(old => {
      const updated = [...old];
      [updated[index], updated[newIndex]] = [updated[newIndex], updated[index]];
      return updated;
    });
  };

  const submit = async () => {
    if (!state?.round?.id || busy) return;
    if (ranking.length !== (state.players || []).length) {
      setError("Please rank every active contestant.");
      return;
    }
    if (!window.confirm("Submit your final rankings? You cannot change them afterwards.")) return;
    setBusy(true); setError(""); setNotice("");
    const ratings = ranking.map((player, index) => ({
      target_user_id: player.user_id,
      score: ranking.length - index
    }));
    const { error } = await supabase.rpc("submit_circle_ratings", {
      p_round_id: state.round.id,
      p_ratings: ratings
    });
    if (error) setError(error.message);
    else { setNotice("Your rankings have been submitted successfully."); await load(); }
    setBusy(false);
  };

  if (loading) return <section className="panel circle-ratings-card"><strong>Loading rankings...</strong></section>;
  if (error && !state) return <section className="panel circle-ratings-card"><h2>Rankings</h2><div className="rating-alert error">{error}</div></section>;
  if (!state || state.status === "none") return <section className="panel circle-ratings-card"><div className="rating-heading"><div><div className="eyebrow">THE CIRCLE · YOUR NEXT MOVE</div><h2>Rankings</h2></div><span className="rating-status">NOT OPEN</span></div><p>There isn't a ranking round open right now. Production will notify the Circle when it's time to rank.</p></section>;

  if (state.status === "closed") return <section className="panel circle-ratings-card"><div className="rating-heading"><div><div className="eyebrow">THE CIRCLE · ROUND {state.round?.round_number}</div><h2>Rankings are closed</h2></div><span className="rating-status">CLOSED</span></div><p>Submissions have closed. Production will reveal the results when ready.</p></section>;

  if (state.status === "published") return <section className="panel circle-ratings-card"><div className="rating-heading"><div><div className="eyebrow">THE CIRCLE · ROUND {state.round?.round_number}</div><h2>Final rankings</h2></div><span className="rating-status published">RESULTS REVEALED</span></div><p>The Circle has spoken. Here are the final results and this round's Influencers.</p><div className="ranking-results-list">{(state.results || []).map(player => <div className={`ranking-result-row ${player.final_position <= 2 ? "influencer-result-row" : ""}`} key={player.user_id}><strong className="ranking-result-position">#{player.final_position}</strong><span>{player.profile_name}</span><strong>{player.total_points} pts</strong></div>)}</div></section>;

  if (state.submitted) return <section className="panel circle-ratings-card"><div className="rating-heading"><div><div className="eyebrow">THE CIRCLE · ROUND {state.round.round_number}</div><h2>Your rankings are locked in</h2></div><span className="rating-status open">SUBMITTED</span></div><div className="rating-success">✓ Your rankings have been submitted successfully. Results will be revealed by Production.</div></section>;

  return <section className="panel circle-ratings-card">
    <div className="rating-heading"><div><div className="eyebrow">THE CIRCLE · ROUND {state.round.round_number}</div><h2>Rank your fellow contestants</h2></div><span className="rating-status open">RANKINGS OPEN</span></div>
    <p>Arrange every other active contestant from your favourite at the top to your least favourite at the bottom.</p>
    <p className="ranking-instructions">Your first choice receives {ranking.length} points. Your last choice receives 1 point. Every position must be different.</p>
    <div className="rating-player-list ordered-ranking-list">{ranking.map((player, index) => <div className="rating-player-row ranking-player-row" key={player.user_id}>
      <div className="ranking-position">{index + 1}</div>
      <div className="rating-player-identity">{player.avatar_url ? <img src={player.avatar_url} alt=""/> : <span>{player.profile_name?.slice(0,1) || "?"}</span>}<strong>{player.profile_name}</strong></div>
      <div className="ranking-controls"><span className="ranking-points">{ranking.length - index} pts</span><button type="button" onClick={() => movePlayer(index, -1)} disabled={index === 0} aria-label={`Move ${player.profile_name} up`}>▲</button><button type="button" onClick={() => movePlayer(index, 1)} disabled={index === ranking.length - 1} aria-label={`Move ${player.profile_name} down`}>▼</button></div>
    </div>)}</div>
    {error && <div className="rating-alert error">{error}</div>}{notice && <div className="rating-success">{notice}</div>}
    <div className="rating-submit-row"><small>{ranking.length} contestants · No ties · No changes after submission</small><button className="primary-button" onClick={submit} disabled={busy || !ranking.length}>{busy ? "Submitting..." : "Submit my rankings"}</button></div>
  </section>;
}

function RankingCountdown({ isProduction }) {
  const [deadline, setDeadline] = useState(null);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    let alive = true;
    const load = async () => {
      const { data, error } = await supabase.rpc(isProduction ? "production_get_rating_rounds" : "get_my_circle_rating_state");
      if (!alive || error) return;
      let round = null;
      if (isProduction) round = (data?.rounds || []).find(item => item.status === "open");
      else if (data?.status === "open") round = data.round;
      setDeadline(round?.deadline_at || null);
    };
    load();
    const poll = window.setInterval(load, 10000);
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    return () => { alive = false; clearInterval(poll); clearInterval(tick); };
  }, [isProduction]);
  if (!deadline) return null;
  const remaining = Math.max(0, new Date(deadline).getTime() - now);
  const hours = Math.floor(remaining / 3600000);
  const minutes = Math.floor((remaining % 3600000) / 60000);
  const seconds = Math.floor((remaining % 60000) / 1000);
  return <div className={`ranking-countdown ${remaining === 0 ? "expired" : ""}`} aria-live="polite"><span>{remaining === 0 ? "RANKINGS CLOSED" : "RANKINGS CLOSE IN"}</span><strong>{String(hours).padStart(2,"0")}:{String(minutes).padStart(2,"0")}:{String(seconds).padStart(2,"0")}</strong></div>;
}

function ProductionCircleHome({ lobby, lobbyLoading, lobbyError, feedPosts, feedLoading, feedError, onFeedPost, onDeleteFeedPost, onReactFeedPost, onOpenProfile }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const publish = async () => {
    const text = announcement.trim(); if (!text || busy) return;
    setBusy(true); setNotice("");
    const result = await onFeedPost(text);
    if (result?.error) setNotice(result.error);
    else { setAnnouncement(""); setNotice("Official announcement published to the Circle Feed."); }
    setBusy(false);
  };
  const players = Array.isArray(lobby?.players) ? lobby.players : [];
  return <div className="page">
    <div className="eyebrow">JS REALITY </div><h1 className="hero-title">The Circle</h1>
    <p className="hero-subtitle">Production view · Current cast and Circle Feed.</p>
    <section className="panel circle-ratings-card production-cast-panel">
      <div className="section-heading"><div><h2>Contestants</h2></div><span className="count-pill">{players.length} contestants</span></div>
      {lobbyLoading ? <div className="empty-state"><strong>Loading the current cast...</strong><span>Retrieving contestant profiles.</span></div>
        : lobbyError ? <div className="rating-alert error">We couldn't load the current cast: {lobbyError}</div>
        : !lobby?.is_live ? <div className="empty-state"><strong>The season is not live</strong><span>The cast will appear here when the season is live.</span></div>
        : players.length === 0 ? <div className="empty-state"><strong>No contestants returned</strong><span>The public Circle lobby did not return any player profiles.</span></div>
        : <div className="circle-roster-grid production-player-grid">
            {players.map((player, index) => {
              const playerName = player.name || player.profile_name || "Contestant";
              const manualStatus = String(player.manual_influencer_status || player.manualInfluencerStatus || "").toLowerCase();
              const isInfluencer = manualStatus === "contestant" || manualStatus === "safe"
                ? false
                : manualStatus === "influencer"
                  ? true
                  : Boolean(player.is_influencer || player.isInfluencer || player.influencer_status === "influencer");
              const status = player.is_blocked ? "BLOCKED" : isInfluencer ? "INFLUENCER" : "SAFE";
              return <article className="circle-roster-card" key={player.id || player.user_id || player.name || index}>
                <button type="button" className="circle-roster-photo" onClick={() => player.username && onOpenProfile?.(player.username)} disabled={!player.username} aria-label={`View ${playerName}'s profile`}><Avatar player={player} size="large" /></button>
                <button type="button" className="circle-roster-name" onClick={() => player.username && onOpenProfile?.(player.username)} disabled={!player.username}>{playerName}</button>
                <span className={`circle-roster-status ${status.toLowerCase()}`}>{status}</span>
              </article>;
            })}
          </div>}
    </section>
    <CircleFeed
  posts={feedPosts}
  loading={feedLoading}
  error={feedError}
  onPost={onFeedPost}
  onDelete={onDeleteFeedPost}
  onReact={onReactFeedPost}
  isProduction
  canPost
/>
  </div>;
}

function RankingsPage({ isProduction }) {
  return <div className="page narrow-page"><div className="eyebrow">THE CIRCLE · GAME RESULTS</div><h1 className="hero-title">Rankings</h1><p className="hero-subtitle">Ratings rounds, published results and the Influencers of each round.</p>{isProduction ? <ProductionRatings seasonStatus="live"/> : <CircleRatings/>}</div>;
}

function InfluencersRoom({ isProduction }) {
  const [state,setState]=useState(null);
  const [messages,setMessages]=useState([]);
  const [draft,setDraft]=useState("");
  const [picks,setPicks]=useState([]);
  const [selectedTargets,setSelectedTargets]=useState({});
  const [currentUserId,setCurrentUserId]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");

  const load=async()=>{
    const {data,error}=await supabase.rpc(isProduction?"production_get_influencers_room":"get_influencers_room_state");
    if(error){setError(error.message);return;}
    setError("");
    setState(data||{});
    setMessages(data?.messages||[]);

    if(isProduction || data?.is_influencer){
      const {data:pickRows,error:pickError}=await supabase.rpc("get_influencer_block_picks");
      if(pickError){setError(pickError.message);return;}
      const rows=Array.isArray(pickRows)?pickRows:[];
      setPicks(rows);
      setSelectedTargets(old=>{
        const next={...old};
        rows.forEach(row=>{
          if(next[row.influencer_user_id]===undefined) next[row.influencer_user_id]=row.target_user_id;
        });
        return next;
      });
    } else {
      setPicks([]);
    }
  };

  useEffect(()=>{
    supabase.auth.getUser().then(({data})=>setCurrentUserId(data?.user?.id||null));
    load();
    const t=setInterval(load,4000);
    return()=>clearInterval(t);
  },[isProduction]);

  const send=async()=>{
    if(!draft.trim()||busy)return;
    setBusy(true);
    const {error}=await supabase.rpc("send_influencers_room_message",{p_content:draft.trim()});
    if(error)setError(error.message);
    else{setDraft("");await load();}
    setBusy(false);
  };

  const vote=async()=>{
    const target=selectedTargets[currentUserId];
    if(!target||busy)return;
    setBusy(true);
    setError("");
    setNotice("");
    const {error}=await supabase.rpc("submit_influencer_block_vote",{p_target_user_id:target});
    if(error)setError(error.message);
    else{setNotice("Your pick has been saved. Both Influencers can see the selections.");await load();}
    setBusy(false);
  };

  const confirm = async () => {
    if (!state?.decision?.id || busy) return;
    if (!window.confirm("Confirm the Influencers’ agreed blocking decision?")) return;
    setBusy(true);
    const { error } = await supabase.rpc(
      "production_confirm_influencer_block",
      { p_decision_id: state.decision.id }
    );
    if (error) {
      setError(error.message);
    } else {
      setNotice("The Influencers’ decision has been confirmed by Production.");
      await sendDiscordNotification(
        "🚫 **A CONTESTANT HAS BEEN BLOCKED!**\n\nThe Influencers have made their decision. A contestant has been blocked from The Circle!"
      );
      await load();
    }
    setBusy(false);
  };

  const influencers=state?.influencers||[];
  const eligibleTargets=state?.eligible_targets||[];
  const decisionLocked=["pending_confirmation","confirmed"].includes(state?.decision?.status);

  return <div className="page narrow-page">
    <div className="eyebrow">THE CIRCLE · PRIVATE ROOM</div>
    <h1 className="hero-title">Influencers’ Room</h1>
    <p className="hero-subtitle">A private space for the current Influencers to discuss their blocking decision.</p>
    {error&&<div className="rating-alert error">{error}</div>}
    {notice&&<div className="rating-success">{notice}</div>}
    {!state?.available || (!isProduction && !state?.is_influencer) ? <section className="panel circle-ratings-card"><h2>{state?.available ? "Influencers only" : "The room is closed"}</h2><p>{state?.available ? "This private room is only visible to the two current Influencers." : "The Influencers’ Room opens once the ratings results have been published."}</p></section> : <>
      <section className="panel circle-ratings-card">
        <div className="rating-heading"><h2>{isProduction?"Production · Room monitoring":"Current Influencers"}</h2><span className="rating-status published">PRIVATE</span></div>
        <div className="influencer-result-grid">{influencers.map((p,i)=><div className="influencer-result" key={p.user_id}><Crown/><span>INFLUENCER {i+1}</span><strong>{p.profile_name}</strong></div>)}</div>

        <div className="influencer-room-messages">{messages.map(m=><article className="message contestant-message" key={m.id}><div className="message-meta"><strong>{m.profile_name}</strong><time>{new Date(m.created_at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</time></div><p>{m.content}</p></article>)}{!messages.length&&<div className="empty-state"><strong>No messages yet</strong><span>Start the discussion.</span></div>}</div>
        {!isProduction&&state.is_influencer&&<div className="composer influencer-room-composer"><input value={draft} maxLength={1000} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder="Discuss your decision..."/><button className="send-button" onClick={send} disabled={!draft.trim()||busy}><Send size={17}/></button></div>}

        <div className="influencer-block-vote influencer-two-picks">
          <h3>Blocking picks</h3>
          <p>Each Influencer chooses one contestant. Both picks are visible here. The block only goes to Production when both picks match.</p>
          <div className="influencer-pick-grid">
            {influencers.map((influencer,index)=>{
              const savedPick=picks.find(p=>p.influencer_user_id===influencer.user_id);
              const isOwnPick=currentUserId===influencer.user_id;
              const selected=selectedTargets[influencer.user_id]||savedPick?.target_user_id||"";
              return <div className="influencer-pick-card" key={influencer.user_id}>
                <div className="influencer-pick-card-heading"><Crown size={18}/><span>INFLUENCER {index+1}</span></div>
                <strong className="influencer-pick-name">{influencer.profile_name}</strong>
                {isOwnPick ? <>
                  <label htmlFor={`influencer-pick-${influencer.user_id}`}>Your blocking pick</label>
                  <select id={`influencer-pick-${influencer.user_id}`} value={selected} disabled={busy||decisionLocked} onChange={e=>setSelectedTargets(old=>({...old,[influencer.user_id]:e.target.value}))}>
                    <option value="">Choose a contestant...</option>
                    {eligibleTargets.map(p=><option key={p.user_id} value={p.user_id}>{p.profile_name}</option>)}
                  </select>
                  <button type="button" className="primary-button" disabled={!selected||busy||decisionLocked} onClick={vote}>{savedPick?"Update my pick":"Save my pick"}</button>
                </> : <div className="influencer-pick-status">{savedPick ? <><small>SELECTED CONTESTANT</small><strong>{savedPick.target_name}</strong></> : <span>Waiting for {influencer.profile_name} to choose...</span>}</div>}
              </div>;
            })}
          </div>
          {picks.length===2&&picks[0].target_user_id===picks[1].target_user_id&&<div className="rating-success">Both Influencers have selected {picks[0].target_name}. Awaiting Production confirmation.</div>}
        </div>

        {isProduction&&<div className="influencer-production-review"><h3>Production review</h3>{state.decision?<><p>Agreed target: <strong>{state.decision.target_profile_name||"Contestant"}</strong></p><p>Status: <strong>{state.decision.status}</strong></p>{state.decision.status==="pending_confirmation"&&<button className="primary-button" disabled={busy} onClick={confirm}>Confirm blocking decision</button>}</>:<p>The Influencers have not agreed on a blocking decision yet.</p>}</div>}
      </section>
    </>}
    <style>{`
      .influencer-two-picks{margin-top:22px}
      .influencer-pick-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:16px}
      .influencer-pick-card{display:flex;flex-direction:column;gap:10px;min-width:0;padding:17px;border:1px solid rgba(139,124,255,.24);border-radius:15px;background:linear-gradient(155deg,rgba(139,124,255,.09),rgba(12,20,34,.8))}
      .influencer-pick-card-heading{display:flex;align-items:center;gap:8px;color:#b8aaff;font-size:10px;font-weight:900;letter-spacing:.1em}
      .influencer-pick-name{font-size:16px}
      .influencer-pick-card label{font-size:11px;color:var(--muted,#9baac0);font-weight:750}
      .influencer-pick-card select{width:100%;min-height:43px;padding:0 10px;border:1px solid var(--border,rgba(255,255,255,.16));border-radius:9px;background:#101b2b;color:inherit;font:inherit}
      .influencer-pick-card .primary-button{width:100%;justify-content:center}
      .influencer-pick-status{display:flex;flex-direction:column;justify-content:center;gap:6px;min-height:75px;padding:12px;border-radius:10px;background:rgba(255,255,255,.04)}
      .influencer-pick-status small{font-size:9px;font-weight:900;letter-spacing:.1em;color:#9baac0}
      .influencer-pick-status strong{font-size:17px}
      .influencer-pick-status span{font-size:12px;color:#9baac0}
      @media(max-width:600px){.influencer-pick-grid{grid-template-columns:1fr}}
    `}</style>
  </div>;
}

 function CirclePage({ lobby, loading, error, isSpectator, setActiveTab, onOpenProfile, feedPosts, feedLoading, feedError, onFeedPost, onDeleteFeedPost, onReactFeedPost }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [activitySearch, setActivitySearch] = useState("");
  const [eventSearch, setEventSearch] = useState("");
  const [eventTypeFilter, setEventTypeFilter] = useState("all");

  if (loading) {
    return <div className="page"><div className="empty-state"><strong>Opening your Circle...</strong><span>Loading your profiles.</span></div></div>;
  }

  if (error) {
    return <div className="page narrow-page"><div className="eyebrow">JS REALITY · SEASON 03</div><h1 className="hero-title">The Circle</h1><div className="contestant-notice error">We couldn't load your Circle right now: {error}</div></div>;
  }

  if (!lobby?.is_live) {
    return (
      <div className="page narrow-page">
        <div className="eyebrow">JS REALITY · SEASON 03</div>
        <h1 className="hero-title">The Circle</h1>
        <div className="season-status"><span /> SEASON PREPARATION</div>
        <section className="welcome-card">
          <Sparkles size={35} />
          <div><h2>Your Circle is getting ready.</h2><p>Production is preparing the season. Your Circle profiles and conversations will open here when the season officially launches.</p></div>
        </section>
      </div>
    );
  }

  if (!lobby.in_cast && !isSpectator) {
    return (
      <div className="page narrow-page">
        <div className="eyebrow">JS REALITY · SEASON 03</div>
        <h1 className="hero-title">The Circle</h1>
        <div className="info-note"><ShieldCheck size={19} /><span>This account is not part of the active cast. Please contact Production if you think this is incorrect.</span></div>
      </div>
    );
  }

  const players = lobby.players || [];
  const ownProfile = lobby.own_profile;
  const filtered = players.filter((player) =>
    player.name.toLowerCase().includes(search.toLowerCase()) &&
    (filter === "all" || (filter === "me" ? player.is_me : !player.is_me))
  );

  return (
    <div className="page">
      <div className="eyebrow">JS REALITY · SEASON 03</div>
      <h1 className="hero-title">The Circle</h1>
      <p className="hero-subtitle">{isSpectator ? "View the current cast and their Circle profiles." : `Welcome to your Circle, ${ownProfile?.name || "Contestant"}.`}</p>
      
      <div className="section-divider" />
      <div className="section-heading"><h2>Meet your Circle</h2><span className="count-pill">{players.length} contestants</span></div>
      <div className="player-tools">
        
      </div>
      <div className="circle-roster-grid">
        {filtered.map((player) => {
          const manualStatus = String(player.manual_influencer_status || player.manualInfluencerStatus || "").toLowerCase();
          const isInfluencer = manualStatus === "contestant" || manualStatus === "safe"
            ? false
              : manualStatus === "influencer"
                ? true
                  : Boolean(player.is_influencer || player.isInfluencer || player.influencer_status === "influencer");
          const status = player.is_blocked ? "BLOCKED" : isInfluencer ? "INFLUENCER" : "SAFE";
          return <article className={`circle-roster-card ${player.is_me ? "my-circle-card" : ""}`} key={player.id || player.name}>
            <button type="button" className="circle-roster-photo" onClick={() => player.username && onOpenProfile?.(player.username)} disabled={!player.username} aria-label={`View ${player.name}'s profile`}><Avatar player={player} size="large" /></button>
            <button type="button" className="circle-roster-name" onClick={() => player.username && onOpenProfile?.(player.username)} disabled={!player.username}>{player.name}</button>
            <span className={`circle-roster-status ${status.toLowerCase()}`}>{status}</span>
          </article>;
        })}
      </div>
      {filtered.length === 0 && <div className="empty-state"><strong>No contestants found</strong><span>Try another name or filter.</span></div>}
    <CircleFeed
  posts={feedPosts}
  loading={feedLoading}
  error={feedError}
  onPost={onFeedPost}
  onDelete={onDeleteFeedPost}
  onReact={onReactFeedPost}
  canPost={Boolean(ownProfile)}
  userId={ownProfile?.user_id || null}
/>
</div>
  );
}

function Stat({ icon: Icon, number, label }) {
  return <div className="stat-item"><div className="stat-icon"><Icon size={25} /></div><div><strong>{number}</strong><span>{label}</span></div></div>;
}

const PROFILE_TEXT_FIELDS = [
  ["age", "Age", "number", "Your age"],
  ["location", "Location", "text", "Where you're based"],
  ["interests", "Interests & hobbies", "textarea", "What do you enjoy doing?"],
  ["occupation", "Occupation", "text", "What do you do?"],
  ["favourite_music", "Favourite music", "textarea", "Artists, genres or songs you love"],
  ["favourite_films_tv", "Favourite films & TV shows", "textarea", "Your favourites"],
  ["interesting_facts", "Three interesting facts", "textarea", "Share three things people might not know"],
  ["personality", "Describe your personality", "text", "A few words that describe you"],
  ["favourite_quote", "Favourite quote / personal motto", "textarea", "A quote you live by"],
  ["things_i_love", "Three things I love", "textarea", "List three things you love"],
  ["unknown_fact", "You wouldn't know this about me...", "textarea", "A fun fact about you"],
  ["ideal_night", "My ideal night", "textarea", "Describe your perfect night"],
  ["ask_me_about", "Ask me about", "text", "Topics you could talk about for hours"],
];

async function resolveCircleMedia(value) {
  if (!value || typeof value !== "string") return "";
  if (/^https:\/\//i.test(value)) return value;
  const { data, error } = await supabase.storage.from("circle-profile-media").createSignedUrl(value, 60);
  return error ? "" : (data?.signedUrl || "");
}

function ProfilePage({ profile, loading, onSave, userId }) {
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState("");
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("success");
  const [previewAvatar, setPreviewAvatar] = useState("");
  const [previewBanner, setPreviewBanner] = useState("");

  useEffect(() => {
    if (!profile) return;
    setForm({
      profile_name: profile.profile_name || profile.name || "", bio: profile.bio || "",
      avatar_url: profile.avatar_url || "", banner_url: profile.banner_url || "",
      gallery: Array.isArray(profile.gallery) ? profile.gallery : [],
      social_links: profile.social_links && typeof profile.social_links === "object" ? profile.social_links : {},
      ...Object.fromEntries(PROFILE_TEXT_FIELDS.map(([key]) => [key, profile[key] ?? ""]))
    });
    let alive = true;
    Promise.all([resolveCircleMedia(profile.avatar_url), resolveCircleMedia(profile.banner_url)]).then(([a,b]) => {
      if (alive) { setPreviewAvatar(a); setPreviewBanner(b); }
    });
    return () => { alive = false; };
  }, [profile]);

  const setField = (key, value) => setForm(old => ({ ...old, [key]: value }));
  const uploadMedia = async (file, kind) => {
    if (!file || !userId) return;
    if (!file.type.startsWith("image/")) { setNoticeType("error"); setNotice("Please choose an image file."); return; }
    if (file.size > 8 * 1024 * 1024) { setNoticeType("error"); setNotice("Images must be 8 MB or smaller."); return; }
    setUploading(kind); setNotice("");
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${userId}/${kind}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("circle-profile-media").upload(path, file, { upsert: false, contentType: file.type, cacheControl: "60" });
    if (error) { setNoticeType("error"); setNotice(error.message); setUploading(""); return; }
    if (kind === "gallery") {
      setField("gallery", [...(form.gallery || []), path].slice(0, 10));
    } else {
      setField(kind === "avatar" ? "avatar_url" : "banner_url", path);
      const url = await resolveCircleMedia(path);
      if (kind === "avatar") setPreviewAvatar(url); else setPreviewBanner(url);
    }
    setUploading("");
  };

  const submit = async event => {
    event.preventDefault(); setNotice("");
    if (!(form.profile_name || "").trim()) { setNoticeType("error"); setNotice("Your Circle name is required."); return; }
    if ((form.profile_name || "").trim().length > 30) { setNoticeType("error"); setNotice("Your Circle name must be 30 characters or fewer."); return; }
    if ((form.bio || "").length > 160) { setNoticeType("error"); setNotice("Your bio must be 160 characters or fewer."); return; }
    if (form.gallery?.length > 10) { setNoticeType("error"); setNotice("You can add up to 10 gallery photos."); return; }
    setSaving(true);
    const payload = { ...form, profile_name: form.profile_name.trim(), bio: (form.bio || "").trim(), age: form.age === "" ? null : Number(form.age) };
    const result = await onSave(payload);
    setSaving(false); setNoticeType(result?.error ? "error" : "success");
    setNotice(result?.error || "Your Circle profile has been updated.");
  };

  if (loading) return <div className="page"><div className="empty-state"><strong>Loading your profile...</strong><span>Retrieving your Circle identity.</span></div></div>;
  if (!profile) return <div className="page narrow-page"><div className="eyebrow">YOUR CIRCLE IDENTITY</div><h1>My Profile</h1><div className="info-note"><ShieldCheck size={19} /><span>Your Circle profile is available to contestants selected for the season. If you believe this is an error, contact Production.</span></div></div>;

  return <div className="page circle-profile-page"><div className="eyebrow">YOUR CIRCLE IDENTITY</div><h1>My Profile</h1><p className="hero-subtitle">Build a profile that lets everyone get to know the person behind your Circle name.</p>
    <section className="public-profile-card panel"><div className="public-profile-banner" style={previewBanner ? {backgroundImage:`url("${previewBanner}")`} : {}}><span>YOUR CIRCLE PROFILE</span></div><div className="public-profile-intro"><div className="public-profile-avatar">{previewAvatar ? <img src={previewAvatar} alt="Profile"/> : (form.profile_name || "?").slice(0,1).toUpperCase()}</div><div><h2>{form.profile_name || "Your Circle name"}</h2><p>{form.bio || "Your bio will appear on your public profile."}</p><small>Contestant</small></div></div></section>
    <form className="circle-profile-editor panel" onSubmit={submit}>
      <div className="section-heading"><div><h2>Edit your profile</h2><p>Everything here is visible on your public contestant profile.</p></div></div>
      <label htmlFor="circle-profile-name">Circle name</label><input id="circle-profile-name" className="circle-profile-input" value={form.profile_name || ""} onChange={e=>setField("profile_name",e.target.value)} maxLength={30} required/><div className="profile-field-caption">{(form.profile_name || "").length}/30 characters</div>
      <label htmlFor="circle-profile-bio">Bio</label><textarea id="circle-profile-bio" className="circle-profile-input circle-profile-textarea" value={form.bio || ""} onChange={e=>setField("bio",e.target.value)} maxLength={160} rows={3}/><div className="profile-field-caption">{(form.bio || "").length}/160 characters</div>
      <div className="profile-upload-grid">
        <div><label>Profile picture</label><label className="profile-upload-button"><ImageIcon size={16}/>{uploading === "avatar" ? "Uploading..." : "Upload profile picture"}<input type="file" accept="image/*" disabled={Boolean(uploading)} onChange={e=>{uploadMedia(e.target.files?.[0],"avatar");e.target.value="";}}/></label></div>
        <div><label>Banner picture</label><label className="profile-upload-button"><ImageIcon size={16}/>{uploading === "banner" ? "Uploading..." : "Upload banner"}<input type="file" accept="image/*" disabled={Boolean(uploading)} onChange={e=>{uploadMedia(e.target.files?.[0],"banner");e.target.value="";}}/></label></div>
      </div>
      <div className="profile-field-caption">JPG, PNG or WEBP · Maximum 8 MB each. Images are stored privately and only shared while your season profile is visible.</div>
      <div className="profile-editor-divider"><h3>Get to know me</h3></div>
      {PROFILE_TEXT_FIELDS.map(([key,label,type,placeholder])=><div className="profile-editor-field" key={key}><label htmlFor={`circle-${key}`}>{label}</label>{type === "textarea" ? <textarea id={`circle-${key}`} className="circle-profile-input circle-profile-textarea" rows={3} value={form[key] ?? ""} onChange={e=>setField(key,e.target.value)} placeholder={placeholder}/> : <input id={`circle-${key}`} className="circle-profile-input" type={type} min={type === "number" ? 1 : undefined} max={type === "number" ? 120 : undefined} value={form[key] ?? ""} onChange={e=>setField(key,e.target.value)} placeholder={placeholder}/>}</div>)}
      <div className="profile-editor-divider"><h3>Social links</h3><p>Optional links to your public social accounts.</p></div>
      {["instagram","tiktok","x","other"].map(key=><div className="profile-editor-field" key={key}><label htmlFor={`social-${key}`}>{key === "x" ? "X / Twitter" : key[0].toUpperCase()+key.slice(1)}</label><input id={`social-${key}`} className="circle-profile-input" type="url" value={form.social_links?.[key] || ""} placeholder="https://" onChange={e=>setForm(old=>({...old,social_links:{...(old.social_links||{}),[key]:e.target.value}}))}/></div>)}
      <div className="profile-editor-divider"><h3>Photo gallery</h3><p>Add up to 10 photos. Select a photo to remove it.</p></div>
      <div className="profile-gallery-editor">{(form.gallery || []).map((path,index)=><GalleryEditorImage key={`${path}-${index}`} path={path} onRemove={()=>setField("gallery",form.gallery.filter((_,i)=>i!==index))}/>)}</div>
      {(form.gallery || []).length < 10 && <label className="profile-upload-button"><Plus size={16}/>{uploading === "gallery" ? "Uploading..." : `Add gallery photo (${(form.gallery || []).length}/10)`}<input type="file" accept="image/*" disabled={Boolean(uploading)} onChange={e=>{uploadMedia(e.target.files?.[0],"gallery");e.target.value="";}}/></label>}
      {notice && <div className={`profile-save-notice ${noticeType}`}>{notice}</div>}
      <div className="profile-save-row"><span>Your login details and real identity are never shown publicly.</span><button className="primary-button" type="submit" disabled={saving || Boolean(uploading)}>{saving ? "Saving..." : <><Save size={16}/> Save profile</>}</button></div>
    </form>
    <div className="info-note"><ShieldCheck size={19}/><span>Production can manage your account. Your public profile is hidden automatically if you are blocked from the current season.</span></div>
  </div>;
}

function GalleryEditorImage({ path, onRemove }) {
  const [url,setUrl] = useState("");
  useEffect(()=>{let alive=true;resolveCircleMedia(path).then(value=>{if(alive)setUrl(value);});return()=>{alive=false;};},[path]);
  return <button type="button" className="profile-gallery-editor-item" onClick={onRemove} title="Remove photo">{url?<img src={url} alt="Gallery"/>:<span>Loading</span>}<i>×</i></button>;
}

function PublicProfilePage({ username, onBack }) {
  const [profile,setProfile] = useState(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [media,setMedia] = useState({});
  const [lightbox,setLightbox] = useState("");
  useEffect(()=>{
    let alive=true;
    const load=async()=>{
      setLoading(true);setError("");setProfile(null);
      const {data,error}=await supabase.rpc("get_public_circle_profile",{p_username:username});
      if(!alive)return;
      if(error){setError(error.message || "This profile is unavailable.");setLoading(false);return;}
      if(!data){setError("This contestant profile is unavailable.");setLoading(false);return;}
      setProfile(data);
      const values=[data.avatar_url,data.banner_url,...(Array.isArray(data.gallery)?data.gallery:[])].filter(Boolean);
      const resolved=await Promise.all(values.map(async value=>[value,await resolveCircleMedia(value)]));
      if(alive){setMedia(Object.fromEntries(resolved.filter(([,url])=>url)));setLoading(false);}
    };
    load();return()=>{alive=false;};
  },[username]);
  if(loading)return <div className="page narrow-page"><div className="empty-state"><strong>Loading contestant profile...</strong></div></div>;
  if(error || !profile)return <div className="page narrow-page public-profile-unavailable"><button className="text-back-button" onClick={onBack}><ArrowLeft size={16}/> Back to The Circle</button><div className="eyebrow">JS REALITY · THE CIRCLE</div><h1>Profile unavailable</h1><p>{error || "This contestant profile is no longer available."}</p></div>;
  const gallery=(profile.gallery||[]).map(path=>media[path]).filter(Boolean);
  const sections=[
    ["About me",[["Age",profile.age], ["Location",profile.location], ["Occupation",profile.occupation], ["Personality",profile.personality]]],
    ["My interests",[["Interests & hobbies",profile.interests], ["Favourite music",profile.favourite_music], ["Favourite films & TV",profile.favourite_films_tv]]],
    ["A little more about me",[["Three interesting facts",profile.interesting_facts], ["Favourite quote / motto",profile.favourite_quote], ["Three things I love",profile.things_i_love], ["You wouldn't know this about me...",profile.unknown_fact], ["My ideal night",profile.ideal_night], ["Ask me about",profile.ask_me_about]]]
  ];
  const social=Object.entries(profile.social_links||{}).filter(([,url])=>typeof url==="string" && /^https:\/\//i.test(url));
  return <div className="page public-profile-page"><button className="text-back-button" onClick={onBack}><ArrowLeft size={16}/> Back to The Circle</button>
    <section className="public-profile-card panel"><div className="public-profile-banner" style={media[profile.banner_url]?{backgroundImage:`url("${media[profile.banner_url]}")`}:{}}></div><div className="public-profile-intro"><div className="public-profile-avatar">{media[profile.avatar_url]?<img src={media[profile.avatar_url]} alt={`${profile.name} profile`}/>:String(profile.name||"?").slice(0,1).toUpperCase()}</div><div><h1>{profile.name}</h1><p>{profile.bio || ""}</p></div></div></section>
    {sections.map(([title,items])=>{const visible=items.filter(([,value])=>value!==null&&value!==undefined&&String(value).trim()!=="");return visible.length?<section className="public-profile-section panel" key={title}><h2>{title}</h2><div className="public-profile-facts">{visible.map(([label,value])=><div className="public-profile-fact" key={label}><span>{label}</span><p>{value}</p></div>)}</div></section>:null;})}
    {gallery.length>0&&<section className="public-profile-section panel"><h2>Photo gallery</h2><div className="public-profile-gallery">{gallery.map((url,i)=><button key={`${url}-${i}`} onClick={()=>setLightbox(url)}><img src={url} alt={`${profile.name} gallery ${i+1}`}/></button>)}</div></section>}
    {social.length>0&&<section className="public-profile-section panel"><h2>Find me online</h2><div className="public-profile-socials">{social.map(([key,url])=><a key={key} href={url} target="_blank" rel="noreferrer">{key === "x" ? "X / Twitter" : key[0].toUpperCase()+key.slice(1)}</a>)}</div></section>}
    {lightbox&&<div className="profile-lightbox" role="dialog" aria-modal="true" onClick={()=>setLightbox("")}><button aria-label="Close photo" onClick={()=>setLightbox("")}><X/></button><img src={lightbox} alt="Enlarged gallery photo"/></div>}
  </div>;
}

function UpdatesPage() {
  return <div className="page narrow-page"><div className="eyebrow">FROM THE PRODUCTION TEAM</div><h1>Updates</h1><p className="hero-subtitle">Important announcements from JS Reality.</p>
    <ProductionMessage message={{ time: "TODAY · 19:30", text: "Welcome to JS Reality: The Circle. Keep an eye on this page for official announcements, schedules and important game information." }} />
    <ProductionMessage message={{ time: "YESTERDAY · 18:00", text: "The Circle is officially open. Please complete your profile and familiarise yourself with the rules before the first ratings ceremony." }} />
  </div>;
}

function RulesPage() {
  const rules = ["Respect every contestant. Bullying, harassment and discriminatory behaviour are not permitted.", "Do not share screenshots or private conversations outside the game unless Production has explicitly authorised it.", "Do not use bots, automation or outside assistance to gain an unfair advantage.", "Production decisions, including blocking and game rulings, must be respected.", "Private and group chats are private to their participants, but authorised Production members may review in-game conversations for moderation and game administration."];
  return <div className="page narrow-page"><div className="eyebrow">PLAY FAIR · PLAY YOUR GAME</div><h1>Rules</h1><p className="hero-subtitle">The rules every Circle contestant must follow.</p><div className="rules-list">{rules.map((rule, i) => <div className="rule-item panel" key={rule}><span>{String(i + 1).padStart(2, "0")}</span><p>{rule}</p></div>)}</div></div>;
}


function ProductionRatings({ seasonStatus }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [duration, setDuration] = useState(24);
  const load = async () => {
    const { data, error } = await supabase.rpc("production_get_rating_rounds");
    if (error) setError(error.message);
    else { setError(""); setData(data || { active_cast_count: 0, rounds: [] }); }
    setLoading(false);
  };
  useEffect(() => { load(); const timer = window.setInterval(load, 5000); return () => window.clearInterval(timer); }, []);
  const start = async () => {
  setBusy(true);
  setError("");
  setNotice("");

  const { error } = await supabase.rpc("production_start_rating_round");

  if (error) {
    setError(error.message);
  } else {
    setNotice("A new ratings round is now open.");

    await sendDiscordNotification(
      "📊 **RANKINGS ARE NOW OPEN!**\n\nHead to The Circle and submit your ratings!"
    );

    await load();
  }

  setBusy(false);
};
  const close = async id => {
  if (!window.confirm("Close ratings and calculate the two Influencers? Contestants will no longer be able to submit ratings.")) return;

  setBusy(true);
  setError("");
  setNotice("");

  const { error } = await supabase.rpc("production_close_rating_round", {
    p_round_id: id
  });

  if (error) {
    setError(error.message);
  } else {
    setNotice("Ratings closed. The two Influencers have been revealed to the Circle.");

    await sendDiscordNotification(
      "🔒 **RANKINGS ARE NOW CLOSED!**\n\nThe results are in and the **NEW INFLUENCERS** have been revealed! Head to The Circle to see the results."
    );

    await load();
  }

  setBusy(false);
};
  const reveal = async id => {
    if (!window.confirm("Reveal the full ranking results and announce the top two Influencers to the Circle?")) return;
    setBusy(true); setError(""); setNotice("");
    const { error } = await supabase.rpc("production_reveal_rating_round", { p_round_id: id });
    if (error) setError(error.message); else { setNotice("The full leaderboard and two Influencers have been revealed."); await load(); }
    setBusy(false);
  };
  const rounds = data?.rounds || [];
  const openRound = rounds.find(r => r.status === "open");
  const closedRound = rounds.find(r => r.status === "closed");
  const latest = rounds[0];
  return <section className="panel production-compose ratings-admin">
    <div className="section-heading"><div><div className="eyebrow">GAME MANAGEMENT</div><h2>Rankings &amp; Influencers</h2><p>Open rankings, monitor submissions, close the round and reveal the full leaderboard when ready.</p></div><span className="production-tag">PRODUCTION ONLY</span></div>
    {loading ? <div className="empty-state"><strong>Loading rankings...</strong></div> : <>
      <div className="ratings-admin-summary"><div><strong>{data?.active_cast_count || 0}</strong><span>Active cast members</span></div><div><strong>{openRound ? `${openRound.submitted_count}/${openRound.required_count}` : "—"}</strong><span>Submitted</span></div><div><strong>{latest?.round_number || "—"}</strong><span>Latest round</span></div></div>
      {openRound ? <div className="ratings-round-card"><div><span className="rating-status open">ROUND {openRound.round_number} · OPEN</span><h3>Rankings are underway</h3><p>{openRound.submitted_count} of {openRound.required_count} contestants have submitted.</p><p className="ranking-deadline-text">Deadline: {openRound.deadline_at ? new Date(openRound.deadline_at).toLocaleString() : "Not set"}</p>

<div className="ranking-submission-tracker">
  <div className="ranking-tracker-heading">
    <h4>Contestant submissions</h4>
    <strong>
      {openRound.submitted_count}/{openRound.required_count} submitted
    </strong>
  </div>

  <div className="ranking-submission-list">
    {(openRound.submission_statuses || []).map(person => (
      <div className="ranking-submission-person" key={person.user_id}>
        <div className="ranking-submission-person-info">
          {person.avatar_url ? (
            <img src={person.avatar_url} alt="" />
          ) : (
            <div className="ranking-submission-avatar">
              {person.profile_name?.charAt(0)?.toUpperCase()}
            </div>
          )}
          <span>{person.profile_name}</span>
        </div>

        <span className={`ranking-submission-status ${person.submitted ? "submitted" : "not-submitted"}`}>
          {person.submitted ? "✓ SUBMITTED" : "✕ NOT SUBMITTED"}
        </span>
      </div>
    ))}
  </div>
</div>
</div><button className="primary-button" disabled={busy} onClick={() => close(openRound.id)}>{busy ? "Please wait..." : "Close submissions & calculate results"}</button><small>You can close submissions at any time. Any missing submissions will not count.</small></div>
      : closedRound ? <div className="ratings-round-card"><div><span className="rating-status">ROUND {closedRound.round_number} · CLOSED</span><h3>Results are ready</h3><p>Submissions are closed. The results are hidden from contestants until you reveal them.</p></div><button className="primary-button" disabled={busy} onClick={() => reveal(closedRound.id)}>{busy ? "Please wait..." : "Reveal results & Influencers"}</button></div>
      : <div className="ratings-round-card"><div><h3>{data?.active_cast_count >= 2 ? "Ready to open rankings?" : "At least two active cast members are required."}</h3><p>Contestants rank every other active contestant. First place receives the most points; last place receives one point.</p>{seasonStatus !== "live" && <small className="ratings-prerequisite">The season must be launched before rankings can start.</small>}</div><div className="ranking-open-controls"><label>Ranking duration<select value={duration} onChange={e => setDuration(Number(e.target.value))}><option value={1}>1 hour</option><option value={2}>2 hours</option><option value={6}>6 hours</option><option value={12}>12 hours</option><option value={24}>24 hours</option><option value={36}>36 hours</option><option value={48}>48 hours</option><option value={72}>72 hours</option><option value={168}>7 days</option></select></label><button className="primary-button" disabled={busy || (data?.active_cast_count || 0) < 2 || seasonStatus !== "live"} onClick={start}>{busy ? "Opening..." : "Open ranking round"}</button></div></div>}
      {latest?.status === "published" && <div className="admin-influencers"><h3>Round {latest.round_number} · Final leaderboard</h3><div className="ranking-results-list">{(latest.results || []).map(p => <div className={`ranking-result-row ${p.final_position <= 2 ? "influencer-result-row" : ""}`} key={p.user_id}><strong className="ranking-result-position">#{p.final_position}</strong><span>{p.profile_name}</span><strong>{p.total_points} pts</strong></div>)}</div><p className="ranking-top-two-note">The top two contestants are this round's Influencers.</p></div>}
      {rounds.length > 0 && <div className="ratings-history"><h3>Ranking history</h3>{rounds.map(r => <div className="ratings-history-row" key={r.id}><strong>Round {r.round_number}</strong><span className={`rating-status ${r.status === "open" ? "open" : r.status === "published" ? "published" : ""}`}>{r.status.toUpperCase()}</span><small>{r.submitted_count}/{r.required_count} submitted</small></div>)}</div>}
    </>}
    {error && <div className="rating-alert error">{error}</div>}{notice && <div className="rating-success">{notice}</div>}
  </section>;
}


function ProductionSeasonReset({ onResetComplete }) {
  const [mode, setMode] = useState("keep");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const expected = mode === "full" ? "RESET SEASON AND CAST" : "RESET SEASON";

  const runReset = async () => {
    if (confirmation.trim() !== expected) {
      setError(`Type ${expected} exactly to confirm.`);
      return;
    }
    const warning = mode === "full"
      ? "This will erase season activity AND remove everyone from the selected cast. Contestant accounts and Circle profiles will remain."
      : "This will erase season activity but keep the selected cast. Contestant accounts and Circle profiles will remain.";
    if (!window.confirm(`${warning}\n\nThis cannot be undone. Continue?`)) return;

    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { data, error } = await supabase.rpc("production_reset_season", {
        p_reset_cast: mode === "full",
        p_confirmation: expected
      });
      if (error) throw error;
      setConfirmation("");
      setNotice(mode === "full"
        ? "Season activity cleared. The cast has been removed and the season is back in preparation."
        : "Season activity cleared. Your selected cast has been kept and the season is back in preparation.");
      onResetComplete?.(data || {});
    } catch (e) {
      setError(e.message || "The season could not be reset.");
    } finally {
      setBusy(false);
    }
  };

  return <section className="panel production-compose season-reset-panel">
    <div className="section-heading">
      <div><div className="eyebrow">DANGER ZONE</div><h2>Reset season</h2>
      <p>Clear game activity and return the season to preparation. Contestant accounts and Circle profiles are never deleted.</p></div>
      <span className="production-tag">PRODUCTION ONLY</span>
    </div>
    <div className="season-reset-options">
      <button type="button" className={`season-reset-option ${mode === "keep" ? "selected" : ""}`} onClick={() => {setMode("keep");setConfirmation("");setError("");}}>
        <strong>Reset activity · Keep cast</strong>
        <span>Clear ratings, Influencer results, Circle Feed posts and chat messages. Keep the selected cast.</span>
        <small>Best for restarting/testing the same cast.</small>
      </button>
      <button type="button" className={`season-reset-option ${mode === "full" ? "selected" : ""}`} onClick={() => {setMode("full");setConfirmation("");setError("");}}>
        <strong>Full season reset · Clear cast</strong>
        <span>Do everything above and remove all contestants from the selected cast.</span>
        <small>Contestant accounts, passwords and Circle profiles are preserved.</small>
      </button>
    </div>
    <div className="season-reset-confirm">
      <label htmlFor="season-reset-confirmation">Type <strong>{expected}</strong> to enable the reset</label>
      <input id="season-reset-confirmation" value={confirmation} onChange={e => setConfirmation(e.target.value)} placeholder={expected} autoComplete="off" />
      <button type="button" className="danger-button primary-button" disabled={busy || confirmation.trim() !== expected} onClick={runReset}>
        {busy ? "Resetting season..." : mode === "full" ? "Reset season and clear cast" : "Reset season and keep cast"}
      </button>
    </div>
    {error && <div className="rating-alert error">{error}</div>}
    {notice && <div className="rating-success">{notice}</div>}
  </section>;
}

function ProductionIdentity() {
  const [profile, setProfile] = useState(null);
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [sessionUserId, setSessionUserId] = useState(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!alive) return;
      if (!user) { setError("Please sign in again to manage your Production profile."); setLoading(false); return; }
      setSessionUserId(user.id);
      const { data, error } = await supabase
        .from("profiles")
        .select("id, username, display_name, avatar_url, role")
        .eq("id", user.id)
        .maybeSingle();
      if (!alive) return;
      if (error) setError(error.message);
      else if (!data || data.role !== "production") setError("Your Production profile could not be found.");
      else { setProfile(data); setDisplayName(data.display_name || data.username || ""); }
      setLoading(false);
    };
    load();
    return () => { alive = false; };
  }, []);

  const saveName = async () => {
    const cleanName = displayName.trim();
    if (!cleanName || !sessionUserId || busy) return;
    setBusy(true); setError(""); setNotice("");
    const { data, error } = await supabase
      .from("profiles")
      .update({ display_name: cleanName })
      .eq("id", sessionUserId)
      .eq("role", "production")
      .select("id, username, display_name, avatar_url, role")
      .maybeSingle();
    if (error) setError(error.message);
    else if (!data) setError("Your profile wasn't updated. Please check your Production permissions.");
    else { setProfile(data); setNotice("Your Production name has been saved."); }
    setBusy(false);
  };

  const uploadPhoto = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !sessionUserId || busy) return;
    if (!file.type.startsWith("image/")) { setError("Please choose an image file."); return; }
    if (file.size > 5 * 1024 * 1024) { setError("Please choose an image smaller than 5 MB."); return; }
    setBusy(true); setError(""); setNotice("");
    const extension = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${sessionUserId}/profile.${extension}`;
    const { error: uploadError } = await supabase.storage
      .from("production-avatars")
      .upload(path, file, { upsert: true, contentType: file.type, cacheControl: "3600" });
    if (uploadError) {
      setError(uploadError.message);
      setBusy(false);
      return;
    }
    const { data: publicData } = supabase.storage.from("production-avatars").getPublicUrl(path);
    const avatarUrl = `${publicData.publicUrl}?v=${Date.now()}`;
    const { data, error } = await supabase
      .from("profiles")
      .update({ avatar_url: avatarUrl })
      .eq("id", sessionUserId)
      .eq("role", "production")
      .select("id, username, display_name, avatar_url, role")
      .maybeSingle();
    if (error) setError(error.message);
    else if (!data) setError("The photo uploaded, but your profile couldn't be updated.");
    else { setProfile(data); setNotice("Your Production photo has been updated."); }
    setBusy(false);
  };

  if (loading) return <section className="production-identity panel"><strong>Loading your Production profile...</strong></section>;

  return (
    <section className="production-identity panel">
      <div className="production-identity-heading">
        <div><div className="eyebrow">YOUR ACCOUNT</div><h2>Production profile</h2><p>Your name and photo appear as your Production identity.</p></div>
        <span className="production-tag"><ShieldCheck size={13}/> PRODUCTION</span>
      </div>
      <div className="production-identity-body">
        <div className="production-identity-avatar">
          {profile?.avatar_url ? <img src={profile.avatar_url} alt={`${profile.display_name || profile.username} profile`} /> : <span>{(profile?.display_name || profile?.username || "P").slice(0,1).toUpperCase()}</span>}
        </div>
        <div className="production-identity-fields">
          <label htmlFor="production-display-name">Display name</label>
          <div className="production-name-edit"><input id="production-display-name" value={displayName} maxLength={40} onChange={e=>setDisplayName(e.target.value)} /><button className="primary-button" onClick={saveName} disabled={busy || !displayName.trim() || displayName.trim() === profile?.display_name}><Save size={15}/> Save name</button></div>
          <small>Login username: {profile?.username || "—"}</small>
          <label className="production-upload-button"><ImageIcon size={16}/>{busy ? "Please wait..." : "Upload / change profile photo"}<input type="file" accept="image/*" onChange={uploadPhoto} disabled={busy} /></label>
          <small>JPG, PNG or WEBP · Maximum 5 MB</small>
        </div>
      </div>
      {error && <div className="rating-alert error">{error}</div>}
      {notice && <div className="rating-success">{notice}</div>}
    </section>
  );
}

function ProductionControlRoom({ onProductionFeedPost, feedPosts, feedLoading, feedError, onDeleteFeedPost, onReactFeedPost }) {
  const sections = [
    { id: "overview", label: "Overview", icon: Home },
    { id: "activity", label: "Activity & Accounts", icon: Radio },
    { id: "season", label: "Season Setup", icon: CalendarDays },
    { id: "history", label: "Event History", icon: CalendarDays },
    { id: "emergency", label: "Emergency Controls", icon: LockKeyhole },
    { id: "hall", label: "Hall of Fame", icon: Trophy },
  ];
  const [section, setSection] = useState("overview");
  const [activity, setActivity] = useState([]);
  const [events, setEvents] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [winners, setWinners] = useState([]);
  const [controls, setControls] = useState({ season_paused: false, voting_frozen: false, posting_disabled: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState("all");
  const [activitySearch, setActivitySearch] = useState("");
  const [eventSearch, setEventSearch] = useState("");
  const [eventTypeFilter, setEventTypeFilter] = useState("all");
  const [winnerForm, setWinnerForm] = useState({ season_name: "", winner_name: "", runner_up: "", year: String(new Date().getFullYear()), notes: "" });
  const [announcementForm, setAnnouncementForm] = useState({ title: "", content: "", scheduled_for: "" });
  const [eventForm, setEventForm] = useState({ event_type: "Production update", description: "" });

  const refresh = async () => {
    setError("");
    const [a, e, n, w, c] = await Promise.all([
      supabase.rpc("production_get_control_room_activity"),
      supabase.from("production_event_history").select("*").order("created_at", { ascending: false }).limit(30),
      supabase.from("production_announcements").select("*").order("created_at", { ascending: false }).limit(30),
      supabase.from("production_hall_of_fame").select("*").order("year", { ascending: false }).order("created_at", { ascending: false }),
      supabase.from("production_emergency_controls").select("control_key, enabled")
    ]);
    if (a.error) setError(a.error.message);
    else setActivity(Array.isArray(a.data) ? a.data : []);
    if (e.error) setError(old => old || e.error.message); else setEvents(e.data || []);
    if (n.error) setError(old => old || n.error.message); else setAnnouncements(n.data || []);
    if (w.error) setError(old => old || w.error.message); else setWinners(w.data || []);
    if (!c.error && c.data) setControls(old => ({ ...old, ...Object.fromEntries(c.data.map(row => [row.control_key, row.enabled])) }));
  };
  useEffect(() => { refresh(); const timer = window.setInterval(refresh, 30000); return () => window.clearInterval(timer); }, []);

  const addWinner = async (event) => {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const { error: saveError } = await supabase.from("production_hall_of_fame").insert({ ...winnerForm, year: Number(winnerForm.year) });
    if (saveError) setError(saveError.message); else { setWinnerForm({ season_name: "", winner_name: "", runner_up: "", year: String(new Date().getFullYear()), notes: "" }); setNotice("Hall of Fame entry added."); await refresh(); }
    setBusy(false);
  };
  const deleteWinner = async (id) => { if (!window.confirm("Delete this Hall of Fame entry?")) return; const { error: e } = await supabase.from("production_hall_of_fame").delete().eq("id", id); if (e) setError(e.message); else await refresh(); };
  const addAnnouncement = async (event) => {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const { error: e } = await supabase.from("production_announcements").insert({ title: announcementForm.title, content: announcementForm.content, scheduled_for: announcementForm.scheduled_for ? new Date(announcementForm.scheduled_for).toISOString() : null, status: announcementForm.scheduled_for ? "scheduled" : "draft" });
    if (e) setError(e.message); else { setAnnouncementForm({ title: "", content: "", scheduled_for: "" }); setNotice("Announcement saved. Scheduled announcements are queued for publishing."); await refresh(); }
    setBusy(false);
  };
  const addEvent = async (event) => {
    event.preventDefault(); setBusy(true); setError("");
    const { error: e } = await supabase.from("production_event_history").insert({ event_type: eventForm.event_type, description: eventForm.description });
    if (e) setError(e.message); else { setEventForm({ event_type: "Production update", description: "" }); setNotice("Event added to the history."); await refresh(); }
    setBusy(false);
  };
  const toggleControl = async (key) => {
    const next = !controls[key]; setControls(old => ({ ...old, [key]: next }));
    const { error: e } = await supabase.from("production_emergency_controls").upsert({ control_key: key, enabled: next }, { onConflict: "control_key" });
    if (e) { setControls(old => ({ ...old, [key]: !next })); setError(e.message); }
    else setNotice(`${key.replaceAll("_", " ")} ${next ? "enabled" : "disabled"}.`);
  };
  const filteredActivity = activity.filter(row => {
    const matchesFilter = filter === "all" || (filter === "online" && row.is_online) || (filter === "offline" && !row.is_online) || (filter === "inactive" && !row.is_online) || (filter === "blocked" && row.account_status === "blocked") || (filter === "eliminated" && row.account_status === "eliminated");
    const matchesSearch = (row.profile_name || "").toLowerCase().includes(activitySearch.trim().toLowerCase());
    return matchesFilter && matchesSearch;
  });
  const filteredEvents = events.filter(item => {
    const matchesType = eventTypeFilter === "all" || item.event_type === eventTypeFilter;
    const haystack = `${item.event_type || ""} ${item.description || ""}`.toLowerCase();
    return matchesType && haystack.includes(eventSearch.trim().toLowerCase());
  });
  const onlineCount = activity.filter(row => row.is_online).length;
  const card = { background: "var(--panel, #101827)", border: "1px solid var(--line, #263548)", borderRadius: 16, padding: 18 };
  const field = { width: "100%", padding: "12px 14px", borderRadius: 10, border: "1px solid var(--line, #334155)", background: "var(--input, #0b1220)", color: "inherit", boxSizing: "border-box" };
  const action = { border: 0, borderRadius: 10, padding: "11px 15px", cursor: "pointer", fontWeight: 700 };
  const formatDate = value => value ? new Date(value).toLocaleString() : "Never recorded";

  return <div className="page production-control-room">
    <style>{`
      .pcr-shell{display:grid;grid-template-columns:238px minmax(0,1fr);gap:22px;align-items:start;max-width:1500px;margin:0 auto}
      .pcr-sidebar{position:sticky;top:18px;align-self:start;padding:16px;background:linear-gradient(180deg,rgba(15,25,42,.98),rgba(9,16,29,.98));border:1px solid var(--line,#263548);border-radius:18px;box-shadow:0 16px 40px rgba(0,0,0,.16)}
      .pcr-brand{padding:5px 8px 18px;border-bottom:1px solid var(--line,#263548);margin-bottom:12px}
      .pcr-brand-mark{display:flex;align-items:center;gap:9px;color:#67e8f9;font-size:11px;font-weight:800;letter-spacing:.14em}
      .pcr-brand-title{font-size:17px;font-weight:800;line-height:1.2;margin-top:9px;color:#f8fafc}
      .pcr-brand-sub{font-size:11px;color:#94a3b8;margin-top:5px}
      .pcr-nav{display:grid;gap:5px}
      .pcr-nav button{width:100%;display:flex;align-items:center;gap:11px;text-align:left;padding:11px 12px;border:1px solid transparent;border-radius:11px;background:transparent;color:#aab8ca;font-weight:650;cursor:pointer;transition:background .15s,border-color .15s,color .15s}
      .pcr-nav button:hover{background:rgba(148,163,184,.08);color:#f8fafc}
      .pcr-nav button.active{background:linear-gradient(90deg,rgba(34,211,238,.16),rgba(34,211,238,.06));border-color:rgba(34,211,238,.25);color:#67e8f9}
      .pcr-main{min-width:0}
      .pcr-header{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;padding:4px 2px 18px;margin-bottom:16px;border-bottom:1px solid var(--line,#263548)}
      .pcr-header h1{font-size:clamp(25px,3vw,34px);margin:5px 0 4px;line-height:1.15}
      .pcr-header p{margin:0;color:#94a3b8;font-size:13px}
      .pcr-content{min-width:0}
      .pcr-content .page{padding:0;margin:16px 0 0;max-width:none}
      .pcr-content .page>.eyebrow,.pcr-content .page>h1,.pcr-content .page>.hero-subtitle{display:none}
      .pcr-content .production-accordion{margin:0 0 14px}
      .pcr-content h2{margin-top:0}
      .pcr-section-heading{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap;margin-bottom:16px}
      .pcr-section-heading h2{margin:0 0 5px}
      .pcr-section-heading p{margin:0;color:#94a3b8;font-size:13px}
      .pcr-toolbar{display:grid;grid-template-columns:minmax(220px,1fr) minmax(170px,220px);gap:10px;margin:14px 0 16px;padding:12px;background:rgba(8,15,27,.55);border:1px solid var(--line,#263548);border-radius:12px}
      .pcr-toolbar input,.pcr-toolbar select{min-width:0}
      .pcr-form-card{display:grid;gap:13px;align-content:start}
      .pcr-form-card label{display:grid;gap:7px;color:#cbd5e1;font-size:13px;font-weight:650}
      .pcr-form-card button{justify-self:start;margin-top:3px}
      .pcr-record-list{max-height:680px;overflow:auto;padding-right:4px}
      .pcr-record{padding:14px 0;border-bottom:1px solid var(--line,#263548)}
      .pcr-record:last-child{border-bottom:0}
      .pcr-control-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:13px;margin-top:18px}
      .pcr-control-card{padding:17px;border:1px solid var(--line,#263548);border-radius:14px;background:rgba(8,15,27,.5)}
      .pcr-control-card p{min-height:40px;margin:7px 0 16px;color:#94a3b8;font-size:13px;line-height:1.5}
      .pcr-control-state{display:inline-flex;align-items:center;gap:7px;font-size:12px;font-weight:750;margin-bottom:12px}
      .pcr-control-state:before{content:"";width:8px;height:8px;border-radius:50%;background:currentColor}
      .pcr-control-card button{width:100%}
      .pcr-hall-layout{display:grid;grid-template-columns:minmax(260px,.85fr) minmax(320px,1.15fr);gap:16px;align-items:start}
      .pcr-hall-entry{display:flex;justify-content:space-between;gap:14px;padding:15px 0;border-bottom:1px solid var(--line,#263548)}
      .pcr-hall-entry:last-child{border-bottom:0}
      .pcr-empty{padding:24px 12px;text-align:center;color:#94a3b8;font-size:13px}
      @media(max-width:700px){.pcr-toolbar{grid-template-columns:1fr}.pcr-hall-layout{grid-template-columns:1fr}}
      @media(max-width:850px){.pcr-shell{grid-template-columns:1fr;gap:14px}.pcr-sidebar{position:relative;top:auto;padding:10px}.pcr-brand{display:none}.pcr-nav{display:flex;overflow-x:auto;gap:6px;padding-bottom:2px}.pcr-nav button{width:auto;flex:0 0 auto;white-space:nowrap;padding:10px 12px}.pcr-header{padding-bottom:13px}}
      @media(max-width:560px){.pcr-nav button{font-size:12px;padding:9px 10px}.pcr-nav button svg{width:15px;height:15px}.pcr-header{align-items:flex-start}.pcr-header .secondary-button{padding:9px 11px}}
    `}</style>
    <div className="pcr-shell">
      <aside className="pcr-sidebar">
        <div className="pcr-brand"><div className="pcr-brand-mark"><ShieldCheck size={17}/> JS REALITY · PRODUCTION</div><div className="pcr-brand-title">Control Room</div><div className="pcr-brand-sub">Season operations centre</div></div>
        <nav className="pcr-nav" aria-label="Production Control Room sections">{sections.map(item => { const Icon = item.icon; return <button key={item.id} onClick={()=>setSection(item.id)} className={section===item.id?"active":""} aria-current={section===item.id?"page":undefined}><Icon size={17}/><span>{item.label}</span></button>; })}</nav>
      </aside>
      <main className="pcr-main">
        <header className="pcr-header"><div><div className="eyebrow">JS REALITY · PRODUCTION</div><h1>Production Control Room</h1><p>Season operations, contestant activity and production management.</p></div><button className="secondary-button" onClick={refresh}><Radio size={16}/> Refresh dashboard</button></header>
        {error && <div className="rating-alert error">{error}</div>}{notice && <div className="rating-success">{notice}</div>}
        <div className="pcr-content">
    {section === "overview" && <><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",gap:12,marginBottom:18}}><div style={card}><div className="eyebrow">CONTESTANTS TRACKED</div><h2>{activity.length}</h2></div><div style={card}><div className="eyebrow">ONLINE NOW</div><h2 style={{color:"#22c55e"}}>{onlineCount}</h2></div><div style={card}><div className="eyebrow">OFFLINE</div><h2>{Math.max(0,activity.length-onlineCount)}</h2></div><div style={card}><div className="eyebrow">HALL OF FAME</div><h2>{winners.length}</h2></div></div><div style={card}><h2>Live activity</h2>{activity.slice(0,8).map(row=><div key={row.user_id} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 0",borderBottom:"1px solid var(--line, #263548)"}}><span style={{width:10,height:10,borderRadius:"50%",background:row.is_online?"#22c55e":"#64748b",boxShadow:row.is_online?"0 0 9px #22c55e":"none"}}/><strong style={{flex:1}}>{row.profile_name}</strong><small>{row.is_online?"Online":`Last seen ${formatDate(row.last_seen_at)}`}</small></div>)}</div></>}
    {section === "activity" && <>
      <section style={card}>
        <div className="pcr-section-heading"><div><h2>Contestant activity</h2><p>Find contestants and review their current status, login and activity.</p></div><div className="eyebrow">{filteredActivity.length} OF {activity.length} CONTESTANTS</div></div>
        <div className="pcr-toolbar"><input style={field} type="search" placeholder="Search contestants…" value={activitySearch} onChange={e=>setActivitySearch(e.target.value)} aria-label="Search contestants"/><select style={field} value={filter} onChange={e=>setFilter(e.target.value)} aria-label="Filter contestant status"><option value="all">All statuses</option><option value="online">Online</option><option value="offline">Offline</option><option value="inactive">Inactive</option><option value="blocked">Blocked</option><option value="eliminated">Eliminated</option></select></div>
        <div style={{overflowX:"auto"}}><table className="production-table" style={{width:"100%",minWidth:760}}><thead><tr><th>Contestant</th><th>Status</th><th>Last login</th><th>Last activity</th><th>Unread</th></tr></thead><tbody>{filteredActivity.map(row=><tr key={row.user_id}><td><strong>{row.profile_name}</strong></td><td><span style={{color:row.is_online?"#22c55e":"#94a3b8"}}>● {row.is_online?"Online":row.account_status||"Offline"}</span></td><td>{formatDate(row.last_login_at)}</td><td>{formatDate(row.last_seen_at)}</td><td>{row.unread_count||0}</td></tr>)}</tbody></table>{filteredActivity.length===0&&<div className="pcr-empty">No contestants match these filters.</div>}</div>
      </section>
      <ProductionPage controlRoomSection="activity" />
    </>}

    {section === "history" && <div style={{display:"grid",gridTemplateColumns:"minmax(260px,.78fr) minmax(320px,1.22fr)",gap:16,alignItems:"start"}}>
      <form className="pcr-form-card" style={card} onSubmit={addEvent}><div><h2>Record an event</h2><p style={{margin:"4px 0 0",color:"#94a3b8",fontSize:13}}>Add a production note to the season timeline.</p></div><label>Event category<select style={field} value={eventForm.event_type} onChange={e=>setEventForm({...eventForm,event_type:e.target.value})}>{["Block","Influencer decision","Challenge","Eviction","Season update","Production update"].map(v=><option key={v}>{v}</option>)}</select></label><label>Event details<textarea style={field} required rows={5} placeholder="What happened?" value={eventForm.description} onChange={e=>setEventForm({...eventForm,description:e.target.value})}/></label><button disabled={busy} className="primary-button" style={action}>Add event to history</button></form>
      <div style={card}><div className="pcr-section-heading"><div><h2>Event history</h2><p>Search and filter recorded production events.</p></div><span className="eyebrow">{filteredEvents.length} EVENTS</span></div><div className="pcr-toolbar"><input style={field} type="search" placeholder="Search event details…" value={eventSearch} onChange={e=>setEventSearch(e.target.value)}/><select style={field} value={eventTypeFilter} onChange={e=>setEventTypeFilter(e.target.value)}><option value="all">All event types</option>{[...new Set(events.map(item=>item.event_type).filter(Boolean))].map(v=><option key={v} value={v}>{v}</option>)}</select></div><div className="pcr-record-list">{filteredEvents.map(item=><article className="pcr-record" key={item.id}><div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}><strong>{item.event_type}</strong><small>{formatDate(item.created_at)}</small></div><p style={{margin:"7px 0 0",whiteSpace:"pre-wrap"}}>{item.description}</p></article>)}{filteredEvents.length===0&&<div className="pcr-empty">No events match your search.</div>}</div></div>
    </div>}
    {section === "emergency" && <><section style={card}><div className="pcr-section-heading"><div><h2>Emergency controls</h2><p>Production-wide switches and safeguards.</p></div><span className="eyebrow">{Object.values(controls).filter(Boolean).length} ACTIVE</span></div><div style={{padding:"12px 14px",borderRadius:11,border:"1px solid rgba(245,158,11,.25)",background:"rgba(245,158,11,.07)",color:"#fbbf24",fontSize:12,lineHeight:1.55}}>These controls currently save their enabled state in the database. They should only be treated as hard locks where the relevant app and database actions enforce them.</div><div className="pcr-control-grid">{[["season_paused","Pause season","Mark the season as paused while Production reviews an issue."],["voting_frozen","Freeze voting","Mark voting as frozen during a voting-related issue."],["posting_disabled","Disable posting","Mark contestant posting as temporarily disabled."]].map(([key,label,description])=><article className="pcr-control-card" key={key}><div className="eyebrow">PRODUCTION SAFEGUARD</div><h3 style={{margin:"8px 0 0"}}>{label}</h3><p>{description}</p><div className="pcr-control-state" style={{color:controls[key]?"#f87171":"#22c55e"}}>{controls[key]?"Enabled":"Disabled"}</div><button style={action} className={controls[key]?"danger-button":"secondary-button"} onClick={()=>toggleControl(key)}>{controls[key]?"Disable control":"Enable control"}</button></article>)}</div></section><div style={{marginTop:16}}><ProductionPage controlRoomSection="emergency" /></div></>}
    {section === "season" && <ProductionPage controlRoomSection="season" />}
    {section === "hall" && <div className="pcr-hall-layout"><form className="pcr-form-card" style={card} onSubmit={addWinner}><div><h2>Add a winner</h2><p style={{margin:"4px 0 0",color:"#94a3b8",fontSize:13}}>Record the winner and runner-up for a season.</p></div><label>Season name<input style={field} required placeholder="e.g. The Circle" value={winnerForm.season_name} onChange={e=>setWinnerForm({...winnerForm,season_name:e.target.value})}/></label><label>Winner<input style={field} required value={winnerForm.winner_name} onChange={e=>setWinnerForm({...winnerForm,winner_name:e.target.value})}/></label><label>Runner-up<input style={field} value={winnerForm.runner_up} onChange={e=>setWinnerForm({...winnerForm,runner_up:e.target.value})}/></label><label>Year<input style={field} type="number" min="2000" max="2100" value={winnerForm.year} onChange={e=>setWinnerForm({...winnerForm,year:e.target.value})}/></label><label>Notes<textarea style={field} rows={3} value={winnerForm.notes} onChange={e=>setWinnerForm({...winnerForm,notes:e.target.value})}/></label><button disabled={busy} className="primary-button" style={action}>Add winner</button></form><div style={card}><div className="pcr-section-heading"><div><h2>Hall of Fame</h2><p>Past season winners and finalists.</p></div><span className="eyebrow">{winners.length} ENTRIES</span></div><div className="pcr-record-list">{winners.map(item=><article className="pcr-hall-entry" key={item.id}><div><div className="eyebrow">{item.year} · {item.season_name}</div><h3 style={{margin:"7px 0"}}>{item.winner_name}</h3>{item.runner_up&&<p style={{margin:"0 0 6px"}}>Runner-up: {item.runner_up}</p>}{item.notes&&<small>{item.notes}</small>}</div><button className="secondary-button" onClick={()=>deleteWinner(item.id)} aria-label={`Delete ${item.season_name} Hall of Fame entry`} title="Delete entry"><Trash2 size={16}/></button></article>)}{winners.length===0&&<div className="pcr-empty">No Hall of Fame entries yet.</div>}</div></div></div>}
        </div>
      </main>
    </div>
  </div>;
}

function ProductionPage({ onProductionFeedPost, feedPosts, feedLoading, feedError, onDeleteFeedPost, onReactFeedPost, controlRoomSection = null }) {
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("success");

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [creating, setCreating] = useState(false);

  const [contestant, setContestant] = useState({
    realName: "",
    username: "",
    password: "",
    profileName: "",
    bio: "",
    avatarUrl: "",
  });

  const [createdContestants, setCreatedContestants] = useState([]);
  const [loadingContestants, setLoadingContestants] = useState(true);
  const [contestantListError, setContestantListError] = useState("");
  const [editingContestant, setEditingContestant] = useState(null);
  const [passwordTarget, setPasswordTarget] = useState(null);
  const [newPassword, setNewPassword] = useState("");
  const [managementBusy, setManagementBusy] = useState("");
  const [castLimit, setCastLimit] = useState(12);
  const [selectedCastIds, setSelectedCastIds] = useState([]);
  const [loadingCast, setLoadingCast] = useState(true);
  const [castBusy, setCastBusy] = useState(false);
  const [castError, setCastError] = useState("");
  const [castNotice, setCastNotice] = useState("");
  const [seasonStatus, setSeasonStatus] = useState("preparing");
  const [castLocked, setCastLocked] = useState(false);
  const [launchedAt, setLaunchedAt] = useState(null);
  const [midseasonContestants, setMidseasonContestants] = useState([]);
  const [midseasonLoading, setMidseasonLoading] = useState(false);
  const [midseasonBusy, setMidseasonBusy] = useState("");
  const [midseasonError, setMidseasonError] = useState("");
  const [midseasonNotice, setMidseasonNotice] = useState("");
  const [midseasonSearch, setMidseasonSearch] = useState("");
  const [privateChatsEnabled, setPrivateChatsEnabled] = useState(true);
  const [privateChatsLoading, setPrivateChatsLoading] = useState(true);
  const [privateChatsBusy, setPrivateChatsBusy] = useState(false);
  const [privateChatsError, setPrivateChatsError] = useState("");
  const [privateChatsNotice, setPrivateChatsNotice] = useState("");

  const loadPrivateChatSetting = async () => {
    setPrivateChatsLoading(true);
    const { data, error } = await supabase.rpc("get_private_chats_enabled");
    if (error) setPrivateChatsError(error.message || "Could not load the private-chat setting.");
    else { setPrivateChatsEnabled(Boolean(data)); setPrivateChatsError(""); }
    setPrivateChatsLoading(false);
  };

  useEffect(() => { loadPrivateChatSetting(); }, []);

  const togglePrivateChats = async () => {
    if (privateChatsBusy || privateChatsLoading) return;
    const nextValue = !privateChatsEnabled;
    setPrivateChatsBusy(true);
    setPrivateChatsError("");
    setPrivateChatsNotice("");
    const { data, error } = await supabase.rpc("set_private_chats_enabled", { p_enabled: nextValue });
    if (error) setPrivateChatsError(error.message || "Could not update private-chat settings.");
    else {
      setPrivateChatsEnabled(Boolean(data));
      setPrivateChatsNotice(nextValue
        ? "Contestants can now start 1-to-1 conversations."
        : "Contestants can no longer start or reopen 1-to-1 conversations.");
    }
    setPrivateChatsBusy(false);
  };


  // Load registered contestants who are eligible to join the live season.
  const loadMidseasonContestants = async () => {
    if (seasonStatus !== "live") return;
    setMidseasonLoading(true);
    setMidseasonError("");
    const { data, error } = await supabase.rpc("production_get_available_midseason_contestants");
    if (error) {
      setMidseasonError(error.message || "Could not load available contestants.");
      setMidseasonContestants([]);
    } else {
      setMidseasonContestants(Array.isArray(data) ? data : []);
    }
    setMidseasonLoading(false);
  };

  useEffect(() => {
    if (seasonStatus === "live") loadMidseasonContestants();
    else setMidseasonContestants([]);
  }, [seasonStatus]);

  const addMidseasonContestant = async (person) => {
    if (!person?.user_id || midseasonBusy) return;
    if (!window.confirm(`Add ${person.profile_name} to the live Circle season? They will join immediately, but will first take part in the next ranking round.`)) return;
    setMidseasonBusy(person.user_id);
    setMidseasonError("");
    setMidseasonNotice("");
    const { data, error } = await supabase.rpc("production_add_midseason_contestant", { p_user_id: person.user_id });
    if (error) {
      setMidseasonError(error.message || "Could not add this contestant.");
    } else {
      setMidseasonNotice(`${data?.profile_name || person.profile_name} has joined the live season. They will be included from the next ranking round.`);
      await Promise.all([loadMidseasonContestants(), loadCast(), loadContestants()]);
    }
    setMidseasonBusy("");
  };

  // Load the complete Production-only contestant list from the secure Edge Function.
  const loadContestants = async () => {
    setLoadingContestants(true);
    setContestantListError("");

    try {
      const { data, error } = await supabase.functions.invoke(
        "manage-contestant",
        { body: { action: "list" } }
      );

      if (error) {
        let message = error.message || "Could not load contestants.";
        if (error.context instanceof Response) {
          try {
            const responseBody = await error.context.json();
            message = responseBody.error || message;
          } catch {}
        }
        throw new Error(message);
      }

      if (!data?.success || !Array.isArray(data.contestants)) {
        throw new Error(data?.error || "The contestant list returned an unexpected response.");
      }

      setCreatedContestants(data.contestants.map((person) => ({
        userId: person.user_id,
        username: person.username,
        profileName: person.profile_name,
        realName: person.real_name,
        bio: person.bio || "",
        avatarUrl: person.avatar_url || "",
        isActive: person.is_active,
        isSeasonBlocked: person.is_season_blocked || false,
manualInfluencerStatus: person.manual_influencer_status || null,
isCurrentInfluencer: person.is_current_influencer || false,
      })));
    } catch (error) {
      console.error("Contestant list error:", error);
      setContestantListError(error.message || "Could not load contestants.");
    } finally {
      setLoadingContestants(false);
    }
  };

  useEffect(() => {
    loadContestants();
  }, []);

  const loadCast = async () => {
    setLoadingCast(true);
    setCastError("");
    try {
      const { data, error } = await supabase.rpc("get_production_cast");
      if (error) throw error;
      setCastLimit(Number(data?.cast_limit) || 12);
      setSelectedCastIds(Array.isArray(data?.selected_user_ids) ? data.selected_user_ids : []);
      setSeasonStatus(data?.season_status || "preparing");
      setCastLocked(Boolean(data?.cast_locked));
      setLaunchedAt(data?.launched_at || null);
    } catch (error) {
      console.error("Cast settings error:", error);
      setCastError(error.message || "Could not load cast settings.");
    } finally {
      setLoadingCast(false);
    }
  };

  useEffect(() => {
    loadCast();
  }, []);

  const changeCastLimit = async (value) => {
    const nextLimit = Number(value);
    if (!Number.isInteger(nextLimit) || nextLimit < 2 || nextLimit > 12 || castLocked || seasonStatus === "live") return;
    setCastBusy(true);
    setCastError("");
    setCastNotice("");
    try {
      const { error } = await supabase.rpc("set_production_cast_limit", { p_cast_limit: nextLimit });
      if (error) throw error;
      setCastLimit(nextLimit);
      setCastNotice("Season cast limit saved.");
    } catch (error) {
      setCastError(error.message || "Could not save the cast limit.");
    } finally {
      setCastBusy(false);
    }
  };

  const toggleCastMember = async (person) => {
    const currentlySelected = selectedCastIds.includes(person.userId);
    if (castLocked || seasonStatus === "live") return;
    if (!currentlySelected && person.isActive === false) return;
    if (!currentlySelected && selectedCastIds.length >= castLimit) {
      setCastError(`The cast is full. Increase the limit or remove someone first.`);
      return;
    }
    setCastBusy(true);
    setCastError("");
    setCastNotice("");
    try {
      const { data, error } = await supabase.rpc("toggle_production_cast_member", {
        p_user_id: person.userId,
        p_selected: !currentlySelected,
      });
      if (error) throw error;
      setSelectedCastIds(Array.isArray(data) ? data : (data?.selected_user_ids || []));
      setCastNotice(currentlySelected ? `${person.profileName} removed from the season cast.` : `${person.profileName} added to the season cast.`);
    } catch (error) {
      setCastError(error.message || "Could not update the season cast.");
    } finally {
      setCastBusy(false);
    }
  };

  const changeSeasonState = async (action) => {
    if (action === "launch") {
      const confirmed = window.confirm("Launch The Circle now? This will mark the season LIVE and permanently lock the cast controls.");
      if (!confirmed) return;
    }
    if (action === "lock") {
      const confirmed = window.confirm("Lock the cast? You will need to unlock it before making further cast changes.");
      if (!confirmed) return;
    }
    if (action === "unlock") {
      const confirmed = window.confirm("Unlock the cast? This will return the season to PREPARING.");
      if (!confirmed) return;
    }

    setCastBusy(true);
    setCastError("");
    setCastNotice("");
    try {
      const { data, error } = await supabase.rpc("set_production_season_state", { p_action: action });
      if (error) throw error;
      setSeasonStatus(data?.season_status || "preparing");
      setCastLocked(Boolean(data?.cast_locked));
      setLaunchedAt(data?.launched_at || null);
      setCastNotice(action === "launch" ? "The Circle The season is now LIVE." : action === "lock" ? "Cast locked. The season is ready to launch." : "Cast unlocked. Season returned to preparation.");
    } catch (error) {
      setCastError(error.message || "Could not update the season status.");
    } finally {
      setCastBusy(false);
    }
  };

  const updateContestant = (field, value) => {
    setContestant((old) => ({
      ...old,
      [field]: value,
    }));
  };

  const callContestantManager = async (body) => {
    const { data, error } = await supabase.functions.invoke("manage-contestant", { body });
    if (error) {
      let message = error.message || "The management request failed.";
      if (error.context instanceof Response) {
        try {
          const payload = await error.context.json();
          message = payload.error || message;
        } catch {}
      }
      throw new Error(message);
    }
    if (!data?.success) throw new Error(data?.error || "The management request failed.");
    return data;
  };

  const saveContestantProfile = async (e) => {
    e.preventDefault();
    if (!editingContestant) return;
    setManagementBusy(editingContestant.userId);
    setNotice("");
    try {
      await callContestantManager({
        action: "edit",
        userId: editingContestant.userId,
        realName: editingContestant.realName,
        profileName: editingContestant.profileName,
        bio: editingContestant.bio,
        avatarUrl: editingContestant.avatarUrl,
      });
      setNotice(`Updated ${editingContestant.profileName}'s profile.`);
      setNoticeType("success");
      setEditingContestant(null);
      await loadContestants();
    } catch (error) {
      setNotice(error.message || "Could not update contestant.");
      setNoticeType("error");
    } finally {
      setManagementBusy("");
    }
  };

  const toggleContestantStatus = async (person) => {
    const action = person.isActive === false ? "reactivate" : "deactivate";
    const confirmed = window.confirm(
      action === "deactivate"
        ? `Deactivate @${person.username}? They will no longer be able to log in.`
        : `Reactivate @${person.username}? They will be able to log in again.`
    );
    if (!confirmed) return;
    setManagementBusy(person.userId);
    setNotice("");
    try {
      await callContestantManager({ action, userId: person.userId });
      setNotice(`${person.profileName} has been ${action === "deactivate" ? "deactivated" : "reactivated"}.`);
      setNoticeType("success");
      await loadContestants();
    } catch (error) {
      setNotice(error.message || "Could not change contestant status.");
      setNoticeType("error");
    } finally {
      setManagementBusy("");
    }
  };

  const manageSeasonStatus = async (person, action) => {
    const actionDetails = {
      block_season: {
        question: `Block ${person.profileName} from the current Circle season? They will keep their website login and can publish one goodbye post.`,
        success: `${person.profileName} has been blocked from the current season.`,
      },
      unblock_season: {
        question: `Return ${person.profileName} to the current Circle season?`,
        success: `${person.profileName} has been returned to the current season.`,
      },
      promote_influencer: {
        question: `Manually promote ${person.profileName} to Influencer? This overrides automatic selection until Production changes it.`,
        success: `${person.profileName} has been manually promoted to Influencer.`,
      },
      demote_influencer: {
        question: `Return ${person.profileName} to Contestant status? This overrides automatic Influencer selection until Production changes it.`,
        success: `${person.profileName} has been manually returned to Contestant status.`,
      },
    };
    const details = actionDetails[action];
    if (!details || !window.confirm(details.question)) return;

    setManagementBusy(person.userId);
    setNotice("");
    try {
      await callContestantManager({ action, userId: person.userId });
      setNotice(details.success);
      setNoticeType("success");
      await loadContestants();
    } catch (error) {
      setNotice(error.message || "Could not update this contestant.");
      setNoticeType("error");
    } finally {
      setManagementBusy("");
    }
  };

  const setContestantSeasonStatus = async (person, newStatus) => {
  const currentStatus = person.isSeasonBlocked
    ? "blocked"
    : person.manualInfluencerStatus === "influencer"
      ? "influencer"
      : person.manualInfluencerStatus === "contestant"
        ? "safe"
        : person.isCurrentInfluencer
          ? "influencer"
          : "safe";

  if (newStatus === currentStatus) return;

  const statusNames = {
    safe: "Safe",
    influencer: "Influencer",
    blocked: "Blocked",
  };

  if (!window.confirm(
    `Change ${person.profileName}'s status from ${statusNames[currentStatus]} to ${statusNames[newStatus]}?`
  )) return;

  setManagementBusy(person.userId);
  setNotice("");

  try {
    if (newStatus === "blocked") {
      await callContestantManager({
        action: "block_season",
        userId: person.userId,
      });
    } else {
      if (person.isSeasonBlocked) {
        await callContestantManager({
          action: "unblock_season",
          userId: person.userId,
        });
      }

      await callContestantManager({
        action: newStatus === "influencer"
          ? "promote_influencer"
          : "demote_influencer",
        userId: person.userId,
      });
    }

    setNotice(`${person.profileName} is now ${statusNames[newStatus]}.`);
    setNoticeType("success");
    await loadContestants();
  } catch (error) {
    setNotice(error.message || "Could not update contestant status.");
    setNoticeType("error");
  } finally {
    setManagementBusy("");
  }
};

  const submitPasswordReset = async (e) => {
    e.preventDefault();
    if (!passwordTarget) return;
    if (newPassword.length < 8) {
      setNotice("The new password must be at least 8 characters.");
      setNoticeType("error");
      return;
    }
    setManagementBusy(passwordTarget.userId);
    setNotice("");
    try {
      await callContestantManager({
        action: "reset_password",
        userId: passwordTarget.userId,
        password: newPassword,
      });
      setNotice(`Password reset for @${passwordTarget.username}.`);
      setNoticeType("success");
      setPasswordTarget(null);
      setNewPassword("");
    } catch (error) {
      setNotice(error.message || "Could not reset password.");
      setNoticeType("error");
    } finally {
      setManagementBusy("");
    }
  };


  const createContestant = async (e) => {
    e.preventDefault();

    setNotice("");

    if (
      !contestant.realName.trim() ||
      !contestant.username.trim() ||
      !contestant.password ||
      !contestant.profileName.trim()
    ) {
      setNotice("Please complete all required fields.");
      setNoticeType("error");
      return;
    }

    setCreating(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        "create-contestant",
        {
          body: contestant,
        }
      );

      if (error) {
        throw error;
      }

      if (!data?.success) {
        throw new Error(data?.error || "Could not create contestant.");
      }

      // Refresh from the database so the dashboard always shows the saved record.
      await loadContestants();

      setContestant({
        realName: "",
        username: "",
        password: "",
        profileName: "",
        bio: "",
        avatarUrl: "",
      });

      setNotice(
        `Successfully created ${data.contestant.profileName}!`
      );
      setNoticeType("success");

    } catch (error) {
  console.error("Contestant creation error:", error);

  let errorMessage = error.message || "Unknown error.";

  if (error.context instanceof Response) {
    try {
      const responseBody = await error.context.json();
      errorMessage = responseBody.error || errorMessage;
    } catch {
      // Keep the original error message.
    }
  }

  setNotice(errorMessage);
  setNoticeType("error");

    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="page">
      <style>{`
        .production-accordion{margin:18px 0;border:1px solid var(--border,rgba(255,255,255,.12));border-radius:16px;background:var(--panel,rgba(255,255,255,.025));overflow:hidden}
        .production-accordion>summary{display:flex;flex-direction:column;gap:5px;padding:18px 20px;cursor:pointer;list-style:none;font-weight:700}
        .production-accordion>summary::-webkit-details-marker{display:none}
        .production-accordion>summary:after{content:"＋";float:right;margin-left:auto;font-size:20px;opacity:.7}
        .production-accordion[open]>summary:after{content:"−"}
        .production-accordion>summary span{font-size:16px}
        .production-accordion>summary small{font-size:12px;font-weight:400;opacity:.7}
        .production-accordion>.panel{margin:0;border:0;border-top:1px solid var(--border,rgba(255,255,255,.1));border-radius:0}
        .production-status-note{display:inline-block;font-size:10px!important;font-weight:800;letter-spacing:.06em}
        .production-status-note.blocked{color:#f87171}.production-status-note.influencer{color:#c4a7ff}.production-status-note.contestant{color:#67d6a3}
        .contestant-management-actions{flex-wrap:wrap}
        /* Season status selector */
.contestant-season-status-control {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: #aab6c8;
  font-size: 13px;
  font-weight: 600;
}

.contestant-season-status-control select {
  appearance: none;
  background: #111827;
  color: #e5e7eb;
  border: 1px solid #303b4d;
  border-radius: 8px;
  padding: 10px 34px 10px 13px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  outline: none;
  transition: border-color .2s, background .2s;
}

.contestant-season-status-control select:hover {
  background: #182235;
  border-color: #c5a45b;
}

.contestant-season-status-control select:focus {
  border-color: #c5a45b;
  box-shadow: 0 0 0 2px rgba(197,164,91,.15);
}

.contestant-season-status-control option {
  background: #111827;
  color: #e5e7eb;
}

/* Dark website scrollbars */
* {
  scrollbar-width: thin;
  scrollbar-color: #343d4b #080d16;
}

*::-webkit-scrollbar {
  width: 9px;
  height: 9px;
}

*::-webkit-scrollbar-track {
  background: #080d16;
}

*::-webkit-scrollbar-thumb {
  background: #343d4b;
  border-radius: 10px;
  border: 2px solid #080d16;
}

*::-webkit-scrollbar-thumb:hover {
  background: #505d70;
}
      `}</style>
      {(!controlRoomSection || controlRoomSection === "activity") && <>
      <details className="production-accordion">
        <summary><span>Production profile</span><small>Manage your Production display name and photo</small></summary>
        <ProductionIdentity />
      </details>
      </>}

      {(!controlRoomSection || controlRoomSection === "emergency") && <details className="production-accordion">
        <summary><span>Chat settings</span><small>Control whether contestants can start private 1-to-1 conversations</small></summary>
        <section className="panel production-compose" style={{padding: "22px"}}>
          <div className="section-heading">
            <div><h2>Private 1-to-1 chats</h2><p>When OFF, contestants cannot start or reopen private conversations. Existing messages are retained.</p></div>
            <span className={`rating-status ${privateChatsEnabled ? "published" : ""}`}>{privateChatsLoading ? "LOADING" : privateChatsEnabled ? "ENABLED" : "DISABLED"}</span>
          </div>
          <button type="button" className={privateChatsEnabled ? "secondary-button" : "primary-button"} onClick={togglePrivateChats} disabled={privateChatsLoading || privateChatsBusy}>
            {privateChatsBusy ? "Saving..." : privateChatsLoading ? "Loading setting..." : privateChatsEnabled ? "Turn 1-to-1 chats OFF" : "Turn 1-to-1 chats ON"}
          </button>
          {privateChatsError && <div className="rating-alert error">{privateChatsError}</div>}
          {privateChatsNotice && <div className="rating-success">{privateChatsNotice}</div>}
        </section>
      </details>}

      

      <div className="production-grid">

      

        

        

      </div>

      {/* CONTESTANT MANAGEMENT */}
      {(!controlRoomSection || controlRoomSection === "activity") && <details className="production-accordion" open>
        <summary><span>Contestant Management</span><small>Create accounts, manage profiles, season access and Influencer status</small></summary>
      <section className="panel production-compose">

        <div className="section-heading">
          <div>
            <h2>Contestant Management</h2>
            <p>Create and manage the identities entering The Circle.</p>
          </div>

          <button
            className="primary-button"
            onClick={() => setShowCreateForm(!showCreateForm)}
          >
            <Plus size={17} />
            {showCreateForm ? "Close form" : "Create contestant"}
          </button>
        </div>

        {showCreateForm && (

          <form
            className="contestant-create-form"
            onSubmit={createContestant}
          >

            <div className="contestant-form-heading">
              <h3>New contestant</h3>
              <span>ALL FIELDS MARKED * ARE REQUIRED</span>
            </div>

            <div className="contestant-form-grid">

              <div className="contestant-form-field">
                <label>Real name *</label>
                <input
                  type="text"
                  value={contestant.realName}
                  onChange={(e) =>
                    updateContestant("realName", e.target.value)
                  }
                  placeholder="Contestant's real name"
                  required
                />
                <small>Only Production can access this information.</small>
              </div>

              <div className="contestant-form-field">
                <label>Login username *</label>
                <input
                  type="text"
                  value={contestant.username}
                  onChange={(e) =>
                    updateContestant("username", e.target.value)
                  }
                  placeholder="e.g. jordan28"
                  autoComplete="off"
                  required
                />
                <small>3–24 characters. Letters, numbers, dots, _ and -.</small>
              </div>

              <div className="contestant-form-field">
                <label>Initial password *</label>
                <input
                  type="password"
                  value={contestant.password}
                  onChange={(e) =>
                    updateContestant("password", e.target.value)
                  }
                  placeholder="Minimum 8 characters"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </div>

              <div className="contestant-form-field">
                <label>Circle profile name *</label>
                <input
                  type="text"
                  value={contestant.profileName}
                  onChange={(e) =>
                    updateContestant("profileName", e.target.value)
                  }
                  placeholder="Name shown to other contestants"
                  maxLength={40}
                  required
                />
              </div>

              <div className="contestant-form-field full-width">
                <label>Biography</label>
                <textarea
                  value={contestant.bio}
                  onChange={(e) =>
                    updateContestant("bio", e.target.value)
                  }
                  placeholder="Write their Circle biography..."
                  maxLength={300}
                  rows={3}
                />
              </div>

              <div className="contestant-form-field full-width">
                <label>Profile picture URL</label>
                <input
                  type="url"
                  value={contestant.avatarUrl}
                  onChange={(e) =>
                    updateContestant("avatarUrl", e.target.value)
                  }
                  placeholder="https://..."
                />
                <small>
                  Optional. You can add a hosted image URL.
                </small>
              </div>

            </div>

            <div className="contestant-form-security">
              <LockKeyhole size={18} />
              <span>
                The real identity is stored separately from the
                Circle profile and is not returned to contestants.
              </span>
            </div>

            {notice && (
              <div className={`contestant-notice ${noticeType}`}>
                {notice}
              </div>
            )}

            <div className="contestant-form-actions">

              <button
                type="button"
                className="secondary-button"
                onClick={() => setShowCreateForm(false)}
                disabled={creating}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-button"
                disabled={creating}
              >
                <Plus size={17} />
                {creating ? "Creating account..." : "Create contestant"}
              </button>

            </div>

          </form>

        )}

        {notice && !showCreateForm && (
          <div className={`contestant-notice ${noticeType}`}>{notice}</div>
        )}

        <div className="created-contestants">

          <div className="section-heading">
            <h3>Recently created</h3>
            <span className="count-pill">
              {loadingContestants ? "…" : createdContestants.length}
            </span>
          </div>

          {loadingContestants ? (
            <div className="contestant-empty">
              <Users size={25} />
              <strong>Loading contestant database...</strong>
              <span>Retrieving saved contestants from Supabase.</span>
            </div>
          ) : contestantListError ? (
            <div className="contestant-notice error">
              {contestantListError}
              <button type="button" className="secondary-button" onClick={loadContestants}>Try again</button>
            </div>
          ) : createdContestants.length === 0 ? (
            <div className="contestant-empty">
              <Users size={25} />
              <strong>No contestants have been created yet</strong>
              <span>Newly created accounts will appear here.</span>
            </div>
          ) : (
            createdContestants.map((person) => (
              <div className="contestant-management-item" key={person.userId || person.username}>
                <div className="created-contestant-row">
                  <div className="created-contestant-avatar"><UserRound size={20} /></div>
                  <div className="created-contestant-details">
                    <strong>{person.profileName}</strong>
                    <small>@{person.username}</small>
                    <small>Real identity: {person.realName}</small>
                    <small className={`production-status-note ${
  person.isSeasonBlocked
    ? "blocked"
    : person.manualInfluencerStatus === "influencer" ||
      (!person.manualInfluencerStatus && person.isCurrentInfluencer)
      ? "influencer"
      : "contestant"
}`}>
  {person.isSeasonBlocked
    ? "BLOCKED"
    : person.manualInfluencerStatus === "influencer" ||
      (!person.manualInfluencerStatus && person.isCurrentInfluencer)
      ? "INFLUENCER"
      : "SAFE"}
</small>
                  </div>
                  <span className="contestant-active-tag">
                    {person.isActive === false ? "INACTIVE" : "ACTIVE"}
                  </span>
                </div>
                <div className="contestant-management-actions">
                  <button type="button" className="secondary-button" onClick={() => {
                    setPasswordTarget(null);
                    setEditingContestant({
                      userId: person.userId,
                      username: person.username,
                      realName: person.realName || "",
                      profileName: person.profileName || "",
                      bio: person.bio || "",
                      avatarUrl: person.avatarUrl || "",
                    });
                  }}><Pencil size={15} /> Edit profile</button>
                  <button type="button" className="secondary-button" onClick={() => {
                    setEditingContestant(null);
                    setPasswordTarget(person);
                    setNewPassword("");
                  }}><KeyRound size={15} /> Reset password</button>
                  <button type="button" className="secondary-button" disabled={managementBusy === person.userId} onClick={() => toggleContestantStatus(person)}>
                    {person.isActive === false ? <UserCheck size={15} /> : <UserX size={15} />}
                    {person.isActive === false ? "Reactivate account" : "Deactivate account"}
                  </button>
                  <label className="contestant-season-status-control">
  <span>Season status</span>
  <select
    value={
      person.isSeasonBlocked
        ? "blocked"
        : person.manualInfluencerStatus === "influencer"
          ? "influencer"
          : person.manualInfluencerStatus === "contestant"
            ? "safe"
            : person.isCurrentInfluencer
              ? "influencer"
              : "safe"
    }
    disabled={managementBusy === person.userId}
    onChange={(e) =>
      setContestantSeasonStatus(person, e.target.value)
    }
  >
    <option value="safe">Safe</option>
    <option value="influencer">Influencer</option>
    <option value="blocked">Blocked</option>
  </select>
</label>
                </div>

                {editingContestant?.userId === person.userId && (
                  <form className="contestant-edit-panel" onSubmit={saveContestantProfile}>
                    <h4>Edit contestant profile</h4>
                    <div className="contestant-form-grid">
                      <div className="contestant-form-field">
                        <label>Confidential real name *</label>
                        <input value={editingContestant.realName} onChange={(e) => setEditingContestant(v => ({...v, realName:e.target.value}))} required />
                      </div>
                      <div className="contestant-form-field">
                        <label>Circle profile name *</label>
                        <input value={editingContestant.profileName} maxLength={40} onChange={(e) => setEditingContestant(v => ({...v, profileName:e.target.value}))} required />
                      </div>
                      <div className="contestant-form-field full-width">
                        <label>Biography</label>
                        <textarea rows={3} maxLength={300} value={editingContestant.bio} onChange={(e) => setEditingContestant(v => ({...v, bio:e.target.value}))} />
                      </div>
                      <div className="contestant-form-field full-width">
                        <label>Profile picture URL</label>
                        <input type="url" value={editingContestant.avatarUrl} onChange={(e) => setEditingContestant(v => ({...v, avatarUrl:e.target.value}))} placeholder="https://..." />
                      </div>
                    </div>
                    <div className="contestant-form-security"><LockKeyhole size={17} /><span>The real name is only sent to the Production-only management function.</span></div>
                    <div className="contestant-form-actions">
                      <button type="button" className="secondary-button" onClick={() => setEditingContestant(null)}>Cancel</button>
                      <button type="submit" className="primary-button" disabled={managementBusy === person.userId}><Save size={16} /> Save changes</button>
                    </div>
                  </form>
                )}

                {passwordTarget?.userId === person.userId && (
                  <form className="contestant-edit-panel" onSubmit={submitPasswordReset}>
                    <h4>Reset password for @{person.username}</h4>
                    <div className="contestant-form-field">
                      <label>New password *</label>
                      <input type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="At least 8 characters" required />
                    </div>
                    <div className="contestant-form-actions">
                      <button type="button" className="secondary-button" onClick={() => {setPasswordTarget(null); setNewPassword("");}}>Cancel</button>
                      <button type="submit" className="primary-button" disabled={managementBusy === person.userId}><KeyRound size={16} /> Set new password</button>
                    </div>
                  </form>
                )}
              </div>
            ))
          )}

        </div>

      </section>
      </details>}

      {/* CAST MANAGEMENT */}
      {(!controlRoomSection || controlRoomSection === "season") && <>
      <details className="production-accordion">
      <summary><span>Season setup &amp; cast management</span><small>Choose the cast, lock selections and launch the season</small></summary>
      <section className="panel production-compose cast-management">
        <div className="season-control-panel">
          <div className="season-control-heading">
            <div>
              <span className={`season-status-pill ${seasonStatus}`}>{seasonStatus === "live" ? "LIVE" : seasonStatus === "ready" ? "READY TO LAUNCH" : "PREPARING"}</span>
              <h3>Season setup</h3>
              <p>{seasonStatus === "live" ? "The season has been launched. Cast and season setup are locked." : castLocked ? "The cast is locked and ready. Launch when Production is happy to begin." : "Prepare the cast, lock it when final, then launch the season when you are ready."}</p>
            </div>
            {seasonStatus === "live" && <span className="season-live-indicator"><span /> SEASON LIVE</span>}
          </div>

          <div className="season-checklist">
            <div className={selectedCastIds.length >= 2 ? "complete" : "pending"}><span>{selectedCastIds.length >= 2 ? "✓" : "1"}</span><div><strong>At least 2 contestants selected</strong><small>{selectedCastIds.length} currently selected</small></div></div>
            <div className={selectedCastIds.length <= castLimit ? "complete" : "pending"}><span>{selectedCastIds.length <= castLimit ? "✓" : "2"}</span><div><strong>Cast is within the limit</strong><small>{selectedCastIds.length} selected · maximum {castLimit}</small></div></div>
            <div className={createdContestants.filter((person) => selectedCastIds.includes(person.userId)).every((person) => person.isActive !== false) && selectedCastIds.length > 0 ? "complete" : "pending"}><span>{createdContestants.filter((person) => selectedCastIds.includes(person.userId)).every((person) => person.isActive !== false) && selectedCastIds.length > 0 ? "✓" : "3"}</span><div><strong>All selected accounts active</strong><small>{createdContestants.filter((person) => selectedCastIds.includes(person.userId) && person.isActive !== false).length} active selected accounts</small></div></div>
            <div className={castLocked ? "complete" : "pending"}><span>{castLocked ? "✓" : "4"}</span><div><strong>Cast locked by Production</strong><small>{castLocked ? "Cast changes are disabled" : "Lock the cast once final"}</small></div></div>
          </div>

          <div className="season-control-actions">
            {seasonStatus !== "live" && !castLocked && <button type="button" className="primary-button" disabled={castBusy || loadingCast || selectedCastIds.length < 2 || selectedCastIds.length > castLimit || createdContestants.some((person) => selectedCastIds.includes(person.userId) && person.isActive === false)} onClick={() => changeSeasonState("lock")}><LockKeyhole size={16} /> Lock cast</button>}
            {seasonStatus !== "live" && castLocked && <>
              <button type="button" className="secondary-button" disabled={castBusy} onClick={() => changeSeasonState("unlock")}><Pencil size={15} /> Unlock cast</button>
              <button type="button" className="primary-button launch-season-button" disabled={castBusy} onClick={() => changeSeasonState("launch")}><Radio size={16} /> Launch season</button>
            </>}
            {seasonStatus === "live" && <span className="season-launched-note">Season launched{launchedAt ? ` · ${new Date(launchedAt).toLocaleString()}` : ""}</span>}
          </div>
          {!castLocked && seasonStatus !== "live" && <small className="season-control-hint">You need at least 2 selected contestants, no inactive accounts, and a cast within the limit before locking.</small>}
        </div>

        <div className="section-heading">
          <div>
            <h2>Cast Management</h2>
            <p>Choose which created contestants are entering the season. Unselected accounts remain in reserve.</p>
          </div>
          <span className="count-pill">{selectedCastIds.length} / {castLimit} selected</span>
        </div>

        <div className="cast-overview-grid">
          <div className="cast-overview-card">
            <span>SELECTED CAST</span>
            <strong>{selectedCastIds.length}</strong>
          </div>
          <div className="cast-overview-card">
            <span>PLACES REMAINING</span>
            <strong>{Math.max(0, castLimit - selectedCastIds.length)}</strong>
          </div>
          <div className="cast-overview-card">
            <span>AVAILABLE ACCOUNTS</span>
            <strong>{createdContestants.filter((person) => person.isActive !== false).length}</strong>
          </div>
        </div>

        <div className="cast-limit-row">
          <div>
            <strong>Season cast limit</strong>
            <small>Choose between 2 and 12 contestants.</small>
          </div>
          <select value={castLimit} disabled={castBusy || loadingCast || castLocked || seasonStatus === "live"} onChange={(e) => changeCastLimit(e.target.value)}>
            {Array.from({ length: 11 }, (_, i) => i + 2).map((n) => <option key={n} value={n}>{n} contestants</option>)}
          </select>
        </div>

        <div className="cast-progress-track"><span style={{ width: `${Math.min(100, (selectedCastIds.length / castLimit) * 100)}%` }} /></div>
        <div className="cast-progress-caption">
          <span>{selectedCastIds.length === castLimit ? "Cast limit reached" : `${castLimit - selectedCastIds.length} place${castLimit - selectedCastIds.length === 1 ? "" : "s"} available`}</span>
          <span>{Math.round((selectedCastIds.length / castLimit) * 100)}%</span>
        </div>

        {castError && <div className="contestant-notice error">{castError}</div>}
        {castNotice && <div className="contestant-notice success">{castNotice}</div>}

        {loadingCast ? (
          <div className="contestant-empty"><Users size={24} /><strong>Loading season cast...</strong><span>Retrieving saved selections.</span></div>
        ) : createdContestants.length === 0 ? (
          <div className="contestant-empty"><Users size={24} /><strong>Create contestants first</strong><span>Created accounts will appear here for cast selection.</span></div>
        ) : (
          <div className="cast-roster">
            <div className="section-heading"><h3>Contestant roster</h3><span className="count-pill">{createdContestants.length} accounts</span></div>
            {createdContestants.map((person) => {
              const selected = selectedCastIds.includes(person.userId);
              const inactive = person.isActive === false;
              return (
                <div className={`cast-roster-row ${selected ? "is-selected" : ""} ${inactive ? "is-inactive" : ""}`} key={person.userId}>
                  <div className="cast-roster-avatar">{person.avatarUrl ? <img src={person.avatarUrl} alt="" /> : <UserRound size={20} />}</div>
                  <div className="cast-roster-details">
                    <strong>{person.profileName}</strong>
                    <small>@{person.username} · {inactive ? "Account inactive" : selected ? "Selected for the season" : "Reserve contestant"}</small>
                  </div>
                  <span className={`cast-roster-status ${selected ? "selected" : inactive ? "inactive" : "reserve"}`}>{selected ? "IN CAST" : inactive ? "INACTIVE" : "RESERVE"}</span>
                  <button type="button" className={selected ? "secondary-button" : "primary-button"} disabled={castBusy || castLocked || seasonStatus === "live" || (inactive && !selected) || (!selected && selectedCastIds.length >= castLimit)} onClick={() => toggleCastMember(person)}>
                    {selected ? "Remove" : "Select"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
        <div className="contestant-form-security"><LockKeyhole size={17} /><span>Cast selections are saved in Supabase and can only be changed by Production. Selecting someone does not activate their login account.</span></div>
        <div className="cast-readiness">
          <ShieldCheck size={19} />
          <div><strong>{seasonStatus === "live" ? "The season is live" : castLocked ? "Cast locked and ready" : selectedCastIds.length >= 2 ? "Cast selection in progress" : "Cast selection in progress"}</strong><small>{selectedCastIds.length} of {castLimit} places filled. {seasonStatus === "live" ? "Cast changes are permanently disabled." : castLocked ? "Unlock the cast if you need to make changes before launch." : "You can continue editing until Production locks the cast."}</small></div>
        </div>
      </section>
      </details>

      {seasonStatus === "live" && <details className="production-accordion midseason-additions" open>
        <summary><span>MID-SEASON CONTESTANT ADDITIONS</span><small>Add a registered contestant to the live Circle without changing the current ranking round.</small></summary>
        <section className="panel production-compose midseason-panel">
          <div className="section-heading">
            <div><h2>Add a contestant to the live season</h2><p>New contestants join the Circle immediately and can access chats and their profile. They begin ranking in the next round.</p></div>
            <span className="production-tag">LIVE SEASON</span>
          </div>
          <div className="midseason-info"><ShieldCheck size={18}/><span>Adding someone now will not change the participants or submission requirements of a ranking round that is already open.</span></div>
          {midseasonNotice && <div className="contestant-notice success">{midseasonNotice}</div>}
          {midseasonError && <div className="contestant-notice error">{midseasonError}</div>}
          <div className="midseason-toolbar">
            <label className="midseason-search"><Search size={17}/><input value={midseasonSearch} onChange={e=>setMidseasonSearch(e.target.value)} placeholder="Search available contestants..." /></label>
            <button type="button" className="secondary-button" onClick={loadMidseasonContestants} disabled={midseasonLoading || Boolean(midseasonBusy)}><Radio size={15}/> Refresh list</button>
          </div>
          {midseasonLoading ? <div className="contestant-empty"><Users size={25}/><strong>Loading available contestants...</strong></div>
            : midseasonContestants.filter(person => (person.profile_name || "").toLowerCase().includes(midseasonSearch.trim().toLowerCase()) || (person.username || "").toLowerCase().includes(midseasonSearch.trim().toLowerCase())).length === 0
              ? <div className="contestant-empty"><Users size={25}/><strong>{midseasonContestants.length ? "No contestants match your search" : "No available contestants"}</strong><span>{midseasonContestants.length ? "Try another name." : "All active registered contestants are already in the season, or there are no eligible reserve accounts."}</span></div>
              : <div className="midseason-roster">{midseasonContestants.filter(person => (person.profile_name || "").toLowerCase().includes(midseasonSearch.trim().toLowerCase()) || (person.username || "").toLowerCase().includes(midseasonSearch.trim().toLowerCase())).map(person => <div className="midseason-roster-row" key={person.user_id}>
                  <div className="midseason-avatar">{person.avatar_url ? <img src={person.avatar_url} alt=""/> : <span>{(person.profile_name || "?").slice(0,1).toUpperCase()}</span>}</div>
                  <div className="midseason-person-details"><strong>{person.profile_name || "Contestant"}</strong><small>{person.display_name || person.username ? `@${person.username || person.display_name}` : "Registered contestant"}</small></div>
                  <button type="button" className="primary-button" onClick={()=>addMidseasonContestant(person)} disabled={Boolean(midseasonBusy)}><Plus size={16}/>{midseasonBusy === person.user_id ? "Adding..." : "ADD TO SEASON"}</button>
                </div>)}</div>}
        </section>
      </details>}

      {/* Feed moderation and Production announcements have been removed from this page. */}

      <details className="production-accordion">
        <summary><span>Season reset</span><small>Danger zone · Reset season activity or cast</small></summary>
      <ProductionSeasonReset onResetComplete={(result) => {
        setSeasonStatus("preparing");
        setCastLocked(false);
        setLaunchedAt(null);
        if (result?.cast_cleared) setSelectedCastIds([]);
        setCastNotice(result?.cast_cleared
          ? "Season reset complete. The selected cast has been cleared."
          : "Season reset complete. The selected cast has been preserved.");
        setCastError("");
      }} />
      </details>
      </>}

    </div>
  );
}

function App() {
   const [session, setSession] = useState(null);
const [authLoading, setAuthLoading] = useState(true);
const [userRole, setUserRole] = useState(null);
const [roleLoading, setRoleLoading] = useState(false);
const [showLogin, setShowLogin] = useState(false);

useEffect(() => {
  let mounted = true;

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    if (!mounted) return;

    setSession(session);
    setAuthLoading(false);

    if (session) {
      setShowLogin(false);
    }
  });

  const initialiseAuth = async () => {
    const { data: { session }, error } = await supabase.auth.getSession();

    if (error) {
      console.error("Could not retrieve session:", error);
    }

    if (!mounted) return;

    if (session) {
      setSession(session);
      setAuthLoading(false);
      return;
    }

    // Public visitors use the Supabase anon key and public read RPCs.
    // Do not create an anonymous Auth user/session for read-only browsing.
    if (mounted) {
      setSession(null);
      setAuthLoading(false);
    }
  };

  initialiseAuth();

  return () => {
    mounted = false;
    subscription.unsubscribe();
  };
}, []);
  useEffect(() => {
  let mounted = true;

  const loadUserRole = async () => {
    if (!session?.user?.id) {
      setUserRole(null);
      setRoleLoading(false);
      return;
    }

    setRoleLoading(true);

    const { data, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", session.user.id)
      .maybeSingle();

    if (!mounted) return;

    if (error) {
  console.error("Could not load user role:", error);
  setUserRole(null);
} else {
  const role = data?.role ?? null;
  setUserRole(role);
}

    setRoleLoading(false);
  };

  loadUserRole();

  return () => {
    mounted = false;
  };
}, [session]);
  // Until real server-side authentication is connected, every browser is a public read-only visitor.
  // A URL parameter must never grant contestant or Production permissions.
  const isProduction = userRole === "production";
const isContestant = userRole === "contestant";

const isSpectator = !isProduction && !isContestant;
  const [circleLobby, setCircleLobby] = useState(null);
  const [lobbyLoading, setLobbyLoading] = useState(false);
  const [lobbyError, setLobbyError] = useState("");
  const [myCircleProfile, setMyCircleProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const loadMyCircleProfile = async () => {
    if (!isContestant || !session?.user?.id) {
      setMyCircleProfile(null);
      return;
    }
    setProfileLoading(true);
    const { data, error } = await supabase.rpc("get_my_circle_profile");
    if (error) {
      console.error("Could not load your Circle profile:", error);
      setMyCircleProfile(null);
    } else {
      setMyCircleProfile(data || null);
    }
    setProfileLoading(false);
  };

  useEffect(() => { loadMyCircleProfile(); }, [isContestant, session?.user?.id]);

  const saveMyCircleProfile = async (values) => {
    const { data, error } = await supabase.rpc("update_my_circle_profile", {
      p_profile: values
    });
    if (error) return { error: error.message || "We couldn't save your profile." };
    setMyCircleProfile(data || null);
    const { data: lobbyData, error: lobbyError } = await supabase.rpc("get_circle_lobby");
    if (!lobbyError) setCircleLobby(lobbyData || null);
    return { ok: true };
  };

  useEffect(() => {
    let mounted = true;
    const loadCircleLobby = async () => {
      // Public spectators do not need an Auth session; use the public read RPC.
      setLobbyLoading(true);
      setLobbyError("");
      const { data, error } = await supabase.rpc(
  isContestant ? "get_circle_lobby" : "get_public_circle_lobby"
);
      if (!mounted) return;
      if (error) {
        console.error("Could not load Circle lobby:", error);
        setLobbyError(error.message || "Unable to load the Circle.");
        setCircleLobby(null);
      } else {
        setCircleLobby(data || null);
      }
      setLobbyLoading(false);
    };
    loadCircleLobby();
    return () => { mounted = false; };
  }, [isContestant, isProduction, session?.user?.id]);

  const [feedPosts, setFeedPosts] = useState([]);
  const [feedLoading, setFeedLoading] = useState(false);
  const [feedError, setFeedError] = useState("");

  const loadCircleFeed = async () => {
    setFeedLoading(true);
    setFeedError("");
    const { data, error } = isProduction
      ? await supabase.rpc("production_list_circle_feed")
      : isSpectator
        ? await supabase.rpc("get_public_circle_feed")
        : await supabase.rpc("get_circle_feed");
    if (error) {
      console.error("Could not load Circle Feed:", error);
      setFeedError(error.message || "Unable to load the Circle Feed.");
      setFeedPosts([]);
    } else {
      setFeedPosts(Array.isArray(data) ? data : []);
    }
    setFeedLoading(false);
  };

  useEffect(() => { loadCircleFeed(); }, [isContestant, isProduction, session?.user?.id, circleLobby?.is_live]);

  const createContestantFeedPost = async (content, imagePath = null) => {
    const { data, error } = await supabase.rpc("create_circle_feed_post", { p_content: content, p_image_path: imagePath });
    if (error) return { error: error.message || "Could not publish your post." };
    await loadCircleFeed();
    return { ok: true, data };
  };

  const createProductionFeedPost = async (content, imagePath = null) => {
    const { data, error } = await supabase.rpc("production_create_circle_feed_post", { p_content: content, p_image_path: imagePath });
    if (error) return { error: error.message || "Could not publish the announcement." };
    await loadCircleFeed();
    return { ok: true, data };
  };

  const reactToCircleFeedPost = async (postId, reaction) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user?.id || user.is_anonymous) {
      return { error: "Please sign in with your account to like or dislike posts." };
    }
    const { data, error } = await supabase.rpc("toggle_circle_feed_reaction", {
      p_post_id: postId,
      p_reaction: reaction
    });

    if (error) {
      console.error("Could not react to post:", error);
      return { error: error.message || "Could not react to this post." };
    }

    // The reaction RPC returns the refreshed totals and this user's selection.
    // Apply them directly so Production can react even when its moderation feed
    // response does not include the contestant-only reaction summary fields.
    const reactionState = Array.isArray(data) ? data[0] : data;
    if (reactionState && typeof reactionState === "object") {
      setFeedPosts((current) => current.map((post) =>
        String(post.id) === String(postId)
          ? {
              ...post,
              likes: reactionState.likes ?? reactionState.like_count ?? post.likes ?? 0,
              dislikes: reactionState.dislikes ?? reactionState.dislike_count ?? post.dislikes ?? 0,
              my_reaction: reactionState.my_reaction ?? reactionState.reaction ?? null,
            }
          : post
      ));
    } else {
      await loadCircleFeed();
    }
    return { ok: true, data };
  };

  const deleteCircleFeedPost = async (postId) => {
    const post = feedPosts.find((item) => String(item.id) === String(postId));
    if (!post) {
      setFeedError("Could not find that post. Refresh the Circle Feed and try again.");
      return;
    }

    const confirmed = window.confirm(
      post.image_path
        ? "Delete this post and its photo permanently?"
        : "Delete this post permanently?"
    );
    if (!confirmed) return;

    setFeedError("");
    const { error } = await supabase.rpc("delete_circle_feed_post", { p_post_id: postId });
    if (error) {
      setFeedError(error.message || "Could not delete this post.");
      return;
    }

    // The database post is removed first. Then remove its private Storage object.
    // If Storage deletion is denied or fails, report it so the orphaned image
    // can be cleaned up without restoring the already-deleted post.
    if (post.image_path) {
      const { error: storageError } = await supabase.storage
        .from("circle-feed-media")
        .remove([post.image_path]);
      if (storageError) {
        setFeedError(
          `The post was deleted, but its photo could not be removed: ${storageError.message}`
        );
      }
    }

    await loadCircleFeed();
  };

  const [activeTab, setActiveTab] = useState(() => {
  return localStorage.getItem("jsreality_active_tab") || "circle";
});
useEffect(() => {
  localStorage.setItem("jsreality_active_tab", activeTab);
}, [activeTab]);
  const [totalUnreadChats,setTotalUnreadChats]=useState(0);
  useEffect(()=>{
    if(!session?.user?.id||isSpectator){setTotalUnreadChats(0);return;}
    let alive=true;
    const load=async()=>{
      const {data,error}=await supabase.rpc("get_chat_unread_counts");
      if(!alive||error)return;
      const total=(Array.isArray(data)?data:[]).reduce((sum,row)=>sum+(Number(row.unread_count)||0),0);
      setTotalUnreadChats(total);
    };
    load();
    const timer=window.setInterval(load,5000);
    window.addEventListener("chat-unread-updated",load);
    return()=>{alive=false;window.clearInterval(timer);window.removeEventListener("chat-unread-updated",load);};
  },[session?.user?.id,isSpectator,activeTab]);
  const [publicUsername, setPublicUsername] = useState(() => {
    const match = window.location.pathname.match(/^\/profile\/([^/]+)\/?$/i);
    return match ? decodeURIComponent(match[1]) : null;
  });
  useEffect(() => {
    const syncPath = () => {
      const match = window.location.pathname.match(/^\/profile\/([^/]+)\/?$/i);
      setPublicUsername(match ? decodeURIComponent(match[1]) : null);
    };
    window.addEventListener("popstate", syncPath);
    return () => window.removeEventListener("popstate", syncPath);
  }, []);
  const openPublicProfile = username => {
    if (!username) return;
    window.history.pushState({}, "", `/profile/${encodeURIComponent(username)}`);
    setPublicUsername(username);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const returnToCircle = () => {
    window.history.pushState({}, "", "/");
    setPublicUsername(null);
    setActiveTab("circle");
  };
  const [players] = useState([]);
  const [toast, setToast] = useState("");

  const activeLabel = navItems.find((n) => n.id === activeTab)?.label || "Circle";

const page = useMemo(() => {
  if (authLoading || roleLoading) {
    return (
      <div className="page">
        <h2>Loading JS REALITY...</h2>
      </div>
    );
  }

  if (showLogin) {
    return <Login />;
  }

  if (publicUsername) {
    return <PublicProfilePage username={publicUsername} onBack={returnToCircle} />;
  }

  switch (activeTab) {
    case "chats":
      return <ChatPage isProduction={isProduction} isSpectator={isSpectator} session={session} />;

    case "profile":
      return isContestant ? <ProfilePage profile={myCircleProfile} loading={profileLoading} onSave={saveMyCircleProfile} userId={session?.user?.id} /> : null;

    case "updates":
      return <UpdatesPage />;

    case "rules":
      return <RulesPage />;

    case "rankings":
      return (isContestant || isProduction) ? <RankingsPage isProduction={isProduction} /> : null;

    case "influencers":
      return (isContestant || isProduction) ? <InfluencersRoom isProduction={isProduction} /> : null;

     case "arcade":
  return (
    isContestant && circleLobby?.is_live && circleLobby?.in_cast
      ? <Arcade />
      : null
  ); 

    case "production":
      return isProduction ? (
        <ProductionControlRoom
          onProductionFeedPost={createProductionFeedPost}
          feedPosts={feedPosts}
          feedLoading={feedLoading}
          feedError={feedError}
          onDeleteFeedPost={deleteCircleFeedPost}
          onReactFeedPost={reactToCircleFeedPost}
        />
      ) : null;

    default:
      if (isProduction) return <ProductionCircleHome lobby={circleLobby} lobbyLoading={lobbyLoading} lobbyError={lobbyError} feedPosts={feedPosts} feedLoading={feedLoading} feedError={feedError} onFeedPost={createProductionFeedPost} onDeleteFeedPost={deleteCircleFeedPost} onReactFeedPost={reactToCircleFeedPost} onOpenProfile={openPublicProfile} />;
      return isContestant
        ? <CirclePage lobby={circleLobby} loading={lobbyLoading} error={lobbyError} setActiveTab={setActiveTab} onOpenProfile={openPublicProfile} feedPosts={feedPosts} feedLoading={feedLoading} feedError={feedError} onFeedPost={createContestantFeedPost} onDeleteFeedPost={deleteCircleFeedPost} onReactFeedPost={reactToCircleFeedPost} />
        : <CirclePage isSpectator={isSpectator || isProduction} lobby={circleLobby} loading={lobbyLoading} error={lobbyError} setActiveTab={setActiveTab} onOpenProfile={openPublicProfile} feedPosts={feedPosts} feedLoading={feedLoading} feedError={feedError} onFeedPost={createContestantFeedPost} onDeleteFeedPost={deleteCircleFeedPost} onReactFeedPost={reactToCircleFeedPost} />;
  }
}, [
  activeTab,
  publicUsername,
  feedPosts,
  feedLoading,
  feedError,
  isSpectator,
  isProduction,
  isContestant,
  players,
  circleLobby,
  lobbyLoading,
  lobbyError,
  myCircleProfile,
  profileLoading,
  authLoading,
  roleLoading,
  showLogin
]);

  return <div className="app-shell">
    <header className="topbar">
      <div className="brand"><div className="brand-mark"><span /></div><div><strong>JS REALITY</strong><small>THE CIRCLE</small></div></div>
      <div className="top-actions">
          {(isContestant || isProduction) && <RankingCountdown isProduction={isProduction} />}
          <div className="header-season-status"><span /> LIVE</div>
  {isSpectator && (
    <button
      className="primary-button"
      onClick={() => setShowLogin(true)}
    >
      LOG IN
    </button>
  )}



  {!isSpectator && (
    <button
      className="icon-button"
      aria-label="Sign out"
      onClick={async () => {
        await supabase.auth.signOut();
        setShowLogin(false);
        setActiveTab("circle");
      }}
    >
      <LogOut size={22} />
    </button>
  )}
</div>
    </header>
    {!publicUsername && isSpectator && <div className="spectator-topline"><Eye size={15} /> PUBLIC SPECTATOR VIEW · READ ONLY</div>}
    <main className="main-content">{page}</main>
    {!publicUsername && <nav className="bottom-nav" aria-label="Main navigation">
      {navItems.map(({ id, label, icon: Icon }) => {
  // Public spectators can view the Circle and read-only Group Chat.
  if (id === "arcade" && !(isContestant && circleLobby?.is_live && circleLobby?.in_cast)) return null;
  if (isSpectator && id !== "circle" && id !== "chats") return null;

  // Production accounts do not use the contestant profile editor.
  if (isProduction && id === "profile") return null;

  // Contestants must never see the Production dashboard.
  if (isContestant && id === "production") return null;

  // Only Production accounts can see the Production dashboard.
  if (id === "production" && !isProduction) return null;
        return <button key={id} className={`nav-item ${activeTab === id ? "selected" : ""}`} onClick={() => setActiveTab(id)}>
          <span className="nav-icon-wrap"><Icon size={25} />{id === "chats" && totalUnreadChats>0 && <i className="nav-badge">{totalUnreadChats>99?"99+":totalUnreadChats}</i>}</span><span>{label}</span>
        </button>;
      })}
    </nav>}
    {toast && <div className="toast"><CheckCheck size={17} />{toast}</div>}
  </div>;
}

export default App;
