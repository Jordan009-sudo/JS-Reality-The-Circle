import Login from "./Login";
import { useEffect, useMemo, useState } from "react";
import {
  Home, MessageCircle, UserRound, Megaphone, CircleHelp, ShieldCheck, Trophy,
  Bell, LogOut, Search, Send, Globe2, Users, LockKeyhole, Radio,
  CalendarDays, Sparkles, Settings, Trash2, Plus, ArrowLeft, Eye,
  CheckCheck, MoreHorizontal, Crown, Star, Image as ImageIcon, X,
  Pencil, KeyRound, UserX, UserCheck, Save
} from "lucide-react";
import "./App.css";
import { supabase } from './lib/supabase'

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


function ChatPage({ isProduction, session }) {
  const [people,setPeople]=useState([]),[conversations,setConversations]=useState([]),[activeConversation,setActiveConversation]=useState(null),[messages,setMessages]=useState([]),[draft,setDraft]=useState(""),[loading,setLoading]=useState(true),[error,setError]=useState(""),[busy,setBusy]=useState(false),[mobileChatOpen,setMobileChatOpen]=useState(false);
  const loadConversations=async()=>{const {data,error}=await supabase.rpc("get_chat_conversations");if(error){setError(error.message);return;}const rows=Array.isArray(data)?data:[];setConversations(rows);setActiveConversation(old=>old&&rows.some(r=>r.id===old)?old:(rows.find(r=>r.kind==="group")?.id||rows[0]?.id||null));};
  const loadMessages=async(id=activeConversation, kind=null)=>{
    if(!id) return;
    const result = await supabase.rpc("get_chat_messages",{p_conversation_id:id});
    if(result.error) setError(result.error.message);
    else setMessages(Array.isArray(result.data)?result.data:[]);
  };
  useEffect(()=>{let alive=true;const start=async()=>{setLoading(true);setError("");const [c,p]=await Promise.all([supabase.rpc("get_chat_conversations"),supabase.rpc("get_chat_people")]);if(!alive)return;if(c.error)setError(c.error.message);else{const rows=Array.isArray(c.data)?c.data:[];setConversations(rows);setActiveConversation(rows.find(r=>r.kind==="group")?.id||rows[0]?.id||null);}if(p.error)setError(p.error.message);else setPeople(Array.isArray(p.data)?p.data:[]);if(alive)setLoading(false);};start();return()=>{alive=false;};},[session?.user?.id]);
  useEffect(()=>{if(activeConversation)loadMessages(activeConversation);},[activeConversation,conversations]);
  useEffect(()=>{const t=window.setInterval(()=>{if(activeConversation)loadMessages(activeConversation);},4000);return()=>window.clearInterval(t);},[activeConversation]);
  const openPrivate=async p=>{setError("");const {data,error}=await supabase.rpc("open_private_chat",{p_other_user_id:p.user_id});if(error){setError(error.message);return;}await loadConversations();setActiveConversation(data);setMobileChatOpen(true);};
  const send=async()=>{
    const content=draft.trim();
    if(!content||busy) return;
    setBusy(true); setError("");
    let result;
    if (isProduction) {
      result = await supabase.rpc("production_send_conversation_message",{p_conversation_id:activeConversation,p_content:content});
    } else {
      result = await supabase.rpc("send_chat_message",{p_conversation_id:activeConversation,p_content:content});
    }
    if(result.error) setError(result.error.message);
    else { setDraft(""); await loadMessages(activeConversation); }
    setBusy(false);
  };
  const remove=async id=>{const {error}=await supabase.rpc("delete_chat_message",{p_message_id:id});if(error)setError(error.message);else await loadMessages(activeConversation);};
  const active=conversations.find(c=>c.id===activeConversation);
  return <div className="page chat-page"><div className="page-heading"><div></div></div>
    <div className={`chat-layout persistent-chat-layout ${mobileChatOpen?"mobile-chat-open":"mobile-chat-list"}`}><aside className="chat-sidebar panel"><div className="chat-sidebar-title"><strong>Messages</strong></div>
      {conversations.map(c=><button key={c.id} className={`chat-choice ${activeConversation===c.id?"active":""}`} onClick={()=>{setActiveConversation(c.id);setMobileChatOpen(true);}}><span className="chat-choice-icon">{c.kind==="group"?<Users size={19}/>:<MessageCircle size={19}/>}</span><span className="chat-choice-copy"><strong>{c.title}</strong><small>{c.kind==="private"?"Private conversation":"Season 3 contestants"}</small></span></button>)}
      <div className="sidebar-label">START A PRIVATE CHAT</div>{people.map(p=><button key={p.user_id} className="chat-choice" onClick={()=>openPrivate(p)}><Avatar player={{name:p.profile_name,avatar_url:p.avatar_url}} size="small"/><span className="chat-choice-copy"><strong>{p.profile_name}</strong><small>Message privately</small></span></button>)}</aside>
      <section className={`conversation panel ${mobileChatOpen?"mobile-conversation-visible":""}`}><header className="conversation-header"><button className="chat-back-button" onClick={()=>setMobileChatOpen(false)} aria-label="Back to conversations"><ArrowLeft size={21}/></button>{active?.kind==="private"?<Avatar player={{name:active.title,avatar_url:active.avatar_url||people.find(p=>p.profile_name===active.title)?.avatar_url}} size="small"/>:<div className="conversation-title-icon"><MessageCircle size={21}/></div>}<div className="conversation-title"><strong>{active?.title||"Conversations"}</strong><small>{active?.kind==="private"?"Private conversation":active?.kind==="group"?"Season 3 contestants":"Conversation"}</small></div><span className="live-pill"><span/> LIVE</span></header>
        <div className="message-list">{loading?<div className="empty-state"><strong>Loading messages...</strong></div>:messages.map(m=><article key={m.id} className={`message ${m.is_production?"production-message":"contestant-message"}`}>{m.is_production?<div className="production-message-top"><Avatar player={{name:m.sender_name||"JS REALITY",avatar_url:m.sender_avatar_url||m.author_avatar_url}} size="small"/><strong>{m.sender_name||m.author_name||"JS REALITY"}</strong><span className="production-tag">PRODUCTION</span><time>{new Date(m.created_at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</time></div>:<div className="message-meta"><strong>{m.sender_name||"Contestant"}</strong><time>{new Date(m.created_at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</time></div>}<p>{m.content}</p>{isProduction&&<button className="icon-button danger-button" onClick={()=>remove(m.id)} aria-label="Delete message"><Trash2 size={15}/></button>}</article>)}
        {!loading&&messages.length===0&&<div className="empty-state"><MessageCircle size={28}/><strong>No messages yet</strong><span>Start the conversation.</span></div>}</div>
        <footer className="composer-area"><div className="composer"><input value={draft} maxLength={1000} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder="Write a message..."/><button className="send-button" onClick={send} disabled={!draft.trim()||busy}><Send size={18}/></button></div><small className="chat-footnote">Messages are stored in Supabase. Production can review contestant conversations.</small></footer>
      </section></div>{error&&<div className="contestant-notice error chat-error">{error}</div>}</div>;
}

function CircleFeed({ posts, loading, error, onPost, onDelete, onReact, isProduction = false, canPost = false }) {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [reactionBusy, setReactionBusy] = useState(null);

  const publish = async () => {
    const content = draft.trim();
    if (!content || busy) return;
    setBusy(true);
    setNotice("");
    const result = await onPost(content);
    if (result?.error) setNotice(result.error);
    else setDraft("");
    setBusy(false);
  };

  const react = async (postId, reaction) => {
    if (!onReact || reactionBusy) return;
    setReactionBusy(`${postId}-${reaction}`);
    setNotice("");
    const result = await onReact(postId, reaction);
    if (result?.error) setNotice(result.error);
    setReactionBusy(null);
  };

  return (
    <section className="circle-feed-section">
      <style>{`.feed-reactions{display:flex;align-items:center;gap:10px;margin-top:14px;padding-top:12px;border-top:1px solid var(--border,rgba(255,255,255,.12))}.feed-reaction-button{display:inline-flex;align-items:center;gap:7px;padding:7px 12px;border:1px solid var(--border,rgba(255,255,255,.18));border-radius:999px;background:transparent;color:inherit;cursor:pointer;font:inherit}.feed-reaction-button.selected{border-color:var(--accent,#8b7cff);background:rgba(139,124,255,.14)}.feed-reaction-button:disabled{cursor:not-allowed;opacity:.65}`}</style>
      <div className="section-heading"><div><div className="eyebrow">THE CIRCLE · SOCIAL FEED</div><h2>{isProduction ? "Circle Feed moderation" : "The Circle Feed"}</h2></div><span className="count-pill">{posts.length} posts</span></div>
      {canPost && !isProduction && <div className="feed-composer panel">
        <label htmlFor="circle-feed-draft">Share something with the Circle</label>
        <textarea id="circle-feed-draft" value={draft} maxLength={500} onChange={(e) => setDraft(e.target.value)} placeholder="What's on your mind?" rows={3} />
        <div className="feed-compose-footer"><small>{draft.length}/500 characters</small><button className="primary-button" onClick={publish} disabled={!draft.trim() || busy}><Send size={16} />{busy ? "Posting..." : "Post to the Circle"}</button></div>
        {notice && <p className="feed-error">{notice}</p>}
      </div>}
      {isProduction && <p className="hero-subtitle">Review contestant posts and remove anything that breaks the rules.</p>}
      {loading ? <div className="empty-state"><strong>Loading the Circle Feed...</strong></div> : error ? <div className="contestant-notice error">{error}</div> : posts.length === 0 ? <div className="empty-state"><MessageCircle size={28} /><strong>No posts yet</strong><span>Be the first to share something with the Circle.</span></div> : (
        <div className="circle-feed-list">{posts.map((post) => (
          <article className={`feed-post panel ${post.is_production ? "feed-post-production" : ""}`} key={post.id}>
            <div className="feed-post-header">
              {post.is_production && !post.author_avatar_url
                ? <div className="feed-production-avatar"><ShieldCheck size={20} /></div>
                : <Avatar player={{ name: post.author_name || "JS REALITY", avatar_url: post.author_avatar_url }} size="small" />}
              <div className="feed-post-author"><strong>{post.author_name || (post.is_production ? "JS REALITY" : "Contestant")}</strong><small>{post.is_production ? "PRODUCTION" : "THE CIRCLE"} · {new Date(post.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</small></div>
              {post.is_production && <span className="production-tag">PRODUCTION</span>}
              {(isProduction || post.is_mine) && <button className="icon-button danger-button" onClick={() => onDelete(post.id)} aria-label="Delete post"><Trash2 size={17} /></button>}
            </div>
            <p className="feed-post-content">{post.content}</p>
            <div className="feed-reactions" aria-label="Post reactions">
              <button
                type="button"
                className={`feed-reaction-button ${post.my_reaction === "like" ? "selected" : ""}`}
                onClick={() => react(post.id, "like")}
                disabled={!onReact || Boolean(reactionBusy)}
                aria-pressed={post.my_reaction === "like"}
              >
                👍 <span>{Number(post.likes || 0)}</span>
              </button>
              <button
                type="button"
                className={`feed-reaction-button ${post.my_reaction === "dislike" ? "selected" : ""}`}
                onClick={() => react(post.id, "dislike")}
                disabled={!onReact || Boolean(reactionBusy)}
                aria-pressed={post.my_reaction === "dislike"}
              >
                👎 <span>{Number(post.dislikes || 0)}</span>
              </button>
            </div>
          </article>
        ))}</div>
      )}
    </section>
  );
}


function CircleRatings() {
  const [state, setState] = useState(null);
  const [scores, setScores] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = async () => {
    const { data, error } = await supabase.rpc("get_my_circle_rating_state");
    if (error) { setError(error.message); setState(null); }
    else {
      setError(""); setState(data || null);
      if (data?.players?.length) {
        setScores(old => {
          const next = { ...old };
          data.players.forEach(p => { if (!next[p.user_id]) next[p.user_id] = 3; });
          return next;
        });
      }
    }
    setLoading(false);
  };
  useEffect(() => { load(); const timer = window.setInterval(load, 5000); return () => window.clearInterval(timer); }, []);

  const submit = async () => {
    if (!state?.round?.id || busy) return;
    setBusy(true); setError(""); setNotice("");
    const ratings = (state.players || []).map(p => ({ target_user_id: p.user_id, score: Number(scores[p.user_id] || 3) }));
    const { error } = await supabase.rpc("submit_circle_ratings", { p_round_id: state.round.id, p_ratings: ratings });
    if (error) setError(error.message);
    else { setNotice("Your ratings have been submitted. You cannot change them once submitted."); await load(); }
    setBusy(false);
  };

  if (loading) return <section className="panel circle-ratings-card"><strong>Loading ratings...</strong></section>;
  if (error && !state) return <section className="panel circle-ratings-card"><h2>Circle Ratings</h2><div className="rating-alert error">{error}</div></section>;
  if (!state || state.status === "none") return <section className="panel circle-ratings-card"><div className="rating-heading"><div><div className="eyebrow">THE CIRCLE · YOUR NEXT MOVE</div><h2>Ratings</h2></div><span className="rating-status">NOT OPEN</span></div><p>There isn't a ratings round open right now. Production will notify the Circle when it's time to rate.</p></section>;
  if (state.status === "open" && state.submitted) return <section className="panel circle-ratings-card"><div className="rating-heading"><div><div className="eyebrow">THE CIRCLE · RATINGS</div><h2>Your ratings are locked in</h2></div><span className="rating-status open">SUBMITTED</span></div><div className="rating-success">✓ Your ratings have been submitted successfully. Results will be revealed when Production closes the round.</div></section>;
  if (state.status === "open") return <section className="panel circle-ratings-card"><div className="rating-heading"><div><div className="eyebrow">THE CIRCLE · ROUND {state.round.round_number}</div><h2>Rate your fellow Circle contestants</h2></div><span className="rating-status open">RATINGS OPEN</span></div><p>Give every other contestant a rating from 1 to 5 stars. Your ratings are private and cannot be changed after submission.</p><div className="rating-player-list">{(state.players || []).map(p => <div className="rating-player-row" key={p.user_id}><div className="rating-player-identity">{p.avatar_url ? <img src={p.avatar_url} alt=""/> : <span>{p.profile_name?.slice(0,1) || "?"}</span>}<strong>{p.profile_name}</strong></div><div className="rating-stars" aria-label={`Rating ${scores[p.user_id] || 3} out of 5`}>{[1,2,3,4,5].map(n => <button type="button" key={n} className={n <= (scores[p.user_id] || 3) ? "selected" : ""} onClick={() => setScores(old => ({...old,[p.user_id]:n}))} aria-label={`${n} stars`}>★</button>)}</div></div>)}</div>{error && <div className="rating-alert error">{error}</div>}{notice && <div className="rating-success">{notice}</div>}<div className="rating-submit-row"><small>Rate all {state.players?.length || 0} other contestants before submitting.</small><button className="primary-button" onClick={submit} disabled={busy || !state.players?.length}>{busy ? "Submitting..." : "Submit my ratings"}</button></div></section>;
  return <section className="panel circle-ratings-card"><div className="rating-heading"><div><div className="eyebrow">THE CIRCLE · ROUND {state.round?.round_number || "—"}</div><h2>Your Influencers</h2></div><span className="rating-status published">RESULTS REVEALED</span></div><p>The Circle has spoken. These two contestants received the highest average ratings and are this round's Influencers.</p><div className="influencer-result-grid">{(state.influencers || []).map((p,i)=><div className="influencer-result" key={p.user_id}><Crown size={24}/><span>INFLUENCER {i+1}</span><strong>{p.profile_name}</strong><small>{Number(p.average_rating).toFixed(2)} average rating</small></div>)}</div></section>;
}

function ProductionCircleHome({ lobby, lobbyLoading, lobbyError, feedPosts, feedLoading, feedError, onFeedPost, onDeleteFeedPost, onReactFeedPost }) {
  const [announcement, setAnnouncement] = useState("");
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
    <div className="eyebrow">JS REALITY · SEASON 03</div><h1 className="hero-title">The Circle</h1>
    <p className="hero-subtitle">Production view · Current Season 3 cast, Circle Feed and official announcements.</p>
    <section className="panel circle-ratings-card production-cast-panel">
      <div className="section-heading"><div><h2>Meet your Circle</h2><p>Current Season 3 contestants and their Circle profiles.</p></div><span className="count-pill">{players.length} contestants</span></div>
      {lobbyLoading ? <div className="empty-state"><strong>Loading the current cast...</strong><span>Retrieving contestant profiles.</span></div>
        : lobbyError ? <div className="rating-alert error">We couldn't load the current cast: {lobbyError}</div>
        : !lobby?.is_live ? <div className="empty-state"><strong>Season 3 is not live</strong><span>The cast will appear here when the season is live.</span></div>
        : players.length === 0 ? <div className="empty-state"><strong>No contestants returned</strong><span>The public Circle lobby did not return any player profiles.</span></div>
        : <div className="player-grid production-player-grid">
            {players.map((player, index) => <article className="player-card panel" key={player.id || player.user_id || player.name || index}>
              <div className={`player-cover cover-${["blue", "purple", "pink", "orange", "green", "teal"][index % 6]}`}><Avatar player={player} size="large" /></div>
              <div className="player-card-body"><div className="player-card-name"><h3>{player.name || player.profile_name || "Contestant"}</h3></div><p className="player-bio">{player.bio || "No Circle bio added yet."}</p><span className={`player-status ${player.is_blocked ? "blocked" : ""}`}>{player.is_blocked ? "BLOCKED" : "IN THE CIRCLE"}</span></div>
            </article>)}
          </div>}
    </section>
    <section className="panel production-compose circle-production-announcement">
      <div className="section-heading"><div><h2>Post as Production</h2><p>Announcements are published directly to the live Circle Feed with distinctive Production styling.</p></div><span className="production-tag">OFFICIAL</span></div>
      <textarea value={announcement} onChange={e=>setAnnouncement(e.target.value)} maxLength={1000} rows={4} placeholder="Write an official Production message..."/>
      <div className="compose-actions"><small>{announcement.length}/1000</small><button className="primary-button" onClick={publish} disabled={!announcement.trim()||busy}><Send size={16}/>{busy?"Publishing...":"Publish message"}</button></div>
      {notice && <div className={notice.includes("published")?"rating-success":"rating-alert error"}>{notice}</div>}
    </section>
    <CircleFeed posts={feedPosts} loading={feedLoading} error={feedError} onPost={async()=>({error:"Only Production announcements can be published here."})} onDelete={onDeleteFeedPost} onReact={onReactFeedPost} isProduction />
  </div>;
}

function RankingsPage({ isProduction }) {
  return <div className="page narrow-page"><div className="eyebrow">THE CIRCLE · GAME RESULTS</div><h1 className="hero-title">Rankings</h1><p className="hero-subtitle">Ratings rounds, published results and the Influencers of each round.</p>{isProduction ? <ProductionRatings seasonStatus="live"/> : <CircleRatings/>}</div>;
}

function InfluencersRoom({ isProduction }) {
  const [state,setState]=useState(null); const [messages,setMessages]=useState([]); const [draft,setDraft]=useState("");
  const [target,setTarget]=useState(""); const [busy,setBusy]=useState(false); const [error,setError]=useState(""); const [notice,setNotice]=useState("");
  const load=async()=>{ const {data,error}=await supabase.rpc(isProduction?"production_get_influencers_room":"get_influencers_room_state"); if(error){setError(error.message);return;} setError("");setState(data||{});setMessages(data?.messages||[]); };
  useEffect(()=>{load();const t=setInterval(load,4000);return()=>clearInterval(t);},[isProduction]);
  const send=async()=>{if(!draft.trim()||busy)return;setBusy(true);const {error}=await supabase.rpc("send_influencers_room_message",{p_content:draft.trim()});if(error)setError(error.message);else{setDraft("");await load();}setBusy(false);};
  const vote=async()=>{if(!target||busy)return;setBusy(true);setError("");const {error}=await supabase.rpc("submit_influencer_block_vote",{p_target_user_id:target});if(error)setError(error.message);else{setNotice("Your block decision has been submitted.");await load();}setBusy(false);};
  const confirm=async()=>{if(!state?.decision?.id||busy)return;if(!window.confirm("Confirm the Influencers’ agreed blocking decision?"))return;setBusy(true);const {error}=await supabase.rpc("production_confirm_influencer_block",{p_decision_id:state.decision.id});if(error)setError(error.message);else{setNotice("The Influencers’ decision has been confirmed by Production.");await load();}setBusy(false);};
  const influencers=state?.influencers||[];
  return <div className="page narrow-page"><div className="eyebrow">THE CIRCLE · PRIVATE ROOM</div><h1 className="hero-title">Influencers’ Room</h1><p className="hero-subtitle">A private space for the current Influencers to discuss their blocking decision.</p>
    {error&&<div className="rating-alert error">{error}</div>}{notice&&<div className="rating-success">{notice}</div>}
    {!state?.available || (!isProduction && !state?.is_influencer) ? <section className="panel circle-ratings-card"><h2>{state?.available ? "Influencers only" : "The room is closed"}</h2><p>{state?.available ? "This private room is only visible to the two current Influencers." : "The Influencers’ Room opens once the ratings results have been published."}</p></section> : <>
      <section className="panel circle-ratings-card"><div className="rating-heading"><h2>{isProduction?"Production · Room monitoring":"Current Influencers"}</h2><span className="rating-status published">PRIVATE</span></div><div className="influencer-result-grid">{influencers.map((p,i)=><div className="influencer-result" key={p.user_id}><Crown/><span>INFLUENCER {i+1}</span><strong>{p.profile_name}</strong></div>)}</div>
      <div className="influencer-room-messages">{messages.map(m=><article className="message contestant-message" key={m.id}><div className="message-meta"><strong>{m.profile_name}</strong><time>{new Date(m.created_at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</time></div><p>{m.content}</p></article>)}{!messages.length&&<div className="empty-state"><strong>No messages yet</strong><span>Start the discussion.</span></div>}</div>
      {!isProduction&&state.is_influencer&&<div className="composer influencer-room-composer"><input value={draft} maxLength={1000} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder="Discuss your decision..."/><button className="send-button" onClick={send} disabled={!draft.trim()||busy}><Send size={17}/></button></div>}
      {isProduction&&<div className="influencer-production-review"><h3>Blocking decision</h3>{state.decision?<><p>Agreed target: <strong>{state.decision.target_profile_name||"Contestant"}</strong></p><p>Status: <strong>{state.decision.status}</strong></p>{state.decision.status==="pending_confirmation"&&<button className="primary-button" disabled={busy} onClick={confirm}>Confirm blocking decision</button>}</>:<p>The Influencers have not agreed on a blocking decision yet.</p>}</div>}
      {!isProduction&&state.is_influencer&&<div className="influencer-block-vote"><h3>Agree on who to block</h3><p>Both Influencers must select the same contestant. Production will then review and confirm the decision.</p><select value={target} onChange={e=>setTarget(e.target.value)}><option value="">Choose a contestant...</option>{(state.eligible_targets||[]).map(p=><option key={p.user_id} value={p.user_id}>{p.profile_name}</option>)}</select><button className="primary-button" disabled={!target||busy||state.decision?.status==="pending_confirmation"||state.decision?.status==="confirmed"} onClick={vote}>BLOCK</button></div>}
      </section></>}
  </div>;
}


 function CirclePage({ lobby, loading, error, isSpectator, setActiveTab, feedPosts, feedLoading, feedError, onFeedPost, onDeleteFeedPost, onReactFeedPost }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  if (loading) {
    return <div className="page"><div className="empty-state"><strong>Opening your Circle...</strong><span>Loading your Season 3 profiles.</span></div></div>;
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
          <div><h2>Your Circle is getting ready.</h2><p>Production is preparing Season 3. Your Circle profiles and conversations will open here when the season officially launches.</p></div>
        </section>
      </div>
    );
  }

  if (!lobby.in_cast && !isSpectator) {
    return (
      <div className="page narrow-page">
        <div className="eyebrow">JS REALITY · SEASON 03</div>
        <h1 className="hero-title">The Circle</h1>
        <div className="info-note"><ShieldCheck size={19} /><span>This account is not part of the active Season 3 cast. Please contact Production if you think this is incorrect.</span></div>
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
      <p className="hero-subtitle">{isSpectator ? "View the current Season 3 cast and their Circle profiles." : `Welcome to your Circle, ${ownProfile?.name || "Contestant"}.`}</p>
      
      <div className="section-divider" />
      <div className="section-heading"><h2>Meet your Circle</h2><span className="count-pill">{players.length} contestants</span></div>
      <div className="player-tools">
        
      </div>
      <div className="player-grid">
        {filtered.map((player, index) => <article className={`player-card panel ${player.is_me ? "my-circle-card" : ""}`} key={player.id || player.name}>
          <div className={`player-cover cover-${["blue", "purple", "pink", "orange", "green", "teal"][index % 6]}`}><Avatar player={player} size="large" /></div>
          <div className="player-card-body"><div className="player-card-name"><h3>{player.name}</h3>{player.is_me && <span className="my-profile-label">YOU</span>}</div><p className="player-bio">{player.bio || "No Circle bio added yet."}</p><span className={`player-status ${player.is_blocked ? "blocked" : ""}`}>
  {player.is_blocked ? "BLOCKED" : "IN THE CIRCLE"}
</span></div>
        </article>)}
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
/>
</div>
  );
}

function Stat({ icon: Icon, number, label }) {
  return <div className="stat-item"><div className="stat-icon"><Icon size={25} /></div><div><strong>{number}</strong><span>{label}</span></div></div>;
}

function ProfilePage({ profile, loading, onSave }) {
  const [name, setName] = useState(profile?.name || "");
  const [bio, setBio] = useState(profile?.bio || "");
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || "");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("success");

  useEffect(() => {
    setName(profile?.name || "");
    setBio(profile?.bio || "");
    setAvatarUrl(profile?.avatar_url || "");
  }, [profile?.name, profile?.bio, profile?.avatar_url]);

  if (loading) return <div className="page"><div className="empty-state"><strong>Loading your profile...</strong><span>Retrieving your Circle identity.</span></div></div>;
  if (!profile) return <div className="page narrow-page"><div className="eyebrow">YOUR CIRCLE IDENTITY</div><h1>My Profile</h1><div className="info-note"><ShieldCheck size={19} /><span>Your Circle profile is available to contestants selected for Season 3. If you believe this is an error, contact Production.</span></div></div>;

  const submit = async (event) => {
    event.preventDefault();
    setNotice("");
    if (!name.trim()) { setNoticeType("error"); setNotice("Your Circle name is required."); return; }
    if (name.trim().length > 30) { setNoticeType("error"); setNotice("Your Circle name must be 30 characters or fewer."); return; }
    if (bio.length > 160) { setNoticeType("error"); setNotice("Your bio must be 160 characters or fewer."); return; }
    if (avatarUrl.trim() && !/^https:\/\//i.test(avatarUrl.trim())) { setNoticeType("error"); setNotice("Please use a secure image URL beginning with https://."); return; }
    setSaving(true);
    const result = await onSave({ profile_name: name.trim(), bio: bio.trim(), avatar_url: avatarUrl.trim() || null });
    setSaving(false);
    setNoticeType(result?.error ? "error" : "success");
    setNotice(result?.error || "Your Circle profile has been updated.");
  };

  return <div className="page narrow-page"><div className="eyebrow">YOUR CIRCLE IDENTITY</div><h1>My Profile</h1><p className="hero-subtitle">Create the identity the other contestants will get to know.</p>
    <section className="profile-card panel"><div className="profile-cover"><Avatar player={{ ...profile, name, avatar_url: avatarUrl }} size="profile" /></div><div className="profile-details"><h2>{name || profile.name}</h2><p>{bio || "Your bio will appear here."}</p><div className="profile-tags"><span>Season 3 contestant</span><span>Circle identity</span></div></div></section>
    <form className="circle-profile-editor panel" onSubmit={submit}>
      <div className="section-heading"><div><h2>Edit your profile</h2><p>These details are visible to other contestants in the Circle.</p></div></div>
      <label>Circle name</label><input className="circle-profile-input" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} placeholder="Your Circle name" required />
      <div className="profile-field-caption">This is the name other contestants will see. {name.length}/30</div>
      <label>Profile picture URL</label><input className="circle-profile-input" type="url" value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} placeholder="https://..." />
      <div className="profile-field-caption">Use a direct image link beginning with https://. Leave blank to use your initials.</div>
      <label>Bio</label><textarea className="circle-profile-input circle-profile-textarea" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={160} rows={4} placeholder="Tell the Circle a little about yourself..." />
      <div className="profile-field-caption">{bio.length}/160 characters</div>
      {notice && <div className={`profile-save-notice ${noticeType}`}>{notice}</div>}
      <div className="profile-save-row"><span>Your real identity is never shown to other contestants.</span><button className="primary-button" type="submit" disabled={saving}>{saving ? "Saving..." : <><Save size={16} /> Save profile</>}</button></div>
    </form>
    <div className="info-note"><ShieldCheck size={19} /><span>Production can see your account details for game administration. Other contestants see only your Circle name, profile picture and bio.</span></div>
  </div>;
}

function UpdatesPage() {
  return <div className="page narrow-page"><div className="eyebrow">FROM THE PRODUCTION TEAM</div><h1>Updates</h1><p className="hero-subtitle">Important announcements from JS Reality.</p>
    <ProductionMessage message={{ time: "TODAY · 19:30", text: "Welcome to JS Reality: The Circle Season 3. Keep an eye on this page for official announcements, schedules and important game information." }} />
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
  const load = async () => {
    const { data, error } = await supabase.rpc("production_get_rating_rounds");
    if (error) setError(error.message); else { setError(""); setData(data || {active_cast_count:0,rounds:[]}); }
    setLoading(false);
  };
  useEffect(() => { load(); const timer = window.setInterval(load, 5000); return () => window.clearInterval(timer); }, []);
  const start = async () => {
    setBusy(true); setError(""); setNotice("");
    const { error } = await supabase.rpc("production_start_rating_round");
    if (error) setError(error.message); else { setNotice("A new ratings round is now open."); await load(); }
    setBusy(false);
  };
  const close = async id => {
    if (!window.confirm("Close ratings and calculate the two Influencers? Contestants will no longer be able to submit ratings.")) return;
    setBusy(true); setError(""); setNotice("");
    const { error } = await supabase.rpc("production_close_rating_round", { p_round_id:id });
    if (error) setError(error.message); else { setNotice("Ratings closed. The two Influencers have been revealed to the Circle."); await load(); }
    setBusy(false);
  };
  const rounds = data?.rounds || [];
  const openRound = rounds.find(r => r.status === "open");
  const latest = rounds[0];
  return <section className="panel production-compose ratings-admin"><div className="section-heading"><div><div className="eyebrow">GAME MANAGEMENT</div><h2>Ratings &amp; Influencers</h2><p>Open a ratings round, monitor submissions and reveal the two highest-rated contestants.</p></div><span className="production-tag">PRODUCTION ONLY</span></div>
    {loading ? <div className="empty-state"><strong>Loading ratings...</strong></div> : <><div className="ratings-admin-summary"><div><strong>{data?.active_cast_count || 0}</strong><span>Active cast members</span></div><div><strong>{openRound ? `${openRound.submitted_count}/${openRound.required_count}` : "—"}</strong><span>Ratings submitted</span></div><div><strong>{latest?.round_number || "—"}</strong><span>Latest round</span></div></div>
    {openRound ? <div className="ratings-round-card"><div><span className="rating-status open">ROUND {openRound.round_number} · OPEN</span><h3>Ratings are underway</h3><p>{openRound.submitted_count} of {openRound.required_count} contestants have submitted their ratings.</p></div><button className="primary-button" disabled={busy || openRound.submitted_count < openRound.required_count} onClick={() => close(openRound.id)}>{busy ? "Please wait..." : "Close ratings & reveal Influencers"}</button>{openRound.submitted_count < openRound.required_count && <small>All active contestants must submit before this round can close.</small>}</div> : <div className="ratings-round-card"><div><h3>{data?.active_cast_count >= 2 ? "Ready for the next ratings round?" : "At least two active cast members are required."}</h3><p>Each active contestant rates every other contestant from 1 to 5 stars. The two highest average scores become Influencers.</p>{seasonStatus !== "live" && <small className="ratings-prerequisite">Season 3 must be launched before ratings can start.</small>}</div><button className="primary-button" disabled={busy || (data?.active_cast_count || 0) < 2 || seasonStatus !== "live"} onClick={start}>{busy ? "Opening..." : "Start ratings round"}</button></div>}
    {latest?.status === "published" && <div className="admin-influencers"><h3>Round {latest.round_number} · Influencers</h3><div className="influencer-result-grid">{(latest.influencers || []).map((p,i)=><div className="influencer-result" key={p.user_id}><Crown size={22}/><span>INFLUENCER {i+1}</span><strong>{p.profile_name}</strong><small>{Number(p.average_rating).toFixed(2)} average · {p.rating_count} ratings</small></div>)}</div></div>}
    {rounds.length > 0 && <div className="ratings-history"><h3>Ratings history</h3>{rounds.map(r=><div className="ratings-history-row" key={r.id}><strong>Round {r.round_number}</strong><span className={`rating-status ${r.status === "open" ? "open" : "published"}`}>{r.status === "open" ? "OPEN" : "PUBLISHED"}</span><small>{r.submitted_count}/{r.required_count} submitted</small></div>)}</div>}
    </>}{error && <div className="rating-alert error">{error}</div>}{notice && <div className="rating-success">{notice}</div>}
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
      ? "This will erase Season 3 activity AND remove everyone from the selected cast. Contestant accounts and Circle profiles will remain."
      : "This will erase Season 3 activity but keep the selected cast. Contestant accounts and Circle profiles will remain.";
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
        ? "Season activity cleared. The cast has been removed and Season 3 is back in preparation."
        : "Season activity cleared. Your selected cast has been kept and Season 3 is back in preparation.");
      onResetComplete?.(data || {});
    } catch (e) {
      setError(e.message || "The season could not be reset.");
    } finally {
      setBusy(false);
    }
  };

  return <section className="panel production-compose season-reset-panel">
    <div className="section-heading">
      <div><div className="eyebrow">DANGER ZONE</div><h2>Reset Season 3</h2>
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
        <span>Do everything above and remove all contestants from the Season 3 selected cast.</span>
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

function ProductionPage({ onProductionFeedPost, feedPosts, feedLoading, feedError, onDeleteFeedPost, onReactFeedPost }) {
  const [announcement, setAnnouncement] = useState("");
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
      const confirmed = window.confirm("Launch The Circle Season 3 now? This will mark the season LIVE and permanently lock the cast controls.");
      if (!confirmed) return;
    }
    if (action === "lock") {
      const confirmed = window.confirm("Lock the Season 3 cast? You will need to unlock it before making further cast changes.");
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
      setCastNotice(action === "launch" ? "The Circle Season 3 is now LIVE." : action === "lock" ? "Cast locked. Season 3 is ready to launch." : "Cast unlocked. Season returned to preparation.");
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

  const submit = async () => {
    if (!announcement.trim()) return;

    const result = await onProductionFeedPost(announcement.trim());
    if (result?.error) {
      setNotice(result.error);
      setNoticeType("error");
      return;
    }
    setAnnouncement("");
    setNotice("Official Circle Feed announcement published.");
    setNoticeType("success");
    setTimeout(() => setNotice(""), 2500);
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

      <div className="eyebrow">
        RESTRICTED AREA · ADMINISTRATORS ONLY
      </div>

      <h1>Production</h1>

      <p className="hero-subtitle">
        Manage the Circle from behind the scenes.
      </p>

      <ProductionIdentity />

      <div className="production-warning">
        <ShieldCheck size={20} />
        <span>
          Production controls. Account creation is handled securely
          by Supabase.
        </span>
      </div>

      <div className="production-grid">

        <div className="production-stat panel">
          <Users />
          <strong>{createdContestants.length}</strong>
          <span>Contestant profiles</span>
        </div>

        <div className="production-stat panel">
          <Crown />
          <strong>02</strong>
          <span>Influencers per ratings</span>
        </div>

        <div className="production-stat panel">
          <Star />
          <strong>01</strong>
          <span>Current round</span>
        </div>

      </div>

      {/* CONTESTANT MANAGEMENT */}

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
                    {person.isActive === false ? "Reactivate" : "Deactivate"}
                  </button>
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

      {/* CAST MANAGEMENT */}
      <section className="panel production-compose cast-management">
        <div className="season-control-panel">
          <div className="season-control-heading">
            <div>
              <span className={`season-status-pill ${seasonStatus}`}>{seasonStatus === "live" ? "LIVE" : seasonStatus === "ready" ? "READY TO LAUNCH" : "PREPARING"}</span>
              <h3>Season 3 setup</h3>
              <p>{seasonStatus === "live" ? "Season 3 has been launched. Cast and season setup are locked." : castLocked ? "The cast is locked and ready. Launch when Production is happy to begin." : "Prepare the cast, lock it when final, then launch the season when you are ready."}</p>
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
              <button type="button" className="primary-button launch-season-button" disabled={castBusy} onClick={() => changeSeasonState("launch")}><Radio size={16} /> Launch Season 3</button>
            </>}
            {seasonStatus === "live" && <span className="season-launched-note">Season launched{launchedAt ? ` · ${new Date(launchedAt).toLocaleString()}` : ""}</span>}
          </div>
          {!castLocked && seasonStatus !== "live" && <small className="season-control-hint">You need at least 2 selected contestants, no inactive accounts, and a cast within the limit before locking.</small>}
        </div>

        <div className="section-heading">
          <div>
            <h2>Cast Management</h2>
            <p>Choose which created contestants are entering Season 3. Unselected accounts remain in reserve.</p>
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
                    <small>@{person.username} · {inactive ? "Account inactive" : selected ? "Selected for Season 3" : "Reserve contestant"}</small>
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
          <div><strong>{seasonStatus === "live" ? "Season 3 is live" : castLocked ? "Cast locked and ready" : selectedCastIds.length >= 2 ? "Cast selection in progress" : "Cast selection in progress"}</strong><small>{selectedCastIds.length} of {castLimit} places filled. {seasonStatus === "live" ? "Cast changes are permanently disabled." : castLocked ? "Unlock the cast if you need to make changes before launch." : "You can continue editing until Production locks the cast."}</small></div>
        </div>
      </section>

      {/* PRODUCTION ANNOUNCEMENTS */}

      <section className="panel production-compose">

        <div className="section-heading">
          <h2>Post as Production</h2>
          <span className="production-tag">OFFICIAL</span>
        </div>

        <p>
          Announcements are published directly to the live Circle Feed with distinctive Production styling.
        </p>

        <textarea
          value={announcement}
          onChange={(e) => setAnnouncement(e.target.value)}
          placeholder="Write an official Production message..."
          rows={4}
        />

        <div className="compose-actions">
          <span>{noticeType === "success" ? notice : ""}</span>

          <button
            className="primary-button"
            onClick={submit}
            disabled={!announcement.trim()}
          >
            <Send size={16} />
            Publish message
          </button>
        </div>

      </section>

      <CircleFeed
        posts={feedPosts}
        loading={feedLoading}
        error={feedError}
        onPost={async () => ({ error: "Use the Production announcement composer above to publish." })}
        onDelete={onDeleteFeedPost}
        onReact={onReactFeedPost}
        isProduction
      />

      <ProductionRatings seasonStatus={seasonStatus} />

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

      {/* FUTURE PRODUCTION MODULES */}
      <div className="production-modules">
        {["Identity database", "Blocking & identity reveals", "Game history", "Private conversations"].map((name) => (
          <div className="module-card panel" key={name}><ShieldCheck size={19} /><span>{name}</span><small>Next build stage</small></div>
        ))}
      </div>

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

    const { data, error: signInError } =
      await supabase.auth.signInAnonymously();

    if (signInError) {
      console.error("Anonymous sign-in failed:", signInError.message);
      setAuthLoading(false);
      return;
    }

    if (mounted) {
      setSession(data.session);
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
  setActiveTab("circle");
} else {
  const role = data?.role ?? null;

  setUserRole(role);

  if (role === "production") {
    setActiveTab("circle");
  } else if (role === "contestant") {
    setActiveTab("circle");
  } else {
    setActiveTab("circle");
  }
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
      p_profile_name: values.profile_name,
      p_bio: values.bio,
      p_avatar_url: values.avatar_url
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
      if (!session?.user?.id) {
  setCircleLobby(null);
  setLobbyLoading(false);
  setLobbyError("");
  return;
}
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
  if (!session?.user?.id) {
    setFeedPosts([]);
    setFeedLoading(false);
    return;
  }
    setFeedLoading(true);
    setFeedError("");
    const { data, error } = isProduction
      ? await supabase.rpc("production_list_circle_feed")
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

  const createContestantFeedPost = async (content) => {
    const { data, error } = await supabase.rpc("create_circle_feed_post", { p_content: content });
    if (error) return { error: error.message || "Could not publish your post." };
    await loadCircleFeed();
    return { ok: true, data };
  };

  const createProductionFeedPost = async (content) => {
    const { data, error } = await supabase.rpc("production_create_circle_feed_post", { p_content: content });
    if (error) return { error: error.message || "Could not publish the announcement." };
    await loadCircleFeed();
    return { ok: true, data };
  };

  const reactToCircleFeedPost = async (postId, reaction) => {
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
    const { error } = await supabase.rpc("delete_circle_feed_post", { p_post_id: postId });
    if (error) {
      setFeedError(error.message || "Could not delete this post.");
      return;
    }
    await loadCircleFeed();
  };

  const [activeTab, setActiveTab] = useState("circle");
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

  switch (activeTab) {
    case "chats":
      return isSpectator ? null : <ChatPage isProduction={isProduction} session={session} />;

    case "profile":
      return isContestant ? <ProfilePage profile={myCircleProfile} loading={profileLoading} onSave={saveMyCircleProfile} /> : null;

    case "updates":
      return <UpdatesPage />;

    case "rules":
      return <RulesPage />;

    case "rankings":
      return (isContestant || isProduction) ? <RankingsPage isProduction={isProduction} /> : null;

    case "influencers":
      return (isContestant || isProduction) ? <InfluencersRoom isProduction={isProduction} /> : null;

    case "production":
      return isProduction ? (
        <ProductionPage
          onProductionFeedPost={createProductionFeedPost}
          feedPosts={feedPosts}
          feedLoading={feedLoading}
          feedError={feedError}
          onDeleteFeedPost={deleteCircleFeedPost}
          onReactFeedPost={reactToCircleFeedPost}
        />
      ) : null;

    default:
      if (isProduction) return <ProductionCircleHome lobby={circleLobby} lobbyLoading={lobbyLoading} lobbyError={lobbyError} feedPosts={feedPosts} feedLoading={feedLoading} feedError={feedError} onFeedPost={createProductionFeedPost} onDeleteFeedPost={deleteCircleFeedPost} onReactFeedPost={reactToCircleFeedPost} />;
      return isContestant
        ? <CirclePage lobby={circleLobby} loading={lobbyLoading} error={lobbyError} setActiveTab={setActiveTab} feedPosts={feedPosts} feedLoading={feedLoading} feedError={feedError} onFeedPost={createContestantFeedPost} onDeleteFeedPost={deleteCircleFeedPost} onReactFeedPost={reactToCircleFeedPost} />
        : <CirclePage isSpectator={isSpectator || isProduction} lobby={circleLobby} loading={lobbyLoading} error={lobbyError} setActiveTab={setActiveTab} feedPosts={feedPosts} feedLoading={feedLoading} feedError={feedError} onFeedPost={createContestantFeedPost} onDeleteFeedPost={deleteCircleFeedPost} onReactFeedPost={reactToCircleFeedPost} />;
  }
}, [
  activeTab,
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
      <div className="brand"><div className="brand-mark"><span /></div><div><strong>JS REALITY</strong><small>THE CIRCLE · SEASON 3</small></div></div>
      <div className="top-actions">
          <div className="header-season-status"><span /> SEASON 3 · LIVE</div>
  {isSpectator && (
    <button
      className="primary-button"
      onClick={() => setShowLogin(true)}
    >
      LOG IN
    </button>
  )}

  <button
    className="icon-button notification-button"
    aria-label="Notifications"
  >
    <Bell size={22} />
    <i />
  </button>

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
    {isSpectator && <div className="spectator-topline"><Eye size={15} /> PUBLIC SPECTATOR VIEW · READ ONLY</div>}
    <main className="main-content">{page}</main>
    <nav className="bottom-nav" aria-label="Main navigation">
      {navItems.map(({ id, label, icon: Icon }) => {
  // Spectators can only see the Circle page. Public Chat has been removed.
  if (isSpectator && id !== "circle") return null;

  // Contestants must never see the Production dashboard.
  if (isContestant && id === "production") return null;

  // Only Production accounts can see the Production dashboard.
  if (id === "production" && !isProduction) return null;
        return <button key={id} className={`nav-item ${activeTab === id ? "selected" : ""}`} onClick={() => setActiveTab(id)}>
          <span className="nav-icon-wrap"><Icon size={25} />{id === "chats" && <i className="nav-badge">3</i>}</span><span>{label}</span>
        </button>;
      })}
    </nav>
    {toast && <div className="toast"><CheckCheck size={17} />{toast}</div>}
  </div>;
}

export default App;
