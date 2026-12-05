import{c as De,j as t,r as v,S as Ie,P as rn,C as ot,h as Vn,i as nr,k as Kn,X as yt,u as Xn,a as qn,d as Qn,l as Zn,m as Jn,n as eo,g as to,o as ro,I as no,M as oo,p as io}from"./index-B6Y3VLnm.js";import{C as ao,R as er,a as so,e as tr}from"./emailService-B42LJt-5.js";import{s as Lr}from"./syncService-VaGh3bGO.js";import{c as lo}from"./connectedAccountService-CbNIQ1zL.js";import{S as or}from"./star-BKliGZ3L.js";import{a as co}from"./actionService-4nPMMZeZ.js";import{C as po}from"./circle-alert-DuLXQJBm.js";import{C as Or}from"./check-CDIAeALu.js";import{E as nn}from"./EmailComposer-BvqNfnOl.js";import{A as uo}from"./arrow-left-vHxwupH3.js";import{T as fo}from"./trash-2-B_3lcLRw.js";import"./draftService-2zZVWhN_.js";import"./personaService-DGRpot1l.js";/**
 * @license lucide-react v0.363.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const xo=De("ChevronLeft",[["path",{d:"m15 18-6-6 6-6",key:"1wnfg3"}]]);/**
 * @license lucide-react v0.363.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ho=De("ChevronUp",[["path",{d:"m18 15-6-6-6 6",key:"153udz"}]]);/**
 * @license lucide-react v0.363.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const mo=De("Download",[["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",key:"ih7n3h"}],["polyline",{points:"7 10 12 15 17 10",key:"2ggqvy"}],["line",{x1:"12",x2:"12",y1:"15",y2:"3",key:"1vk2je"}]]);/**
 * @license lucide-react v0.363.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const go=De("Forward",[["polyline",{points:"15 17 20 12 15 7",key:"1w3sku"}],["path",{d:"M4 18v-2a4 4 0 0 1 4-4h12",key:"jmiej9"}]]);/**
 * @license lucide-react v0.363.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const bo=De("MailCheck",[["path",{d:"M22 13V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h8",key:"12jkf8"}],["path",{d:"m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7",key:"1ocrg3"}],["path",{d:"m16 19 2 2 4-4",key:"1b14m6"}]]);/**
 * @license lucide-react v0.363.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const yo=De("Megaphone",[["path",{d:"m3 11 18-5v12L3 14v-3z",key:"n962bs"}],["path",{d:"M11.6 16.8a3 3 0 1 1-5.8-1.6",key:"1yl0tm"}]]);/**
 * @license lucide-react v0.363.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ir=De("Paperclip",[["path",{d:"m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48",key:"1u3ebp"}]]);/**
 * @license lucide-react v0.363.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const vo=De("Reply",[["polyline",{points:"9 17 4 12 9 7",key:"hvgpf2"}],["path",{d:"M20 18v-2a4 4 0 0 0-4-4H4",key:"5vmcpk"}]]);function _o(i=""){const o=["linear-gradient(135deg, #48664c 0%, #8ea17f 100%)","linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)","linear-gradient(135deg, #ec4899 0%, #f43f5e 100%)","linear-gradient(135deg, #10b981 0%, #14b8a6 100%)","linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)"];let l=0;const c=i||"User";for(let x=0;x<c.length;x++)l=c.charCodeAt(x)+((l<<5)-l);const n=Math.abs(l)%o.length;return o[n]}function wo(i=""){if(!i)return"U";const o=i.split("@")[0].trim(),l=o.split(/[ ._-]+/).filter(Boolean);return l.length>=2?(l[0][0]+l[1][0]).toUpperCase():o.slice(0,2).toUpperCase()}function To({email:i,isSelected:o=!1,isFocused:l=!1,onClick:c,onToggleStar:n}){var I;const x=Y=>{if(!Y)return"";try{const V=new Date(Y),ie=new Date;if(V.toDateString()===ie.toDateString())return V.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});const C=new Date(ie);return C.setDate(C.getDate()-1),V.toDateString()===C.toDateString()?"Hôm qua":V.toLocaleDateString([],{month:"numeric",day:"numeric"})}catch{return""}},b=i.sender_name||((I=i.sender_email)==null?void 0:I.split("@")[0])||"Unknown",R=wo(i.sender_name||i.sender_email),$=_o(i.sender_email||i.sender_name),M={DEADLINE:{label:"Deadline",badge:"office-badge-deadline"},APPROVAL:{label:"Chờ duyệt",badge:"office-badge-approval"},TASK:{label:"Công việc",badge:"office-badge-task"},NEED_REPLY:{label:"Cần trả lời",badge:"office-badge-reply"},MEETING:{label:"Lịch họp",badge:"office-badge-meeting"},NOTIFICATION:{label:"Biên lai",badge:"office-badge-neutral"},PROMOTION:{label:"Quảng cáo",badge:"office-badge-neutral"},SPAM_OR_LOW_PRIORITY:{label:"Thư rác",badge:"office-badge-neutral"}},X=i.primary_category?M[i.primary_category]:null,_=!i.is_read;return t.jsxs("div",{onClick:c,className:`email-flat-row ${_?"email-flat-row--unread":"email-flat-row--read"} ${l||o?"email-flat-row--focused":""}`,children:[(l||o)&&t.jsx("div",{className:"email-row-focus-indicator"}),t.jsx("button",{type:"button",onClick:Y=>{Y.stopPropagation(),n&&n(i.id,!i.is_starred)},className:"email-row-star-btn",title:i.is_starred?"Bỏ gắn sao":"Gắn sao email",children:t.jsx(or,{size:15,fill:i.is_starred?"#f59e0b":"none",color:i.is_starred?"#f59e0b":"var(--text-dim)",strokeWidth:i.is_starred?1.5:1.8})}),t.jsxs("div",{className:"email-row-sender-col",children:[_&&t.jsx("span",{className:"email-unread-dot"}),t.jsx("div",{className:"email-row-avatar",style:{background:$},children:R}),t.jsx("span",{className:`email-row-sender-name ${_?"font-bold-primary":"font-normal-secondary"}`,children:b})]}),t.jsxs("div",{className:"email-row-content-col",children:[t.jsx("span",{className:`email-row-subject ${_?"font-bold-primary":"font-medium-primary"}`,children:i.subject||"(Không có tiêu đề)"}),i.snippet&&t.jsxs("span",{className:"email-row-snippet",children:["— ",i.snippet]})]}),t.jsx("div",{className:"email-row-badge-col",children:X&&t.jsx("span",{className:`office-badge ${X.badge}`,style:{fontSize:"10px",padding:"2px 7px"},children:X.label})}),t.jsxs("div",{className:"email-row-date-col",children:[i.has_attachment&&t.jsx(ir,{size:13,color:"var(--text-muted)",style:{flexShrink:0}}),t.jsx("span",{className:`email-row-date-text ${_?"font-semibold-primary":"font-normal-muted"}`,children:x(i.received_at)})]}),t.jsx("style",{children:`
        .email-flat-row {
          position: relative;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 16px;
          border-bottom: 1px solid var(--border-subtle);
          cursor: pointer;
          user-select: none;
          transition: background-color 0.12s ease;
          background-color: var(--bg-surface);
        }
        .email-flat-row--read {
          background-color: var(--bg-surface);
        }
        .email-flat-row--unread {
          background-color: var(--bg-surface);
        }
        .email-flat-row:hover {
          background-color: var(--bg-surface-hover);
          box-shadow: inset 0 0 0 1px var(--border-default);
        }
        .email-flat-row--focused {
          background-color: var(--accent-subtle) !important;
        }

        .email-row-focus-indicator {
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          width: 3px;
          background-color: var(--accent-primary);
        }

        .email-row-star-btn {
          background: transparent;
          border: none;
          padding: 3px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          border-radius: 4px;
          color: var(--text-dim);
          flex-shrink: 0;
        }
        .email-row-star-btn:hover {
          background-color: var(--bg-surface-subtle);
        }

        .email-row-sender-col {
          display: flex;
          align-items: center;
          gap: 8px;
          width: 175px;
          min-width: 150px;
          flex-shrink: 0;
        }

        .email-unread-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background-color: var(--accent-primary);
          flex-shrink: 0;
        }

        .email-row-avatar {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 10px;
          font-weight: 700;
          color: #ffffff;
          flex-shrink: 0;
        }

        .email-row-sender-name {
          font-size: 12.5px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .email-row-content-col {
          flex: 1;
          min-width: 0;
          display: flex;
          align-items: center;
          gap: 6px;
          overflow: hidden;
          white-space: nowrap;
        }

        .email-row-subject {
          font-size: 13px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          flex-shrink: 0;
          max-width: 55%;
        }

        .email-row-snippet {
          font-size: 12px;
          color: var(--text-muted);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .email-row-badge-col {
          flex-shrink: 0;
          display: flex;
          align-items: center;
        }

        .email-row-date-col {
          width: 80px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 6px;
          text-align: right;
        }

        .email-row-date-text {
          font-size: 11.5px;
        }

        .font-bold-primary {
          color: var(--text-primary);
          font-weight: 700;
        }
        .font-semibold-primary {
          color: var(--text-primary);
          font-weight: 600;
        }
        .font-medium-primary {
          color: var(--text-primary);
          font-weight: 500;
        }
        .font-normal-secondary {
          color: var(--text-secondary);
          font-weight: 500;
        }
        .font-normal-muted {
          color: var(--text-muted);
          font-weight: 400;
        }

        @media (max-width: 768px) {
          .email-flat-row {
            flex-direction: column;
            align-items: stretch;
            gap: 4px;
            padding: 10px 12px;
          }
          .email-row-sender-col {
            width: 100%;
          }
          .email-row-content-col {
            max-width: 100%;
          }
          .email-row-subject {
            max-width: 100%;
          }
          .email-row-date-col {
            width: auto;
            align-self: flex-end;
            margin-top: -18px;
          }
        }
      `})]})}function So({emails:i=[],selectedEmailId:o=null,focusedEmailId:l=null,isLoading:c=!1,page:n=1,pageSize:x=25,total:b=0,onPageChange:R,onSelectEmail:$,onToggleStar:M}){const X=Math.ceil(b/x)||1;return c?t.jsx("div",{style:{padding:"12px 8px",display:"flex",flexDirection:"column",gap:"8px"},children:[...Array(6)].map((_,I)=>t.jsxs("div",{style:{height:"92px",borderRadius:"var(--radius-sm)",background:"var(--bg-surface-elevated)",border:"1px solid var(--border-subtle)",padding:"12px 14px",display:"flex",flexDirection:"column",gap:"10px",animation:"pulse 1.6s infinite ease-in-out"},children:[t.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"10px"},children:[t.jsx("div",{style:{width:"28px",height:"28px",borderRadius:"50%",background:"var(--border-subtle)"}}),t.jsx("div",{style:{height:"14px",width:"130px",borderRadius:"4px",background:"var(--border-subtle)"}}),t.jsx("div",{style:{marginLeft:"auto",height:"12px",width:"45px",borderRadius:"4px",background:"var(--border-subtle)"}})]}),t.jsx("div",{style:{height:"14px",width:"75%",borderRadius:"4px",background:"var(--border-subtle)"}}),t.jsx("div",{style:{height:"11px",width:"90%",borderRadius:"4px",background:"var(--border-subtle)"}})]},I))}):i.length===0?t.jsxs("div",{style:{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",height:"100%",padding:"40px 20px",textAlign:"center",color:"var(--text-muted)"},children:[t.jsx("div",{style:{width:"56px",height:"56px",borderRadius:"50%",backgroundColor:"var(--bg-surface-subtle)",border:"1px solid var(--border-subtle)",display:"flex",alignItems:"center",justifyContent:"center",marginBottom:"14px",color:"var(--accent-primary)"},children:t.jsx(bo,{size:28})}),t.jsx("h4",{style:{color:"var(--text-primary)",fontSize:"15px",fontWeight:600,margin:"0 0 6px 0"},children:"Hộp thư trống"}),t.jsx("p",{style:{fontSize:"12.5px",maxWidth:"260px",margin:0,lineHeight:"1.5",color:"var(--text-dim)"},children:"Không có email nào khớp với bộ lọc hoặc từ khóa tìm kiếm của bạn."})]}):t.jsxs("div",{style:{display:"flex",flexDirection:"column",height:"100%",overflow:"hidden"},children:[t.jsx("div",{style:{flex:1,overflowY:"auto",padding:"4px 0"},children:i.map(_=>t.jsx(To,{email:_,isSelected:o===_.id,isFocused:l===_.id,onClick:()=>$(_.id),onToggleStar:M},_.id))}),t.jsxs("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",borderTop:"1px solid var(--border-subtle)",fontSize:"12px",color:"var(--text-muted)",backgroundColor:"var(--bg-surface)",flexShrink:0},children:[t.jsxs("div",{style:{fontSize:"11.5px",color:"var(--text-dim)"},children:[i.length>0?(n-1)*x+1:0," - ",Math.min(n*x,b)," / ",b]}),t.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"6px"},children:[t.jsxs("button",{type:"button",disabled:n<=1,onClick:()=>R(n-1),style:{padding:"4px 8px",fontSize:"12px",borderRadius:"var(--radius-xs)",border:"1px solid var(--border-default)",backgroundColor:"var(--bg-surface)",color:n<=1?"var(--text-dim)":"var(--text-primary)",cursor:n<=1?"not-allowed":"pointer",display:"flex",alignItems:"center",gap:"2px",transition:"all var(--transition-fast)"},title:"Trang trước",children:[t.jsx(xo,{size:13}),t.jsx("span",{children:"Trước"})]}),t.jsxs("span",{style:{fontSize:"11.5px",color:"var(--text-secondary)",padding:"0 4px",fontWeight:500},children:[n,"/",X]}),t.jsxs("button",{type:"button",disabled:n>=X,onClick:()=>R(n+1),style:{padding:"4px 8px",fontSize:"12px",borderRadius:"var(--radius-xs)",border:"1px solid var(--border-default)",backgroundColor:"var(--bg-surface)",color:n>=X?"var(--text-dim)":"var(--text-primary)",cursor:n>=X?"not-allowed":"pointer",display:"flex",alignItems:"center",gap:"2px",transition:"all var(--transition-fast)"},title:"Trang tiếp theo",children:[t.jsx("span",{children:"Sau"}),t.jsx(ao,{size:13})]})]})]})]})}function Eo({messageId:i,analysis:o,onAnalysisUpdated:l,onOpenSmartReply:c}){const[n,x]=v.useState(!1),[b,R]=v.useState(null),[$,M]=v.useState(!1),[X,_]=v.useState(null),[I,Y]=v.useState("formal"),V=k=>{_(k),setTimeout(()=>_(null),2500)},ie=async(k=!1)=>{var re,Q;x(!0),R(null);try{const D=await nr.analyzeEmail(i,k);l&&l(D)}catch(D){console.error("Analysis error:",D),R(((Q=(re=D.response)==null?void 0:re.data)==null?void 0:Q.detail)||"Không thể phân tích email.")}finally{x(!1)}},ce=async(k,re)=>{const Q=re==="completed"?"pending":"completed";try{if(await co.updateStatus(k,Q),o){const D=(o.actions||[]).map(ne=>ne.id===k?{...ne,status:Q}:ne);l({...o,actions:D})}}catch(D){console.error("Failed to update action status:",D)}};if(!o||o.analysis_status==="pending"||o.analysis_status==="failed")return t.jsxs("div",{className:"ai-callout-panel ai-callout-panel--pending",children:[t.jsxs("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"8px",flexWrap:"wrap"},children:[t.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"8px"},children:[t.jsx(Ie,{size:15,color:"var(--accent)"}),t.jsx("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--text-primary)"},children:"Trợ lý AI MailPulse (Chưa phân tích)"})]}),t.jsxs("button",{type:"button",onClick:()=>ie(!0),disabled:n,className:"ai-callout-action-btn",children:[t.jsx(er,{size:12,style:{animation:n?"spin 1s linear infinite":"none"}}),t.jsx("span",{children:n?"Đang phân tích...":"Phân tích ngay"})]})]}),b&&t.jsxs("div",{style:{fontSize:"11.5px",color:"var(--danger-text)",marginTop:"4px",display:"flex",alignItems:"center",gap:"4px"},children:[t.jsx(po,{size:12})," ",b]})]});const C=o.actions||[],F=o.deadlines||[];return t.jsxs("div",{className:"ai-callout-panel",children:[X&&t.jsxs("div",{className:"ai-callout-mini-toast",children:[t.jsx(Or,{size:12}),t.jsx("span",{children:X})]}),t.jsxs("div",{className:"ai-callout-head",children:[t.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"8px"},children:[t.jsx(Ie,{size:15,color:"var(--accent)",style:{flexShrink:0}}),t.jsx("span",{className:"ai-callout-title",children:"Tóm tắt cốt lõi từ MailPulse AI"})]}),t.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"},children:[t.jsxs("button",{type:"button",onClick:()=>V("Đã lưu vào danh sách Việc cần làm"),className:"ai-callout-btn",children:[t.jsx(rn,{size:12}),t.jsx("span",{children:"+ Lưu việc cần làm"})]}),t.jsxs("button",{type:"button",onClick:()=>V("Đã đồng bộ hạn chót vào lịch làm việc"),className:"ai-callout-btn",children:[t.jsx(ot,{size:12}),t.jsx("span",{children:"Đặt Deadline"})]}),t.jsx("button",{type:"button",onClick:()=>ie(!0),disabled:n,title:"Phân tích lại email này",className:"ai-callout-refresh-btn",children:t.jsx(er,{size:12,style:{animation:n?"spin 1s linear infinite":"none"}})})]})]}),t.jsx("div",{className:"ai-callout-body",children:o.summary||"Không có tóm tắt chi tiết."}),t.jsxs("div",{className:"ai-callout-bottom-row",children:[t.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"},children:[o.primary_category&&t.jsx("span",{className:"office-badge office-badge-task",style:{fontSize:"10.5px"},children:o.primary_category.replace("_"," ")}),o.priority_level&&o.priority_level!=="LOW"&&t.jsxs("span",{className:`office-badge ${o.priority_level==="CRITICAL"?"office-badge-deadline":"office-badge-approval"}`,style:{fontSize:"10.5px"},children:["Ưu tiên: ",o.priority_level]}),o.need_reply&&t.jsx("span",{className:"office-badge office-badge-reply",style:{fontSize:"10.5px"},children:"Cần phản hồi"}),F.length>0&&t.jsxs("span",{className:"office-badge office-badge-deadline",style:{fontSize:"10.5px"},children:[t.jsx(ot,{size:10})," ",F.length," hạn chót"]})]}),c&&t.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"},children:[t.jsx("span",{style:{fontSize:"11.5px",fontWeight:600,color:"var(--text-secondary)"},children:"Giọng điệu:"}),t.jsxs("div",{className:"persona-tone-chips",children:[t.jsx("button",{type:"button",onClick:()=>{Y("formal"),c("formal")},className:`persona-tone-chip ${I==="formal"?"persona-tone-chip--active":""}`,children:"Trang trọng"}),t.jsx("button",{type:"button",onClick:()=>{Y("concise"),c("concise")},className:`persona-tone-chip ${I==="concise"?"persona-tone-chip--active":""}`,children:"Ngắn gọn"}),t.jsx("button",{type:"button",onClick:()=>{Y("exec"),c("exec")},className:`persona-tone-chip ${I==="exec"?"persona-tone-chip--active":""}`,children:"Điều hành"})]}),t.jsxs("button",{type:"button",onClick:()=>c(I),className:"ai-callout-action-btn",children:[t.jsx(Ie,{size:12}),t.jsx("span",{children:"AI Smart Reply"})]})]})]}),(C.length>0||F.length>0)&&t.jsxs("div",{style:{marginTop:"4px"},children:[t.jsxs("button",{type:"button",onClick:()=>M(!$),className:"ai-callout-toggle-drawer",children:[t.jsx("span",{children:$?"Thu gọn chi tiết":`Xem chi tiết (${C.length} việc • ${F.length} deadline)`}),$?t.jsx(ho,{size:12}):t.jsx(Vn,{size:12})]}),$&&t.jsxs("div",{className:"ai-callout-drawer-content",children:[C.map(k=>t.jsxs("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:"12px",gap:"8px"},children:[t.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"7px",minWidth:0},children:[t.jsx("button",{type:"button",onClick:()=>ce(k.id,k.status),className:"ai-callout-checkbox",children:k.status==="completed"&&t.jsx(Or,{size:10,color:"#fff"})}),t.jsx("span",{style:{textDecoration:k.status==="completed"?"line-through":"none",color:k.status==="completed"?"var(--text-faint)":"var(--text-primary)"},children:k.title})]}),k.assignee&&t.jsx("span",{className:"office-badge office-badge-neutral",style:{fontSize:"9.5px"},children:k.assignee})]},k.id)),F.map(k=>t.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"6px",fontSize:"12px",color:"var(--danger-text)",fontWeight:500},children:[t.jsx(ot,{size:12}),t.jsxs("span",{children:["Hạn chót: ",k.raw_deadline_text]})]},k.id))]})]}),t.jsx("style",{children:`
        .ai-callout-panel {
          background-color: var(--accent-soft);
          border-left: 3px solid var(--accent);
          border-radius: 0 var(--radius-card) var(--radius-card) 0;
          padding: 12px 16px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          transition: all 0.15s ease;
          position: relative;
        }

        .ai-callout-panel--pending {
          background-color: var(--bg-muted);
          border-left: 3px solid var(--border-strong);
        }

        .ai-callout-mini-toast {
          position: absolute;
          top: -10px;
          right: 16px;
          background: var(--text-primary);
          color: #ffffff;
          padding: 3px 10px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 5px;
          box-shadow: 0 4px 12px rgba(9, 9, 11, 0.15);
          animation: fadeIn 0.15s ease;
          z-index: 10;
        }

        .ai-callout-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
        }

        .ai-callout-title {
          font-family: var(--font-display);
          font-size: 12.5px;
          font-weight: 700;
          color: var(--accent);
          letter-spacing: -0.01em;
        }

        .ai-callout-btn {
          font-size: 11.5px;
          font-weight: 600;
          padding: 4px 10px;
          border-radius: var(--radius-badge);
          border: 1px solid var(--border-hairline);
          background: var(--bg-surface);
          color: var(--text-primary);
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          transition: all 0.12s ease;
        }
        .ai-callout-btn:hover {
          background: var(--accent);
          border-color: var(--accent);
          color: #ffffff;
        }

        .ai-callout-refresh-btn {
          background: none;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          padding: 3px;
          border-radius: 4px;
          display: flex;
          align-items: center;
        }
        .ai-callout-refresh-btn:hover {
          color: var(--accent);
        }

        .ai-callout-body {
          font-size: 13px;
          color: var(--text-primary);
          line-height: 1.5;
        }

        .ai-callout-bottom-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
          padding-top: 4px;
          border-top: 1px solid rgba(29, 78, 216, 0.1);
        }

        .persona-tone-chips {
          display: inline-flex;
          gap: 4px;
        }

        .persona-tone-chip {
          font-size: 11px;
          font-weight: 600;
          padding: 3px 8px;
          border-radius: var(--radius-badge);
          border: 1px solid var(--border-hairline);
          background: var(--bg-surface);
          color: var(--text-secondary);
          cursor: pointer;
          transition: all 0.12s ease;
        }
        .persona-tone-chip:hover {
          color: var(--text-primary);
          border-color: var(--border-strong);
        }
        .persona-tone-chip--active {
          background: var(--accent);
          color: #ffffff !important;
          border-color: var(--accent);
        }

        .ai-callout-action-btn {
          padding: 5px 12px;
          border-radius: var(--radius-badge);
          border: none;
          background-color: var(--accent);
          color: #ffffff;
          font-size: 11.5px;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          box-shadow: 0 1px 3px rgba(29, 78, 216, 0.25);
          transition: all 0.12s ease;
        }
        .ai-callout-action-btn:hover {
          background-color: var(--accent-hover);
          transform: translateY(-0.5px);
        }

        .ai-callout-toggle-drawer {
          background: none;
          border: none;
          color: var(--accent);
          font-size: 11.5px;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 2px 0;
        }

        .ai-callout-drawer-content {
          margin-top: 6px;
          padding-top: 6px;
          border-top: 1px dashed rgba(29, 78, 216, 0.2);
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .ai-callout-checkbox {
          width: 14px;
          height: 14px;
          border-radius: 3px;
          border: 1.5px solid var(--border-strong);
          background: transparent;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          padding: 0;
          flex-shrink: 0;
        }
      `})]})}/*! @license DOMPurify 3.5.1 | (c) Cure53 and other contributors | Released under the Apache license 2.0 and Mozilla Public License 2.0 | github.com/cure53/DOMPurify/blob/3.5.1/LICENSE */function zr(i,o){(o==null||o>i.length)&&(o=i.length);for(var l=0,c=Array(o);l<o;l++)c[l]=i[l];return c}function Ao(i,o){var l=i==null?null:typeof Symbol<"u"&&i[Symbol.iterator]||i["@@iterator"];if(Array.isArray(i)&&(l==null||l===(typeof Symbol<"u"&&[][Symbol.iterator])||l===[]["@@iterator"]))return i;if(l!=null){var c,n,x,b,R=[],$=!0,M=!1;try{if(x=(l=l.call(i)).next,o!==0)for(;!($=(c=x.call(l)).done)&&(R.push(c.value),R.length!==o);$=!0);}catch(X){M=!0,n=X}finally{try{if(!$&&l.return!=null&&(b=l.return(),Object(b)!==b))return}finally{if(M)throw n}}return R}}function ko(){throw new TypeError(`Invalid attempt to destructure non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`)}/*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */function jo(i,o){return Ao(i,o)||Co(i,o)||ko()}function Co(i,o){if(i){if(typeof i=="string")return zr(i,o);var l={}.toString.call(i).slice(8,-1);return l==="Object"&&i.constructor&&(l=i.constructor.name),l==="Map"||l==="Set"?Array.from(i):l==="Arguments"||/^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(l)?zr(i,o):void 0}}const on=Object.entries,Ro=Object.keys,Mr=Object.setPrototypeOf,Io=Object.isFrozen,an=Object.getPrototypeOf,sn=Object.getOwnPropertyDescriptor;let q=Object.freeze,W=Object.seal,Re=Object.create,ln=typeof Reflect<"u"&&Reflect,vt=ln.apply,rr=ln.construct;q||(q=function(o){return o});W||(W=function(o){return o});vt||(vt=function(o,l){for(var c=arguments.length,n=new Array(c>2?c-2:0),x=2;x<c;x++)n[x-2]=arguments[x];return o.apply(l,n)});rr||(rr=function(o){for(var l=arguments.length,c=new Array(l>1?l-1:0),n=1;n<l;n++)c[n-1]=arguments[n];return new o(...c)});const oe=O(Array.prototype.forEach),Do=O(Array.prototype.lastIndexOf),Pr=O(Array.prototype.pop),Je=O(Array.prototype.push),Ur=O(Array.prototype.slice),No=O(Array.prototype.splice),Ye=Array.isArray,Gt=ar(Set),$t=O(Set.prototype.add),et=O(Set.prototype.has),Lo=O(Set.prototype.delete),Oo=ar(Map),Fr=O(Map.prototype.get),Wr=O(Map.prototype.set),Ee=O(String.prototype.toLowerCase),Yt=O(String.prototype.toString),zo=O(String.prototype.match),tt=O(String.prototype.replace),Vt=O(String.prototype.indexOf),Mo=O(String.prototype.trim),Po=O(Number.prototype.toString),Uo=O(Boolean.prototype.toString),Hr=typeof BigInt>"u"?null:O(BigInt.prototype.toString),Br=typeof Symbol>"u"?null:O(Symbol.prototype.toString),te=O(Object.prototype.hasOwnProperty),rt=O(Object.prototype.toString),Fo=RegExp.prototype.test,K=function(o,l){return o instanceof RegExp&&(o.lastIndex=0),vt(Fo,o,[l])},ve=ar(TypeError);function O(i){return function(o){for(var l=arguments.length,c=new Array(l>1?l-1:0),n=1;n<l;n++)c[n-1]=arguments[n];return vt(i,o,c)}}function ar(i){return function(){for(var o=arguments.length,l=new Array(o),c=0;c<o;c++)l[c]=arguments[c];return rr(i,l)}}function w(i,o){let l=arguments.length>2&&arguments[2]!==void 0?arguments[2]:Ee;if(Mr&&Mr(i,null),!Ye(o))return i;let c=o.length;for(;c--;){let n=o[c];if(typeof n=="string"){const x=l(n);x!==n&&(Io(o)||(o[c]=x),n=x)}i[n]=!0}return i}function Wo(i){for(let o=0;o<i.length;o++)te(i,o)||(i[o]=null);return i}function _t(i){const o=Re(null);for(const c of on(i)){var l=jo(c,2);const n=l[0],x=l[1];te(i,n)&&(Ye(x)?o[n]=Wo(x):x&&typeof x=="object"&&x.constructor===Object?o[n]=_t(x):o[n]=x)}return o}function nt(i){const o=Re(null),l=Ro(i);let c=l.length;for(;c--;)o[l[c]]=i[l[c]];return o}function Ho(i){switch(typeof i){case"string":return i;case"number":return Po(i);case"boolean":return Uo(i);case"bigint":return Hr?Hr(i):"0";case"symbol":return Br?Br(i):"Symbol()";case"undefined":return rt(i);case"function":case"object":{if(i===null)return rt(i);const o=i,l=pe(o,"toString");if(typeof l=="function"){const c=l(o);return typeof c=="string"?c:rt(c)}return rt(i)}default:return rt(i)}}function pe(i,o){for(;i!==null;){const c=sn(i,o);if(c){if(c.get)return O(c.get);if(typeof c.value=="function")return O(c.value)}i=an(i)}function l(){return null}return l}function Bo(i,o){for(;i!==null;){const l=sn(i,o);if(l)return l.get?O(l.get):null;i=an(i)}return null}function Go(i){if(!i)return!1;try{return K(i,""),!0}catch{return!1}}const Gr=q(["a","abbr","acronym","address","area","article","aside","audio","b","bdi","bdo","big","blink","blockquote","body","br","button","canvas","caption","center","cite","code","col","colgroup","content","data","datalist","dd","decorator","del","details","dfn","dialog","dir","div","dl","dt","element","em","fieldset","figcaption","figure","font","footer","form","h1","h2","h3","h4","h5","h6","head","header","hgroup","hr","html","i","img","input","ins","kbd","label","legend","li","main","map","mark","marquee","menu","menuitem","meter","nav","nobr","ol","optgroup","option","output","p","picture","pre","progress","q","rp","rt","ruby","s","samp","search","section","select","shadow","slot","small","source","spacer","span","strike","strong","style","sub","summary","sup","table","tbody","td","template","textarea","tfoot","th","thead","time","tr","track","tt","u","ul","var","video","wbr"]),Kt=q(["svg","a","altglyph","altglyphdef","altglyphitem","animatecolor","animatemotion","animatetransform","circle","clippath","defs","desc","ellipse","filter","font","g","glyph","glyphref","hkern","image","line","lineargradient","marker","mask","metadata","mpath","path","pattern","polygon","polyline","radialgradient","rect","stop","style","switch","symbol","text","textpath","title","tref","tspan","view","vkern"]),Xt=q(["feBlend","feColorMatrix","feComponentTransfer","feComposite","feConvolveMatrix","feDiffuseLighting","feDisplacementMap","feDistantLight","feDropShadow","feFlood","feFuncA","feFuncB","feFuncG","feFuncR","feGaussianBlur","feImage","feMerge","feMergeNode","feMorphology","feOffset","fePointLight","feSpecularLighting","feSpotLight","feTile","feTurbulence"]),$o=q(["animate","color-profile","cursor","discard","font-face","font-face-format","font-face-name","font-face-src","font-face-uri","foreignobject","hatch","hatchpath","mesh","meshgradient","meshpatch","meshrow","missing-glyph","script","set","solidcolor","unknown","use"]),qt=q(["math","menclose","merror","mfenced","mfrac","mglyph","mi","mlabeledtr","mmultiscripts","mn","mo","mover","mpadded","mphantom","mroot","mrow","ms","mspace","msqrt","mstyle","msub","msup","msubsup","mtable","mtd","mtext","mtr","munder","munderover","mprescripts"]),Yo=q(["maction","maligngroup","malignmark","mlongdiv","mscarries","mscarry","msgroup","mstack","msline","msrow","semantics","annotation","annotation-xml","mprescripts","none"]),$r=q(["#text"]),Yr=q(["accept","action","align","alt","autocapitalize","autocomplete","autopictureinpicture","autoplay","background","bgcolor","border","capture","cellpadding","cellspacing","checked","cite","class","clear","color","cols","colspan","command","commandfor","controls","controlslist","coords","crossorigin","datetime","decoding","default","dir","disabled","disablepictureinpicture","disableremoteplayback","download","draggable","enctype","enterkeyhint","exportparts","face","for","headers","height","hidden","high","href","hreflang","id","inert","inputmode","integrity","ismap","kind","label","lang","list","loading","loop","low","max","maxlength","media","method","min","minlength","multiple","muted","name","nonce","noshade","novalidate","nowrap","open","optimum","part","pattern","placeholder","playsinline","popover","popovertarget","popovertargetaction","poster","preload","pubdate","radiogroup","readonly","rel","required","rev","reversed","role","rows","rowspan","spellcheck","scope","selected","shape","size","sizes","slot","span","srclang","start","src","srcset","step","style","summary","tabindex","title","translate","type","usemap","valign","value","width","wrap","xmlns"]),Qt=q(["accent-height","accumulate","additive","alignment-baseline","amplitude","ascent","attributename","attributetype","azimuth","basefrequency","baseline-shift","begin","bias","by","class","clip","clippathunits","clip-path","clip-rule","color","color-interpolation","color-interpolation-filters","color-profile","color-rendering","cx","cy","d","dx","dy","diffuseconstant","direction","display","divisor","dominant-baseline","dur","edgemode","elevation","end","exponent","fill","fill-opacity","fill-rule","filter","filterunits","flood-color","flood-opacity","font-family","font-size","font-size-adjust","font-stretch","font-style","font-variant","font-weight","fx","fy","g1","g2","glyph-name","glyphref","gradientunits","gradienttransform","height","href","id","image-rendering","in","in2","intercept","k","k1","k2","k3","k4","kerning","keypoints","keysplines","keytimes","lang","lengthadjust","letter-spacing","kernelmatrix","kernelunitlength","lighting-color","local","marker-end","marker-mid","marker-start","markerheight","markerunits","markerwidth","maskcontentunits","maskunits","max","mask","mask-type","media","method","mode","min","name","numoctaves","offset","operator","opacity","order","orient","orientation","origin","overflow","paint-order","path","pathlength","patterncontentunits","patterntransform","patternunits","pointer-events","points","preservealpha","preserveaspectratio","primitiveunits","r","rx","ry","radius","refx","refy","repeatcount","repeatdur","restart","result","rotate","scale","seed","shape-rendering","slope","specularconstant","specularexponent","spreadmethod","startoffset","stddeviation","stitchtiles","stop-color","stop-opacity","stroke-dasharray","stroke-dashoffset","stroke-linecap","stroke-linejoin","stroke-miterlimit","stroke-opacity","stroke","stroke-width","style","surfacescale","systemlanguage","tabindex","tablevalues","targetx","targety","transform","transform-origin","text-anchor","text-decoration","text-orientation","text-rendering","textlength","type","u1","u2","unicode","values","vector-effect","viewbox","visibility","version","vert-adv-y","vert-origin-x","vert-origin-y","width","word-spacing","wrap","writing-mode","xchannelselector","ychannelselector","x","x1","x2","xmlns","y","y1","y2","z","zoomandpan"]),Vr=q(["accent","accentunder","align","bevelled","close","columnalign","columnlines","columnspacing","columnspan","denomalign","depth","dir","display","displaystyle","encoding","fence","frame","height","href","id","largeop","length","linethickness","lquote","lspace","mathbackground","mathcolor","mathsize","mathvariant","maxsize","minsize","movablelimits","notation","numalign","open","rowalign","rowlines","rowspacing","rowspan","rspace","rquote","scriptlevel","scriptminsize","scriptsizemultiplier","selection","separator","separators","stretchy","subscriptshift","supscriptshift","symmetric","voffset","width","xmlns"]),bt=q(["xlink:href","xml:id","xlink:title","xml:space","xmlns:xlink"]),Vo=W(/{{[\w\W]*|^[\w\W]*}}/g),Ko=W(/<%[\w\W]*|^[\w\W]*%>/g),Xo=W(/\${[\w\W]*/g),Kr=W(/{{|}}|\${|<%|%>/),qo=W(/[^\t\n\f\r ]/),Xr=W(/\u0000/g),Qo=W(/^data-[\-\w.\u00B7-\uFFFF]+$/),Zo=W(/^aria-[\-\w]+$/),qr=W(/^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp|matrix):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i),Jo=W(/^(?:\w+script|data):/i),ei=W(/[\u0000-\u0020\u00A0\u1680\u180E\u2000-\u2029\u205F\u3000]/g),ti=W(/^html$/i),ri=W(/^[a-z][.\w]*(-[.\w]+)+$/i),Zt=W(/<[/\w!]/g),ni=W(/<[/\w]/g),oi=W(/<[/\w]|^-?>|--!?>|<!-$/g),ii=W(/<\/no(script|embed|frames)/i),Qr=W(/\/>/i),ai=W(/((--!?|])>)|<\/(style|script|title|xmp|textarea|noscript|iframe|noembed|noframes)/i),si=W(/^[\r\n\t ]+/),L={element:1,text:3,processingInstruction:7,comment:8,document:9,documentFragment:11},li=q(w({},["style","script","xmp","iframe","noembed","noframes","plaintext","noscript"])),ci=q(w({},["textarea","title"])),di=q(w({},["area","base","basefont","bgsound","br","col","embed","frame","hr","img","input","keygen","link","meta","param","source","track","wbr"])),pi=function(){return typeof window>"u"?null:window},ui=function(o,l){if(typeof o!="object"||typeof o.createPolicy!="function")return null;let c=null;const n="data-tt-policy-suffix";l&&l.hasAttribute(n)&&(c=l.getAttribute(n));const x="dompurify"+(c?"#"+c:"");try{return o.createPolicy(x,{createHTML(b){return b},createScriptURL(b){return b}})}catch{return console.warn("TrustedTypes policy "+x+" could not be created."),null}},Zr=function(){return{afterSanitizeAttributes:[],afterSanitizeElements:[],afterSanitizeShadowDOM:[],beforeSanitizeAttributes:[],beforeSanitizeElements:[],beforeSanitizeShadowDOM:[],uponSanitizeAttribute:[],uponSanitizeElement:[],uponSanitizeShadowNode:[]}},Ce=function(o,l,c,n){return te(o,l)&&Ye(o[l])?w(n.base?nt(n.base):{},o[l],n.transform):c},Jt=function(o,l,c){const n=te(o,l)?o[l]:void 0;return n&&typeof n=="object"?_t(n):c};function cn(){let i=arguments.length>0&&arguments[0]!==void 0?arguments[0]:pi();const o=d=>cn(d);if(o.version="3.5.1",o.removed=[],!i||!i.document||i.document.nodeType!==L.document||!i.Element)return o.isSupported=!1,o;let l=i.document;const c=l,n=c.currentScript,x=i.HTMLTemplateElement,b=i.Node,R=i.Element,$=i.NodeFilter,M=i.DOMParser,X=i.MutationObserver,_=i.trustedTypes,I=R.prototype,Y=pe(I,"remove"),V=pe(I,"removeChild"),ie=pe(I,"removeAttributeNode"),ce=pe(I,"nextSibling"),C=pe(I,"childNodes"),F=pe(I,"parentNode"),k=pe(I,"shadowRoot"),re=pe(I,"attributes"),Q=b&&b.prototype?pe(b.prototype,"nodeType"):null,D=b&&b.prototype?pe(b.prototype,"nodeName"):null,ne=b&&b.prototype?pe(b.prototype,"ownerDocument"):null,T=function(e){return Q?Q(e):e.nodeType},Z=function(e){return D?D(e):e.nodeName},Ue=Bo(I,"namespaceURI"),xe=function(e){return Ue?Ue(e):e.namespaceURI},Ne=function(e){return T(e)===L.element?re(e):null};if(typeof x=="function"){const d=l.createElement("template");d.content&&d.content.ownerDocument&&(l=d.content.ownerDocument)}let H,se="",de,f=!1,y=0;const S=function(){if(y>0)throw ve('A configured TRUSTED_TYPES_POLICY callback (createHTML or createScriptURL) must not call DOMPurify.sanitize, as that causes infinite recursion. Do not pass a policy whose callbacks wrap DOMPurify as TRUSTED_TYPES_POLICY; see the "DOMPurify and Trusted Types" section of the README.')},B=function(e){S(),y++;try{return H.createHTML(e)}finally{y--}},ae=function(e){return H&&Ct?B(e):e},ue=function(e){S(),y++;try{return H.createScriptURL(e)}finally{y--}},he=function(){return f||(de=ui(_,n),f=!0),de},_e=l,Ae=_e.implementation,le=_e.createNodeIterator,it=_e.createDocumentFragment,Tt=_e.getElementsByTagName,h=c.importNode;let p=Zr();o.isSupported=typeof on=="function"&&typeof F=="function"&&Ae&&Ae.createHTMLDocument!==void 0;const j=Vo,E=Ko,A=Xo,z=Qo,pn=Zo,un=Jo,fn=ei,xn=ri;let sr=qr,P=null;const St=w({},[...Gr,...Kt,...Xt,...qt,...$r]);let U=null;const Et=w({},[...Yr,...Qt,...Vr,...bt]);let me=null,Ve=null,lr=null;const ke=Object.seal(Re(null,{tagCheck:{writable:!0,configurable:!1,enumerable:!0,value:null},attributeCheck:{writable:!0,configurable:!1,enumerable:!0,value:null}}));let cr=!0,At=!0,dr=!1,kt=!0,we=!1,Le=!0,Oe=!1,at=!1,st=null,lt=null,jt=!1,Fe=!1,ct=!1,Ct=!1,pr=!0,ur=!1;const fr="user-content-";let Rt=!0,It=!1,Te=null,ze=null,We=!1,Me=null;const xr=w({},["annotation-xml","audio","colgroup","desc","foreignobject","head","iframe","math","mi","mn","mo","ms","mtext","noembed","noframes","noscript","plaintext","script","selectedcontent","style","svg","template","thead","title","video","xmp"]);let hr=null;const mr=w({},["audio","video","img","source","image","track"]);let gr=null;const br=w({},["alt","class","for","id","label","name","pattern","placeholder","role","summary","title","value","style","xmlns"]),dt="http://www.w3.org/1998/Math/MathML",pt="http://www.w3.org/2000/svg",fe="http://www.w3.org/1999/xhtml";let He=fe,Dt=!1,yr=null;const hn=w({},[dt,pt,fe],Yt),mn=q(w({},["mi","mo","mn","ms","mtext"]));let Nt=null;const gn=q(w({},["annotation-xml"]));let Lt=null;const bn=q(Re(null)),yn=w({},["title","style","font","a","script"]);let Be=null;const vn=["application/xhtml+xml","text/html"],_n="text/html";let G=null,Ke=null,ut=null;const wn=l.createElement("form"),vr=function(e){return e instanceof RegExp||e instanceof Function},ft=function(){let e=arguments.length>0&&arguments[0]!==void 0?arguments[0]:{};(!e||typeof e!="object")&&(e={}),e=_t(e),Be=vn.indexOf(e.PARSER_MEDIA_TYPE)===-1?_n:e.PARSER_MEDIA_TYPE,G=Be==="application/xhtml+xml"?Yt:Ee,P=Ce(e,"ALLOWED_TAGS",St,{transform:G}),U=Ce(e,"ALLOWED_ATTR",Et,{transform:G}),yr=Ce(e,"ALLOWED_NAMESPACES",hn,{transform:Yt}),gr=Ce(e,"ADD_URI_SAFE_ATTR",br,{transform:G,base:br}),hr=Ce(e,"ADD_DATA_URI_TAGS",mr,{transform:G,base:mr}),Me=Ce(e,"FORBID_CONTENTS",xr,{transform:G}),Ve=Ce(e,"FORBID_TAGS",Re(null),{transform:G}),lr=Ce(e,"FORBID_ATTR",Re(null),{transform:G}),We=te(e,"USE_PROFILES")?e.USE_PROFILES&&typeof e.USE_PROFILES=="object"?_t(e.USE_PROFILES):e.USE_PROFILES:!1,cr=e.ALLOW_ARIA_ATTR!==!1,At=e.ALLOW_DATA_ATTR!==!1,dr=e.ALLOW_UNKNOWN_PROTOCOLS||!1,kt=e.ALLOW_SELF_CLOSE_IN_ATTR!==!1,we=e.SAFE_FOR_TEMPLATES||!1,Le=e.SAFE_FOR_XML!==!1,Oe=e.WHOLE_DOCUMENT||!1,Fe=e.RETURN_DOM||!1,ct=e.RETURN_DOM_FRAGMENT||!1,Ct=e.RETURN_TRUSTED_TYPE||!1,jt=e.FORCE_BODY||!1,pr=e.SANITIZE_DOM!==!1,ur=e.SANITIZE_NAMED_PROPS||!1,Rt=e.KEEP_CONTENT!==!1,It=e.IN_PLACE||!1,sr=Go(e.ALLOWED_URI_REGEXP)?e.ALLOWED_URI_REGEXP:qr,He=typeof e.NAMESPACE=="string"?e.NAMESPACE:fe,Nt=Jt(e,"MATHML_TEXT_INTEGRATION_POINTS",mn),Lt=Jt(e,"HTML_INTEGRATION_POINTS",gn);const r=Jt(e,"CUSTOM_ELEMENT_HANDLING",bn);if(me=Re(null),te(r,"tagNameCheck")&&vr(r.tagNameCheck)&&(me.tagNameCheck=r.tagNameCheck),te(r,"attributeNameCheck")&&vr(r.attributeNameCheck)&&(me.attributeNameCheck=r.attributeNameCheck),te(r,"allowCustomizedBuiltInElements")&&typeof r.allowCustomizedBuiltInElements=="boolean"&&(me.allowCustomizedBuiltInElements=r.allowCustomizedBuiltInElements),W(me),we&&(At=!1),ct&&(Fe=!0),We&&((te(e,"ALLOWED_TAGS")||te(e,"ALLOWED_ATTR"))&&typeof console<"u"&&typeof console.warn=="function"&&console.warn("DOMPurify: USE_PROFILES overrides ALLOWED_TAGS and ALLOWED_ATTR. Do not use these options together."),P=w({},$r),U=Re(null),We.html===!0&&(w(P,Gr),w(U,Yr)),We.svg===!0&&(w(P,Kt),w(U,Qt),w(U,bt)),We.svgFilters===!0&&(w(P,Xt),w(U,Qt),w(U,bt)),We.mathMl===!0&&(w(P,qt),w(U,Vr),w(U,bt))),ke.tagCheck=null,ke.attributeCheck=null,te(e,"ADD_TAGS")&&(typeof e.ADD_TAGS=="function"?ke.tagCheck=e.ADD_TAGS:Ye(e.ADD_TAGS)&&(P===St&&(P=nt(P)),w(P,e.ADD_TAGS,G))),te(e,"ADD_ATTR")&&(typeof e.ADD_ATTR=="function"?ke.attributeCheck=e.ADD_ATTR:Ye(e.ADD_ATTR)&&(U===Et&&(U=nt(U)),w(U,e.ADD_ATTR,G))),te(e,"ADD_FORBID_CONTENTS")&&Ye(e.ADD_FORBID_CONTENTS)&&(Me===xr&&(Me=nt(Me)),w(Me,e.ADD_FORBID_CONTENTS,G)),Rt&&(P["#text"]=!0),Oe&&w(P,["html","head","body"]),P.table&&(P.tbody=!0,delete Ve.tbody),e.TRUSTED_TYPES_POLICY){if(typeof e.TRUSTED_TYPES_POLICY.createHTML!="function")throw ve('TRUSTED_TYPES_POLICY configuration option must provide a "createHTML" hook.');if(typeof e.TRUSTED_TYPES_POLICY.createScriptURL!="function")throw ve('TRUSTED_TYPES_POLICY configuration option must provide a "createScriptURL" hook.');const a=H;H=e.TRUSTED_TYPES_POLICY;try{se=B("")}catch(s){throw H=a,s}}else e.TRUSTED_TYPES_POLICY===null?(H=void 0,se=""):(H===void 0&&(H=he()),H&&typeof se=="string"&&(se=B("")));Ke=q(e)},_r=w({},[...Kt,...Xt,...$o]),wr=w({},[...qt,...Yo]),Tn=function(e,r,a){return r===fe?e==="svg":r===dt?e==="svg"&&(a==="annotation-xml"||Nt[a]):!!_r[e]},Sn=function(e,r,a){return r===fe?e==="math":r===pt?e==="math"&&Lt[a]:!!wr[e]},En=function(e,r,a){return r===pt&&!Lt[a]||r===dt&&!Nt[a]?!1:!wr[e]&&(yn[e]||!_r[e])},An=function(e){const r=xe(e),a=Ee(Z(e)),s=F(e);let u=He,m="template";return s&&T(s)===L.element&&(u=xe(s),m=Ee(Z(s))),yr[r]?r===pt?Tn(a,u,m):r===dt?Sn(a,u,m):r===fe?En(a,u,m):Be==="application/xhtml+xml":!1},je=function(e){Je(o.removed,{element:e}),Ar(e);try{F(e).removeChild(e)}catch{if(Y(e),!F(e))throw ve("a node selected for removal could not be detached from its tree and cannot be safely returned; refusing to sanitize in place")}},Tr=function(e,r,a){try{ie(e,r)}catch{try{e.removeAttribute(a)}catch{}}},kn=function(e){Xe(e);const r=C(e);r&&oe(Ur(r),a=>{try{V(e,a)}catch{}}),T(e)===L.element&&Ot(e,!1)},Ge=function(e,r,a){if(!a)try{a=r.getAttributeNode(e)}catch{a=null}if(Je(o.removed,{attribute:a||null,from:r}),a)Tr(r,a,e);else try{r.removeAttribute(e)}catch{}if(e==="is")if(Fe||ct)try{je(r)}catch{}else try{r.setAttribute(e,"")}catch{}},Ot=function(e,r){const a=re(e);if(a)for(let s=a.length-1;s>=0;--s){const u=a[s],m=u&&u.name;typeof m=="string"&&!(r&&U[G(m)])&&Tr(e,u,m)}},zt=function(e,r){let a=arguments.length>2&&arguments[2]!==void 0?arguments[2]:!1;const s=[e];for(;s.length>0;){const u=s.pop();if(r(u)===!1)continue;if(a&&T(u)===L.element){const g=k(u);$e(g)&&s.push(g)}const m=C(u);if(m)for(let g=m.length-1;g>=0;--g)s.push(m[g])}},Xe=function(e){zt(e,r=>{T(r)===L.element&&Ot(r,!0)})},Mt=function(e){const r=[];return zt(e,a=>{r.push(a)},!0),r},jn=function(e){let r=null;return X&&oe(e,a=>{T(a)===L.element&&G(Z(a))==="selectedcontent"&&(r=r||new X(()=>{}),r.observe(a,{childList:!0}))}),r},Cn=function(e){oe(e.takeRecords(),r=>{oe(r.addedNodes,Xe),oe(r.removedNodes,Xe)}),e.disconnect()},Rn=function(e,r){const a=Gt();oe(Mt(e),s=>{T(s)===L.element&&$t(a,s)}),oe(r,s=>{T(s)===L.element&&!et(a,s)&&Ot(s,!0)})},Sr=function(e,r){let a=!1;return oe(o.removed,s=>{s.element&&(a=a||s.element===e,Xe(s.element))}),Rn(e,r),a},Pt=function(e,r){kn(e),Sr(e,r)},Er=8,In=function(e,r){const a=Te;let s=null;const u=()=>(s||(s=Gt(),oe(r,m=>{$t(s,m)})),s);for(let m=0;;m++){const g=Mt(e),N=[e];let Se=!1;if(oe(g,be=>{T(be)===L.documentFragment?Je(N,be):!Se&&!et(a,be)&&(Se=et(u(),be))}),!Se)return;if(m>=Er)throw ve("the tree kept changing during in-place sanitization; refusing to return it");oe(N,(be,ye)=>{Dn(be,ye>0,e,u())})}},Dn=function(e,r,a,s){const u=xt(e);let m;for(;m=u.nextNode();)!et(s,m)||et(Te,m)||(r&&ge(p.uponSanitizeShadowNode,m,null),Wt(m,a))},Nn=function(e){if(!Te)return;$t(Te,e);const r=Fr(ze,e);if(r!==void 0){if(r>=Er)throw ve("the tree kept changing during in-place sanitization; refusing to return it");Wr(ze,e,r+1)}},Ar=function(e){Te&&(Lo(Te,e),Fr(ze,e)===void 0&&Wr(ze,e,0))},kr=function(e,r){return Le?e==="patchsrc"?!0:e==="for"&&r!=="label"&&r!=="output":!1},Ln=function(e){Le&&zt(e,r=>{const a=T(r);if(a===L.processingInstruction||a===L.comment&&K(ni,r.data)){try{Y(r)}catch{}return!1}if(a===L.element){const s=r,u=G(Z(r));try{s.hasAttribute&&s.hasAttribute("patchsrc")&&s.removeAttribute("patchsrc"),s.hasAttribute&&s.hasAttribute("for")&&kr("for",u)&&s.removeAttribute("for")}catch{}}return!0})},jr=function(e){let r=null,a=null;if(jt)e="<remove></remove>"+e;else{const m=zo(e,si);a=m&&m[0]}Be==="application/xhtml+xml"&&He===fe&&(e='<html xmlns="http://www.w3.org/1999/xhtml"><head></head><body>'+e+"</body></html>");const s=H?B(e):e;if(He===fe)try{r=new M().parseFromString(s,Be)}catch{}if(!r||!r.documentElement){r=Ae.createDocument(He,"template",null);try{r.documentElement.innerHTML=Dt?se:s}catch{}}const u=r.body||r.documentElement;return e&&a&&u.insertBefore(l.createTextNode(a),u.childNodes[0]||null),He===fe?Tt.call(r,Oe?"html":"body")[0]:Oe?r.documentElement:u},xt=function(e){let r=arguments.length>1&&arguments[1]!==void 0?arguments[1]:!1;const a=ne?ne(e):e.ownerDocument;return le.call(a||e,e,(r?0:$.SHOW_ELEMENT)|$.SHOW_COMMENT|$.SHOW_TEXT|$.SHOW_PROCESSING_INSTRUCTION|$.SHOW_CDATA_SECTION,null)},ht=function(e){return e=tt(e,j," "),e=tt(e,E," "),e=tt(e,A," "),e},Ut=function(e){var r;Ft(e);const a=(r=e.querySelectorAll)===null||r===void 0?void 0:r.call(e,"template");a&&oe(a,s=>{$e(s.content)&&Ut(s.content)})},On="table,tbody,thead,tfoot,tr,colgroup",zn=w({},["caption","colgroup","col","thead","tbody","tfoot","tr","td","th","style","script","template"]),Mn=function(e){var r;if(Be==="application/xhtml+xml")return;const a=(r=e.querySelectorAll)===null||r===void 0?void 0:r.call(e,On);!a||a.length===0||oe(a,s=>{oe(Ur(C(s)),u=>{const m=T(u);if(!(m===L.text?K(qo,u.data):m===L.element&&!zn[Ee(Z(u))]))return;let g=s;for(;g&&Ee(Z(g))!=="table";)g=g===e?null:F(g);const N=g&&g!==e?F(g):null;if(N)try{N.insertBefore(u,g)}catch{}})})},Ft=function(e){Mn(e),e.normalize();const r=xt(e,!0);let a=null,s=r.nextNode();for(;s;){let u=s.data;if(K(Xr,u)&&(u=tt(u,Xr,""),s.data=u),K(Kr,u)&&(u=ht(u),s.data=u),u&&T(s)===L.text){if(a){const m=a.data,g=m[m.length-1]+u[0];K(Kr,g)&&(a.data=ht(m+u[0]))}a=s}s=r.nextNode()}},mt=function(e){const r=D?D(e):null;return typeof r!="string"||G(r)!=="form"?!1:typeof e.nodeName!="string"||typeof e.textContent!="string"||typeof e.removeChild!="function"||e.attributes!==re(e)||typeof e.removeAttribute!="function"||typeof e.removeAttributeNode!="function"||typeof e.getAttributeNode!="function"||typeof e.setAttribute!="function"||typeof e.namespaceURI!="string"||typeof e.insertBefore!="function"||typeof e.hasChildNodes!="function"||e.nodeType!==Q(e)||e.childNodes!==C(e)},Cr=function(e){if(!Q||typeof e!="object"||e===null)return null;try{const r=Q(e);return typeof r=="number"?r:null}catch{return null}},$e=function(e){return Cr(e)===L.documentFragment},qe=function(e){return Cr(e)!==null};function ge(d,e,r){d.length!==0&&oe(d,a=>{a.call(o,e,r,Ke)})}const Pn=function(e,r){const a=!!di[r],s=!!li[r];return!a&&!s&&!ci[r]||xe(e)!==fe?!1:a?e.hasChildNodes():qe(e.firstElementChild)?!0:s&&typeof e.textContent=="string"&&K(Zt,e.textContent)},Un=function(e,r,a,s){return!!(Le&&a===L.element&&!(r==="body"&&F(e)===s)&&e.hasChildNodes()&&!qe(e.firstElementChild)&&K(Zt,e.textContent)&&K(Zt,e.innerHTML)||Le&&a===L.element&&Pn(e,r)||a===L.processingInstruction||Le&&a===L.comment&&K(oi,e.data))},gt=function(e,r){if(e instanceof RegExp)return K(e,r);if(e instanceof Function){for(var a=arguments.length,s=new Array(a>2?a-2:0),u=2;u<a;u++)s[u-2]=arguments[u];return!!e(r,...s)}return!1},Fn=function(e,r,a){if(!Ve[r]&&Dr(r)&&gt(me.tagNameCheck,r))return!1;if(Rt&&!Me[r]&&!Me[Ee(r)]){const s=F(e),u=C(e);if(u&&s&&e!==a){const m=u.length;for(let g=m-1;g>=0;--g)s.insertBefore(u[g],ce(e))}}return je(e),!0},Rr=function(e,r,a,s){return e.length===0?r:r===a||r===s?nt(r):r},Qe=function(e,r){return e===r||F(e)!==null?!1:(It&&Xe(e),Ar(e),!0)},Wn=function(e,r){if(Nn(e),ge(p.beforeSanitizeElements,e,null),Qe(e,r))return!0;if(mt(e))return je(e),!0;const a=G(Z(e)),s=T(e);if(P=Rr(p.uponSanitizeElement,P,St,st),ge(p.uponSanitizeElement,e,{tagName:a,allowedTags:P}),Qe(e,r))return!0;if(Un(e,a,s,r))return je(e),!0;if((Ve[a]||!(ke.tagCheck instanceof Function&&ke.tagCheck(a))&&!P[a])&&Fn(e,a,r))return!0;if(s===L.element&&!An(e)||(a==="noscript"||a==="noembed"||a==="noframes")&&K(ii,e.innerHTML))return je(e),!0;if(we&&s===L.text){const u=e.textContent,m=ht(u);u!==m&&(Je(o.removed,{element:e.cloneNode()}),e.textContent=m)}return ge(p.afterSanitizeElements,e,null),Qe(e,r)},Ir=function(e,r,a){if(lr[r]||kr(r,e)||pr&&(r==="id"||r==="name")&&(a in l||a in wn))return!1;const s=U[r]||ke.attributeCheck instanceof Function&&ke.attributeCheck(r,e);if(At&&K(z,r)||cr&&K(pn,r))return!0;if(!s)return Dr(e)&&gt(me.tagNameCheck,e)&&gt(me.attributeNameCheck,r,e)||r==="is"&&me.allowCustomizedBuiltInElements&&gt(me.tagNameCheck,a);if(gr[r])return!0;const u=tt(a,fn,"");return K(sr,u)||(r==="src"||r==="xlink:href"||r==="href")&&e!=="script"&&Vt(a,"data:")===0&&hr[e]||dr&&!K(un,u)?!0:!a},Hn=w({},["annotation-xml","color-profile","font-face","font-face-format","font-face-name","font-face-src","font-face-uri","missing-glyph"]),Dr=function(e){return!Hn[Ee(e)]&&K(xn,e)},Bn=function(e,r,a,s){if(H&&typeof _=="object"&&typeof _.getAttributeType=="function"&&!a)switch(_.getAttributeType(e,r)){case"TrustedHTML":return B(s);case"TrustedScriptURL":return ue(s)}return s},Gn=function(e,r,a,s){try{return a?e.setAttributeNS(a,r,s):e.setAttribute(r,s),mt(e)?(je(e),!1):!0}catch{return Ge(r,e),!1}},Nr=function(e,r){return Le&&K(ai,r)?!0:Ee(e)==="attributename"&&Vt(r,"href")!==-1},$n=function(e,r){if(ge(p.beforeSanitizeAttributes,e,null),Qe(e,r))return;const a=Ne(e);if(!a||mt(e))return;U=Rr(p.uponSanitizeAttribute,U,Et,lt);const s={attrName:"",attrValue:"",keepAttr:!0,allowedAttributes:U,forceKeepAttr:void 0};let u=a.length;const m=G(Z(e));for(;u--;){const g=a[u];if(!g)continue;const N=g.name,Se=g.namespaceURI,be=g.value,ye=G(N),Pe=be;let J=N==="value"?Pe:Mo(Pe),ee=!1;if(s.attrName=ye,s.attrValue=J,s.keepAttr=!0,s.forceKeepAttr=void 0,ge(p.uponSanitizeAttribute,e,s),J=s.attrValue,ur&&(ye==="id"||ye==="name")&&Vt(J,fr)!==0&&(Ge(N,e,g),J=fr+J,ee=!0),Nr(N,J)){Ge(N,e,g);continue}if(!s.forceKeepAttr){if(!s.keepAttr){Ge(N,e,g);continue}if(!kt&&K(Qr,J)){Ge(N,e,g);continue}if(we&&(J=ht(J)),!Ir(m,ye,J)){Ge(N,e,g);continue}J=Bn(m,ye,Se,J),J!==Pe&&Gn(e,N,Se,J)&&ee&&Pr(o.removed)}}ge(p.afterSanitizeAttributes,e,null),Qe(e,r)},Wt=function(e,r){Wn(e,r),$n(e,r),$e(e.content)&&Ht(e.content)},Ht=function(e){let r=null;const a=xt(e);for(ge(p.beforeSanitizeShadowDOM,e,null);r=a.nextNode();)if(ge(p.uponSanitizeShadowNode,r,null),Wt(r,e),T(r)===L.element){const s=k(r);$e(s)&&(Bt(s),Ht(s))}we&&Ft(e),ge(p.afterSanitizeShadowDOM,e,null)},Bt=function(e){const r=[{node:e,shadow:null}];for(;r.length>0;){const a=r.pop();if(a.shadow){Ht(a.shadow);continue}const s=a.node,u=T(s)===L.element,m=C(s);if(m)for(let g=m.length-1;g>=0;--g)r.push({node:m[g],shadow:null});if(u){const g=D?D(s):null;if(typeof g=="string"&&G(g)==="template"){const N=s.content;$e(N)&&r.push({node:N,shadow:null})}}if(u){const g=k(s);$e(g)&&r.push({node:null,shadow:g},{node:g,shadow:null})}}},Yn=function(e){let r=arguments.length>1&&arguments[1]!==void 0?arguments[1]:{},a=null,s=null,u=null,m=null;if(Dt=!e,Dt&&(e="<!-->"),typeof e!="string"&&!qe(e)&&(e=Ho(e),typeof e!="string"))throw ve("dirty is not a string, aborting");if(!o.isSupported)return e;at?(P=st,U=lt):ft(r),ut=Ke,o.removed=[];const g=It&&typeof e!="string"&&qe(e);let N=[];const Se=Te,be=ze;if(g){Ln(e),N=Mt(e);const ee=Z(e);if(typeof ee=="string"){const Ze=G(ee);if(!P[Ze]||Ve[Ze])throw Pt(e,N),ve("root node is forbidden and cannot be sanitized in-place")}if(mt(e))throw Pt(e,N),ve("root node is clobbered and cannot be sanitized in-place");Te=Gt(),ze=Oo()}else if(qe(e)){a=jr("<!---->");const ee=a.ownerDocument;s=ee.importNode(e,!0);const Ze=s.nodeType===L.element&&xe(s)===fe;Ze&&ee.body&&s.nodeName==="BODY"?(ee.documentElement.replaceChild(s,ee.body),a=s):Ze&&s.nodeName==="HTML"?(ee.replaceChild(s,ee.documentElement),a=s):a.appendChild(s),Bt(a)}else{if(!Fe&&!we&&!Oe&&e.indexOf("<")===-1)return ae(e);if(a=jr(e),!a)return Fe?null:Ct?se:""}a&&jt&&je(a.firstChild);const ye=g?e:a;let Pe=null;try{g&&(Pe=jn(N),Bt(e));const ee=xt(ye);for(;u=ee.nextNode();)Wt(u,ye);g&&In(e,N)}catch(ee){throw g&&Pt(e,N),ee}finally{Pe&&Cn(Pe),Te=Se,ze=be}if(g){if(Sr(e,N))throw ve("a node selected for removal could not be safely returned; refusing to sanitize in place");return we&&Ut(e),e}if(Fe){if(we&&Ut(a),ct)for(m=it.call(a.ownerDocument);a.firstChild;)m.appendChild(a.firstChild);else m=a;return(U.shadowroot||U.shadowrootmode)&&(m=h.call(c,m,!0)),m}we&&Ft(a);let J=Oe?a.outerHTML:a.innerHTML;return Oe&&P["!doctype"]&&a.ownerDocument&&a.ownerDocument.doctype&&a.ownerDocument.doctype.name&&K(ti,a.ownerDocument.doctype.name)&&(J="<!DOCTYPE "+a.ownerDocument.doctype.name+`>
`+J),ae(J)};return o.sanitize=function(d){let e=arguments.length>1&&arguments[1]!==void 0?arguments[1]:{};const r=ut,a=P,s=U,u=o.removed;ut=null;try{return Yn(d,e)}finally{ut=r,r&&(at||ft(r),P=a,U=s,o.removed=u)}},o.setConfig=function(){let d=arguments.length>0&&arguments[0]!==void 0?arguments[0]:{};ft(d),at=!0,st=P,lt=U},o.clearConfig=function(){Ke=null,at=!1,st=null,lt=null,H=de,se=""},o.isValidAttribute=function(d,e,r){Ke||ft({});const a=G(d),s=G(e);return typeof r=="string"&&(Nr(e,r)||!kt&&K(Qr,r))?!1:Ir(a,s,r)},o.addHook=function(d,e){typeof e=="function"&&te(p,d)&&Je(p[d],e)},o.removeHook=function(d,e){if(te(p,d)){if(e!==void 0){const r=Do(p[d],e);return r===-1?void 0:No(p[d],r,1)[0]}return Pr(p[d])}},o.removeHooks=function(d){te(p,d)&&(p[d]=[])},o.removeAllHooks=function(){p=Zr()},o}var fi=cn();const xi=["script","iframe","frame","frameset","object","embed","applet","form","input","textarea","select","button","meta","base","link","svg","math","style","audio","video","source","track"],hi=new Set(["href","src","srcset","xlink:href","action","formaction","poster","background"]);function wt(i){const o=String(i||"").replace(/[\u0000-\u001F\u007F\s]+/g,"").toLowerCase();return o.startsWith("javascript:")||o.startsWith("vbscript:")||o.startsWith("data:text/html")}function dn(i){return/^(https?:)?\/\//i.test(String(i||"").trim())}function Jr(i){return String(i||"").split(",").map(o=>o.trim()).filter(o=>{const l=o.split(/\s+/,1)[0];return dn(l)&&!wt(l)}).join(", ")}function mi(i,o,l){const c=`data-mailpulse-remote-${o}`,n=i.getAttribute(o);if(n&&dn(n)){l?(wt(n)||i.setAttribute(o,n),i.removeAttribute(c)):(i.setAttribute(c,n),i.removeAttribute(o));return}const x=i.getAttribute(c);l&&x&&!wt(x)&&(i.setAttribute(o,x),i.removeAttribute(c))}function en(i,{allowRemoteImages:o=!1}={}){if(!i||typeof DOMParser>"u")return"";const l=fi.sanitize(String(i),{USE_PROFILES:{html:!0},FORBID_TAGS:xi,FORBID_ATTR:["srcdoc","style"],RETURN_TRUSTED_TYPE:!1}),c=new DOMParser().parseFromString(l,"text/html");return c.querySelectorAll("*").forEach(n=>{for(const x of Array.from(n.attributes)){const b=x.name.toLowerCase();(b.startsWith("on")||b==="srcdoc"||b.startsWith("data-mailpulse-remote-")||hi.has(b)&&wt(x.value))&&n.removeAttribute(x.name)}for(const x of["src","srcset","poster","background"])if(x==="srcset"){const b=n.getAttribute("srcset");if(b&&/(?:https?:)?\/\//i.test(b)){const R=Jr(b);R?o?n.setAttribute("srcset",R):(n.setAttribute("data-mailpulse-remote-srcset",R),n.removeAttribute("srcset")):n.removeAttribute("srcset")}}else mi(n,x,o);if(o){const x=n.getAttribute("data-mailpulse-remote-srcset");x&&(n.setAttribute("srcset",Jr(x)),n.removeAttribute("data-mailpulse-remote-srcset"))}n.tagName.toLowerCase()==="a"&&n.hasAttribute("href")&&(n.setAttribute("target","_blank"),n.setAttribute("rel","noopener noreferrer"))}),c.body?c.body.innerHTML:""}function gi(i=""){const o=["linear-gradient(135deg, #48664c 0%, #8ea17f 100%)","linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)","linear-gradient(135deg, #ec4899 0%, #f43f5e 100%)","linear-gradient(135deg, #10b981 0%, #14b8a6 100%)","linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)","linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)","linear-gradient(135deg, #0284c7 0%, #2563eb 100%)"];let l=0;const c=i||"User";for(let x=0;x<c.length;x++)l=c.charCodeAt(x)+((l<<5)-l);const n=Math.abs(l)%o.length;return o[n]}function bi(i=""){if(!i)return"U";const o=i.split("@")[0].trim(),l=o.split(/[ ._-]+/).filter(Boolean);return l.length>=2?(l[0][0]+l[1][0]).toUpperCase():o.slice(0,2).toUpperCase()}function yi({messageId:i,accounts:o=[],onClose:l,onEmailUpdated:c}){const[n,x]=v.useState(null),[b,R]=v.useState(null),[$,M]=v.useState(null),[X,_]=v.useState(!1),[I,Y]=v.useState(null),[V,ie]=v.useState("html"),[ce,C]=v.useState(!1),[F,k]=v.useState(null),[re,Q]=v.useState(!1),ne=v.useMemo(()=>en((n==null?void 0:n.body_html)||""),[n==null?void 0:n.body_html]).includes("data-mailpulse-remote-");v.useEffect(()=>{if(!i){x(null),R(null),M(null),C(!1),Q(!1);return}let f=!0;Q(!1);async function y(){var S,B;_(!0),Y(null),C(!1);try{const ae=await tr.getEmailDetail(i);if(!f)return;x(ae);try{const ue=await nr.getEmailAnalysis(i);f&&M(ue)}catch{f&&M(null)}if(ae.thread_id)try{const ue=await tr.getThreadDetail(ae.thread_id);f&&R(ue)}catch{}}catch(ae){if(!f)return;console.error("Failed to load email detail:",ae),Y(((B=(S=ae.response)==null?void 0:S.data)==null?void 0:B.detail)||"Không thể tải nội dung email.")}finally{f&&_(!1)}}return y(),()=>{f=!1}},[i]),v.useEffect(()=>{const f=y=>{var S;n&&((S=y.detail)==null?void 0:S.emailId)===n.id&&xe()};return window.addEventListener("mailpulse:reply-shortcut",f),()=>window.removeEventListener("mailpulse:reply-shortcut",f)},[n]);const T=f=>{if(!f||f===0)return"0 B";const y=1024,S=["B","KB","MB","GB"],B=Math.floor(Math.log(f)/Math.log(y));return parseFloat((f/Math.pow(y,B)).toFixed(1))+" "+S[B]},Z=f=>{if(!f)return"";try{return new Date(f).toLocaleString("vi-VN",{weekday:"short",year:"numeric",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})}catch{return f}},Ue=(f,y)=>{if(!f)return"";const S=en(f,{allowRemoteImages:y});return`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${y?"https: http: ":""}data: cid:; style-src 'unsafe-inline'; font-src https: data:;">
          <style>
            :root {
              color-scheme: light dark;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
              color: #0f172a;
              background-color: transparent;
              line-height: 1.65;
              padding: 16px;
              margin: 0;
              word-break: break-word;
              font-size: 14px;
            }
            @media (prefers-color-scheme: dark) {
              body {
                color: #e2e8f0;
              }
            }
            a { color: #294b36; text-decoration: underline; }
            img { max-width: 100%; height: auto; border-radius: 6px; }
            table { max-width: 100%; border-collapse: collapse; }
            blockquote {
              margin: 12px 0;
              padding-left: 12px;
              border-left: 3px solid #48664c;
              color: #64748b;
            }
          </style>
        </head>
        <body>${S}</body>
      </html>
    `},xe=()=>{var y;if(!n)return;const f=(y=n.subject)!=null&&y.startsWith("Re:")?n.subject:`Re: ${n.subject||""}`;k({connected_account_id:n.account_id,to_recipients:n.sender_email,cc_recipients:"",bcc_recipients:"",subject:f,body_plain:"",in_reply_to_message_id:n.gmail_message_id,thread_id:n.thread_id,source:"reply"}),C(!0)},Ne=()=>{var S;if(!n)return;const f=(S=n.subject)!=null&&S.startsWith("Fwd:")?n.subject:`Fwd: ${n.subject||""}`,y=`

---------- Thư chuyển tiếp ---------
Từ: ${n.sender_name||n.sender_email}
Ngày: ${Z(n.received_at)}
Tiêu đề: ${n.subject}
Đến: ${n.to_addresses||""}

${n.body_text||n.snippet||""}`;k({connected_account_id:n.account_id,to_recipients:"",cc_recipients:"",bcc_recipients:"",subject:f,body_plain:y,in_reply_to_message_id:null,thread_id:null,source:"forward"}),C(!0)},H=(f="")=>{var S;if(!n)return;const y=(S=n.subject)!=null&&S.startsWith("Re:")?n.subject:`Re: ${n.subject||""}`;k({connected_account_id:n.account_id,to_recipients:n.sender_email,cc_recipients:"",bcc_recipients:"",subject:y,body_plain:"",in_reply_to_message_id:n.gmail_message_id,thread_id:n.thread_id,source:"reply",user_intent:f||""}),C(!0)};if(!i)return t.jsxs("div",{style:{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",height:"100%",padding:"40px 24px",textAlign:"center",backgroundColor:"var(--bg-surface)",position:"relative",overflow:"hidden"},children:[t.jsx("div",{style:{position:"absolute",width:"320px",height:"320px",borderRadius:"50%",background:"radial-gradient(circle, var(--accent-glow) 0%, transparent 70%)",pointerEvents:"none",opacity:.6}}),t.jsx("div",{style:{transform:"scale(1.2)",marginBottom:"20px",filter:"drop-shadow(0 8px 24px var(--accent-glow))"},children:t.jsx(Kn,{collapsed:!0,size:"lg"})}),t.jsx("h3",{style:{fontSize:"18px",fontWeight:700,color:"var(--text-primary)",margin:"0 0 8px 0",letterSpacing:"-0.02em"},children:"Không có email nào được chọn"}),t.jsx("p",{style:{fontSize:"13px",color:"var(--text-muted)",maxWidth:"340px",lineHeight:"1.6",margin:"0 0 24px 0"},children:"Chọn một thư từ danh sách bên trái để đọc nội dung đầy đủ, theo dõi việc cần làm và kích hoạt trợ lý AI thông minh."}),t.jsxs("div",{style:{display:"flex",flexDirection:"column",gap:"8px",maxWidth:"320px",width:"100%"},children:[t.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"9px",padding:"8px 14px",borderRadius:"var(--radius-sm)",backgroundColor:"var(--bg-surface-elevated)",border:"1px solid var(--border-subtle)",fontSize:"12px",color:"var(--text-secondary)",textAlign:"left"},children:[t.jsx(Ie,{size:14,color:"var(--accent-primary)"}),t.jsx("span",{children:"Tóm tắt & chấm điểm ưu tiên tự động"})]}),t.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"9px",padding:"8px 14px",borderRadius:"var(--radius-sm)",backgroundColor:"var(--bg-surface-elevated)",border:"1px solid var(--border-subtle)",fontSize:"12px",color:"var(--text-secondary)",textAlign:"left"},children:[t.jsx(so,{size:14,color:"var(--success)"}),t.jsx("span",{children:"Trích xuất checklist việc cần làm tức thì"})]}),t.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"9px",padding:"8px 14px",borderRadius:"var(--radius-sm)",backgroundColor:"var(--bg-surface-elevated)",border:"1px solid var(--border-subtle)",fontSize:"12px",color:"var(--text-secondary)",textAlign:"left"},children:[t.jsx(ot,{size:14,color:"var(--warning)"}),t.jsx("span",{children:"Phát hiện lịch hẹn & đếm ngược hạn chót"})]})]})]});if(X)return t.jsxs("div",{style:{display:"flex",flexDirection:"column",height:"100%",padding:"24px 28px",backgroundColor:"var(--bg-surface)",gap:"18px"},children:[t.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center"},children:[t.jsx("div",{style:{height:"32px",width:"200px",borderRadius:"6px",background:"var(--bg-surface-elevated)"}}),t.jsx("div",{style:{height:"32px",width:"120px",borderRadius:"6px",background:"var(--bg-surface-elevated)"}})]}),t.jsx("div",{style:{height:"24px",width:"70%",borderRadius:"6px",background:"var(--bg-surface-elevated)"}}),t.jsx("div",{style:{height:"60px",borderRadius:"8px",background:"var(--bg-surface-elevated)"}}),t.jsx("div",{style:{height:"140px",borderRadius:"12px",background:"var(--bg-surface-elevated)"}}),t.jsx("div",{style:{flex:1,borderRadius:"8px",background:"var(--bg-surface-elevated)"}})]});if(I||!n)return t.jsxs("div",{style:{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",height:"100%",padding:"40px 24px",textAlign:"center",backgroundColor:"var(--bg-surface)"},children:[t.jsx("div",{style:{fontSize:"32px",marginBottom:"12px"},children:"⚠️"}),t.jsx("h4",{style:{color:"var(--danger)",fontSize:"16px",margin:"0 0 8px 0"},children:"Không thể tải email"}),t.jsx("p",{style:{color:"var(--text-muted)",fontSize:"13px",maxWidth:"300px",margin:"0 0 16px 0"},children:I||"Email không tồn tại hoặc đã bị xóa."}),l&&t.jsx("button",{type:"button",onClick:l,style:{padding:"7px 16px",borderRadius:"var(--radius-xs)",border:"1px solid var(--border-default)",backgroundColor:"var(--bg-surface)",color:"var(--text-primary)",cursor:"pointer",fontSize:"13px"},children:"Quay lại danh sách"})]});const se=bi(n.sender_name||n.sender_email),de=gi(n.sender_email||n.sender_name);return t.jsxs("div",{style:{display:"flex",flexDirection:"column",height:"100%",backgroundColor:"var(--bg-surface)",overflow:"hidden"},children:[t.jsxs("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"12px 20px",borderBottom:"1px solid var(--glass-border-subtle)",backgroundColor:"var(--glass-surface-subtle)",flexShrink:0,gap:"12px"},children:[t.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"8px"},children:[l&&t.jsxs("button",{type:"button",onClick:l,style:{display:"inline-flex",alignItems:"center",gap:"6px",padding:"6px 14px",borderRadius:"8px",border:"1px solid var(--border-default)",backgroundColor:"var(--bg-surface)",color:"var(--text-primary)",fontSize:"12.5px",fontWeight:600,cursor:"pointer",boxShadow:"var(--shadow-xs)",transition:"all var(--transition-fast)"},title:"Quay lại danh sách hộp thư (Phím Esc)",children:[t.jsx(uo,{size:14}),t.jsx("span",{children:"Quay lại hộp thư"}),t.jsx("kbd",{style:{fontSize:"10px",padding:"1px 5px",borderRadius:"4px",background:"var(--bg-surface-subtle)",border:"1px solid var(--border-default)",color:"var(--text-muted)"},children:"Esc"})]}),n.is_starred&&t.jsxs("span",{style:{display:"inline-flex",alignItems:"center",gap:"5px",fontSize:"11.5px",color:"#f59e0b",padding:"4px 10px",borderRadius:"var(--radius-full)",backgroundColor:"rgba(245, 158, 11, 0.12)",border:"1px solid rgba(245, 158, 11, 0.25)",fontWeight:600},children:[t.jsx(or,{size:12,fill:"#f59e0b"}),t.jsx("span",{children:"Đã gắn sao"})]})]}),t.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"8px"},children:[n.body_html&&t.jsxs("div",{style:{display:"flex",backgroundColor:"var(--bg-surface-subtle)",borderRadius:"var(--radius-full)",padding:"2px",border:"1px solid var(--glass-border-subtle)"},children:[t.jsx("button",{type:"button",onClick:()=>ie("html"),style:{padding:"4px 10px",borderRadius:"var(--radius-full)",border:"none",backgroundColor:V==="html"?"var(--bg-surface)":"transparent",color:V==="html"?"var(--accent-primary)":"var(--text-muted)",cursor:"pointer",fontSize:"11px",fontWeight:600,boxShadow:V==="html"?"0 1px 3px rgba(0,0,0,0.06)":"none",transition:"all var(--transition-fast)"},children:"HTML"}),t.jsx("button",{type:"button",onClick:()=>ie("text"),style:{padding:"4px 10px",borderRadius:"var(--radius-full)",border:"none",backgroundColor:V==="text"?"var(--bg-surface)":"transparent",color:V==="text"?"var(--accent-primary)":"var(--text-muted)",cursor:"pointer",fontSize:"11px",fontWeight:600,boxShadow:V==="text"?"0 1px 3px rgba(0,0,0,0.06)":"none",transition:"all var(--transition-fast)"},children:"Văn bản"})]}),t.jsxs("button",{type:"button",onClick:xe,style:{padding:"6px 13px",borderRadius:"var(--radius-full)",border:"1px solid var(--glass-border-subtle)",backgroundColor:"var(--bg-surface)",color:"var(--text-primary)",fontSize:"12px",fontWeight:500,cursor:"pointer",display:"flex",alignItems:"center",gap:"6px",boxShadow:"var(--shadow-xs)",transition:"all var(--transition-fast)"},children:[t.jsx(vo,{size:13}),t.jsx("span",{children:"Trả lời"})]}),t.jsxs("button",{type:"button",onClick:Ne,style:{padding:"6px 13px",borderRadius:"var(--radius-full)",border:"1px solid var(--glass-border-subtle)",backgroundColor:"var(--bg-surface)",color:"var(--text-secondary)",fontSize:"12px",fontWeight:500,cursor:"pointer",display:"flex",alignItems:"center",gap:"6px",boxShadow:"var(--shadow-xs)",transition:"all var(--transition-fast)"},children:[t.jsx(go,{size:13}),t.jsx("span",{children:"Chuyển tiếp"})]}),t.jsxs("button",{type:"button",onClick:()=>H(),style:{padding:"6px 15px",borderRadius:"var(--radius-full)",border:"none",background:"linear-gradient(135deg, var(--accent-primary) 0%, var(--accent-hover) 100%)",color:"#ffffff",fontSize:"12px",fontWeight:600,cursor:"pointer",display:"flex",alignItems:"center",gap:"6px",boxShadow:"0 2px 10px var(--accent-glow)",transition:"all var(--transition-fast)"},onMouseEnter:f=>{f.currentTarget.style.transform="translateY(-1px)",f.currentTarget.style.boxShadow="0 4px 14px var(--accent-glow)"},onMouseLeave:f=>{f.currentTarget.style.transform="translateY(0)",f.currentTarget.style.boxShadow="0 2px 10px var(--accent-glow)"},children:[t.jsx(Ie,{size:13}),t.jsx("span",{children:"AI Smart Reply"})]})]})]}),t.jsxs("div",{style:{flex:1,overflowY:"auto",padding:"24px 28px",display:"flex",flexDirection:"column",gap:"18px"},children:[t.jsxs("div",{children:[t.jsx("h1",{style:{fontSize:"19px",fontWeight:700,color:"var(--text-primary)",margin:"0 0 8px 0",lineHeight:"1.4",letterSpacing:"-0.01em"},children:n.subject||"(Không có tiêu đề)"}),t.jsxs("div",{style:{display:"flex",alignItems:"center",flexWrap:"wrap",gap:"6px"},children:[n.primary_category&&t.jsx("span",{style:{fontSize:"11px",padding:"2px 8px",borderRadius:"var(--radius-pill)",backgroundColor:"var(--accent-subtle)",color:"var(--accent-primary)",fontWeight:600},children:n.primary_category.replace("_"," ")}),n.priority_level&&n.priority_level!=="LOW"&&t.jsxs("span",{style:{fontSize:"11px",padding:"2px 8px",borderRadius:"var(--radius-pill)",backgroundColor:n.priority_level==="CRITICAL"?"var(--danger-subtle)":"var(--warning-subtle)",color:n.priority_level==="CRITICAL"?"var(--danger)":"var(--warning)",fontWeight:600},children:["Ưu tiên: ",n.priority_level]})]})]}),t.jsxs("div",{style:{display:"flex",alignItems:"flex-start",gap:"12px",padding:"12px 16px",borderRadius:"var(--radius-sm)",backgroundColor:"var(--bg-surface-elevated)",border:"1px solid var(--border-subtle)"},children:[t.jsx("div",{style:{width:"36px",height:"36px",borderRadius:"50%",background:de,display:"flex",alignItems:"center",justifyContent:"center",color:"#ffffff",fontSize:"13px",fontWeight:700,flexShrink:0},children:se}),t.jsxs("div",{style:{flex:1,minWidth:0,display:"flex",flexDirection:"column",gap:"3px"},children:[t.jsxs("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"8px"},children:[t.jsxs("div",{style:{display:"flex",alignItems:"baseline",gap:"6px",flexWrap:"wrap"},children:[t.jsx("span",{style:{fontSize:"14px",fontWeight:600,color:"var(--text-primary)"},children:n.sender_name||n.sender_email}),t.jsxs("span",{style:{fontSize:"12px",color:"var(--text-dim)"},children:["<",n.sender_email,">"]})]}),t.jsx("span",{style:{fontSize:"11.5px",color:"var(--text-dim)",flexShrink:0},children:Z(n.received_at)})]}),n.to_addresses&&t.jsxs("div",{style:{fontSize:"12px",color:"var(--text-muted)"},children:[t.jsx("span",{style:{color:"var(--text-dim)"},children:"Đến: "}),t.jsx("span",{children:n.to_addresses})]}),n.cc_addresses&&t.jsxs("div",{style:{fontSize:"12px",color:"var(--text-muted)"},children:[t.jsx("span",{style:{color:"var(--text-dim)"},children:"Cc: "}),t.jsx("span",{children:n.cc_addresses})]}),n.account_email&&t.jsx("div",{style:{marginTop:"2px"},children:t.jsxs("span",{style:{fontSize:"10.5px",backgroundColor:"var(--bg-surface-subtle)",border:"1px solid var(--border-subtle)",padding:"1px 6px",borderRadius:"var(--radius-pill)",color:"var(--text-secondary)"},children:["Hộp thư: ",n.account_email]})})]})]}),n.attachments&&n.attachments.length>0&&t.jsxs("div",{style:{padding:"12px 16px",borderRadius:"12px",backgroundColor:"var(--bg-surface-elevated)",border:"1px solid var(--glass-border-subtle)",boxShadow:"var(--shadow-xs)",display:"flex",flexDirection:"column",gap:"10px"},children:[t.jsxs("div",{style:{fontSize:"12px",fontWeight:600,color:"var(--text-secondary)",display:"flex",alignItems:"center",gap:"6px"},children:[t.jsx(ir,{size:13,color:"var(--accent-primary)"}),t.jsxs("span",{children:["Tệp đính kèm (",n.attachments.length,")"]})]}),t.jsx("div",{style:{display:"flex",flexWrap:"wrap",gap:"8px"},children:n.attachments.map(f=>{var _e,Ae;const y=((Ae=(_e=f.filename)==null?void 0:_e.split(".").pop())==null?void 0:Ae.toUpperCase())||"FILE",S=y==="PDF",B=["DOC","DOCX"].includes(y),ae=["XLS","XLSX","CSV"].includes(y),ue=["PNG","JPG","JPEG","GIF","WEBP"].includes(y),he=S?"#ef4444":B?"#3b82f6":ae?"#10b981":ue?"#8b5cf6":"var(--text-muted)";return t.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"8px",padding:"6px 12px",borderRadius:"var(--radius-full)",backgroundColor:"var(--bg-surface)",border:"1px solid var(--border-default)",fontSize:"12px",boxShadow:"var(--shadow-xs)",transition:"all var(--transition-fast)"},children:[t.jsx("span",{style:{fontSize:"9.5px",fontWeight:700,padding:"1px 5px",borderRadius:"4px",backgroundColor:`${he}18`,color:he},children:y}),t.jsx("span",{style:{color:"var(--text-primary)",fontWeight:500,maxWidth:"180px",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},title:f.filename,children:f.filename}),t.jsxs("span",{style:{color:"var(--text-dim)",fontSize:"11px"},children:["(",T(f.file_size),")"]}),t.jsx("button",{type:"button",onClick:()=>{const le=document.createElement("a");le.href=`data:${f.mime_type||"application/octet-stream"};charset=utf-8,${encodeURIComponent(f.filename)}`,le.download=f.filename,document.body.appendChild(le),le.click(),document.body.removeChild(le)},title:"Tải tệp này xuống",style:{background:"none",border:"none",cursor:"pointer",padding:"2px",display:"flex",alignItems:"center",color:"var(--accent-primary)",transition:"opacity var(--transition-fast)"},onMouseEnter:le=>{le.currentTarget.style.opacity="0.75"},onMouseLeave:le=>{le.currentTarget.style.opacity="1"},children:t.jsx(mo,{size:13})})]},f.id)})})]}),t.jsx("div",{children:t.jsx(Eo,{messageId:i,analysis:$,onAnalysisUpdated:f=>M(f),onOpenSmartReply:f=>H(f)})}),t.jsx("div",{style:{borderRadius:"14px",border:"1px solid var(--glass-border-subtle)",backgroundColor:"var(--bg-surface)",boxShadow:"0 4px 16px rgba(0, 0, 0, 0.03)",overflow:"hidden",minHeight:"220px"},children:V==="html"&&n.body_html?t.jsxs(t.Fragment,{children:[ne&&t.jsxs("div",{className:"email-remote-images-notice",children:[t.jsx("span",{children:"Hình ảnh bên ngoài đang bị chặn để bảo vệ quyền riêng tư của bạn."}),t.jsx("button",{type:"button",className:"btn btn-secondary",onClick:()=>Q(f=>!f),children:re?"Ẩn hình ảnh":"Hiển thị hình ảnh"})]}),t.jsx("iframe",{title:"Email Body",srcDoc:Ue(n.body_html,re),sandbox:"allow-same-origin",scrolling:"no",onLoad:f=>{var y;try{const S=(y=f.target.contentWindow)==null?void 0:y.document;if(S&&S.body){const B=S.body.scrollHeight||S.documentElement.scrollHeight;f.target.style.height=`${Math.max(B+30,320)}px`}}catch{f.target.style.height="600px"}},style:{width:"100%",minHeight:"360px",border:"none",display:"block",transition:"height 0.2s ease"}})]}):t.jsx("pre",{style:{whiteSpace:"pre-wrap",wordBreak:"break-word",fontFamily:"inherit",color:"var(--text-primary)",fontSize:"13.5px",lineHeight:"1.7",margin:0,padding:"20px 24px"},children:n.body_text||n.snippet||"(Không có nội dung văn bản)"})}),t.jsxs("div",{style:{display:"flex",flexDirection:"column",gap:"8px",padding:"12px 16px",borderRadius:"var(--radius-sm)",backgroundColor:"var(--bg-surface-subtle)",border:"1px solid var(--border-subtle)"},children:[t.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"6px",fontSize:"12px",fontWeight:600,color:"var(--text-secondary)"},children:[t.jsx(Ie,{size:13,color:"var(--accent-primary)"}),t.jsx("span",{children:"Gợi ý phản hồi nhanh 1 chạm:"})]}),t.jsxs("div",{style:{display:"flex",flexWrap:"wrap",gap:"8px"},children:[t.jsx("button",{type:"button",onClick:()=>H("Xác nhận đã nhận thông tin và sẽ phản hồi chi tiết sớm"),style:{padding:"6px 12px",borderRadius:"var(--radius-pill)",border:"1px solid var(--border-default)",backgroundColor:"var(--bg-surface)",color:"var(--text-primary)",fontSize:"12px",cursor:"pointer",transition:"all var(--transition-fast)"},children:'👍 "Tôi đã nhận thông tin, sẽ xử lý sớm"'}),t.jsx("button",{type:"button",onClick:()=>H("Đồng ý hoàn toàn với kế hoạch và tiến độ đã đề xuất"),style:{padding:"6px 12px",borderRadius:"var(--radius-pill)",border:"1px solid var(--border-default)",backgroundColor:"var(--bg-surface)",color:"var(--text-primary)",fontSize:"12px",cursor:"pointer",transition:"all var(--transition-fast)"},children:'🤝 "Đồng ý với các điều khoản đã trao đổi"'}),t.jsx("button",{type:"button",onClick:()=>H("Yêu cầu cung cấp thêm tài liệu chi tiết trước khi xác nhận"),style:{padding:"6px 12px",borderRadius:"var(--radius-pill)",border:"1px solid var(--border-default)",backgroundColor:"var(--bg-surface)",color:"var(--text-primary)",fontSize:"12px",cursor:"pointer",transition:"all var(--transition-fast)"},children:'📄 "Xin gửi thêm tài liệu chi tiết"'})]})]}),ce&&t.jsxs("div",{style:{borderRadius:"var(--radius-md)",border:"1px solid var(--accent-primary)",overflow:"hidden",boxShadow:"var(--shadow-md)"},children:[t.jsxs("div",{style:{padding:"10px 16px",backgroundColor:"var(--accent-subtle)",borderBottom:"1px solid var(--border-subtle)",display:"flex",justifyContent:"space-between",alignItems:"center"},children:[t.jsx("span",{style:{fontSize:"13px",fontWeight:600,color:"var(--accent-primary)"},children:(F==null?void 0:F.source)==="reply"?"Soạn phản hồi nhanh":"Soạn email"}),t.jsx("button",{type:"button",onClick:()=>C(!1),style:{background:"transparent",border:"none",color:"var(--text-muted)",cursor:"pointer"},children:t.jsx(yt,{size:15})})]}),t.jsx(nn,{isInline:!0,messageId:i,accounts:o,initialDraft:F,onDiscard:()=>C(!1),onSent:()=>{C(!1),alert("Email đã được gửi thành công!")}})]}),b&&b.messages&&b.messages.length>1&&t.jsxs("div",{style:{padding:"16px",borderRadius:"var(--radius-sm)",backgroundColor:"var(--bg-surface-elevated)",border:"1px solid var(--border-subtle)",display:"flex",flexDirection:"column",gap:"10px"},children:[t.jsxs("h4",{style:{fontSize:"13.5px",fontWeight:600,color:"var(--text-primary)",margin:0},children:["Lịch sử luồng thư (",b.messages.length," thư)"]}),t.jsx("div",{style:{display:"flex",flexDirection:"column",gap:"6px"},children:b.messages.map(f=>{const y=f.id===n.id;return t.jsxs("div",{style:{padding:"8px 12px",borderRadius:"var(--radius-xs)",backgroundColor:y?"var(--accent-subtle)":"var(--bg-surface)",border:y?"1px solid var(--accent-primary)":"1px solid var(--border-subtle)",display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:"12px"},children:[t.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"8px",minWidth:0},children:[t.jsx("span",{style:{fontWeight:600,color:"var(--text-primary)"},children:f.sender_name||f.sender_email}),t.jsx("span",{style:{color:"var(--text-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},children:f.snippet})]}),y?t.jsx("span",{style:{fontSize:"10px",color:"var(--accent-primary)",fontWeight:600},children:"Đang xem"}):t.jsx("span",{style:{fontSize:"11px",color:"var(--text-dim)"},children:Z(f.received_at)})]},f.id)})})]})]})]})}const tn=[{id:"DEADLINE",label:"Hạn chót & Deadline",icon:ot,color:"#ef4444"},{id:"TASK",label:"Dự án & Báo cáo",icon:Zn,color:"#3b82f6"},{id:"MEETING",label:"Thư mời & Lịch họp",icon:Jn,color:"#8b5cf6"},{id:"NOTIFICATION",label:"Biên lai & Giao dịch",icon:eo,color:"#10b981"},{id:"APPROVAL",label:"Cần phê duyệt",icon:to,color:"#f59e0b"},{id:"NEED_REPLY",label:"Cần phản hồi",icon:ro,color:"#06b6d4"},{id:"PROMOTION",label:"Quảng cáo & Ưu đãi",icon:yo,color:"#ec4899"},{id:"SPAM_OR_LOW_PRIORITY",label:"Thư rác & Thấp",icon:fo,color:"#6b7280"}];function Ni(){const{user:i}=Xn();qn();const[o,l]=Qn(),[c,n]=v.useState([]),[x,b]=v.useState([]),[R,$]=v.useState(null),[M,X]=v.useState("all"),[_,I]=v.useState(()=>o.get("category")||null),[Y,V]=v.useState(""),[ie,ce]=v.useState(1),[C]=v.useState(25),[F,k]=v.useState(0),[re,Q]=v.useState(null),[D,ne]=v.useState(null),[T,Z]=v.useState(()=>{const h=o.get("selected")||o.get("id");return h?parseInt(h,10):null}),[Ue,xe]=v.useState(!1),[Ne,H]=v.useState(!1),[se,de]=v.useState(null),[f,y]=v.useState(!1);v.useEffect(()=>{const h=o.get("q")||"";h!==Y&&(V(h),ce(1));const p=o.get("category")||null;p!==_&&(I(p),ce(1));const j=o.get("selected")||o.get("id");if(j){const E=parseInt(j,10);E&&E!==T&&Z(E)}else j===null&&T!==null&&Z(null)},[o]);const S=h=>{const p=new URLSearchParams(o);h&&h!==_?(p.set("category",h),I(h)):(p.delete("category"),I(null)),p.delete("selected"),p.delete("id"),Z(null),ce(1),l(p,{replace:!0})},B=h=>{Z(h),h&&ne(h);const p=new URLSearchParams(o);h?p.set("selected",h):(p.delete("selected"),p.delete("id")),l(p,{replace:!0})},ae=v.useCallback(async()=>{try{const h=await lo.getAccounts();b(h||[])}catch(h){console.error("Failed to load accounts:",h)}},[]),ue=v.useCallback(async()=>{try{const h=await nr.getDashboardSummary();Q(h)}catch{Q(null)}},[]),he=v.useCallback(async()=>{var h,p;xe(!0);try{const j={page:ie,page_size:C};R&&(j.account_id=R),M==="unread"?j.is_read=!1:M==="starred"?j.is_starred=!0:M==="attachment"&&(j.has_attachment=!0),Y.trim()&&(j.search=Y.trim()),_&&(j.category=_);const E=await tr.getEmails(j),A=E.items||[];n(A),k(E.total||0),A.length>0&&!D&&ne(A[0].id)}catch(j){console.error("Failed to load emails:",j),de({type:"danger",message:((p=(h=j.response)==null?void 0:h.data)==null?void 0:p.detail)||"Không thể tải danh sách email."})}finally{xe(!1)}},[ie,C,R,M,Y,_]);v.useEffect(()=>{ae(),ue()},[ae,ue]),v.useEffect(()=>{he()},[he]);const _e=async()=>{var p,j;const h=R?x.filter(E=>E.id===R):x.filter(E=>E.sync_enabled&&E.connection_status==="connected");if(h.length===0){de({type:"danger",message:"Chưa có tài khoản kết nối hoạt động để đồng bộ."});return}H(!0),de(null);try{let E=0;for(const A of h)try{try{const z=await Lr.incrementalSync(A.id);E+=z.synced_messages||0}catch{const z=await Lr.initialSync(A.id);E+=z.synced_messages||0}}catch(z){console.warn(`Sync failed for account ${A.email_address}:`,z)}de({type:"success",message:`Đồng bộ & AI phân tích thành công! Đã xử lý ${E} thư.`}),await he(),await ue()}catch(E){console.error("Sync failed:",E),de({type:"danger",message:((j=(p=E.response)==null?void 0:p.data)==null?void 0:j.detail)||"Đồng bộ thất bại. Vui lòng thử lại."})}finally{H(!1)}},Ae=(h,p)=>{n(j=>j.map(E=>E.id===h?{...E,is_starred:p}:E))};v.useEffect(()=>{const h=p=>{var E;const j=(E=p.target.tagName)==null?void 0:E.toLowerCase();if(!(j==="input"||j==="textarea"||j==="select"||p.target.isContentEditable)){if(T){if(p.key==="Escape"){p.preventDefault(),B(null);return}if(p.key==="j"||p.key==="ArrowDown"){p.preventDefault();const A=c.findIndex(z=>z.id===T);A!==-1&&A<c.length-1&&B(c[A+1].id);return}if(p.key==="k"||p.key==="ArrowUp"){p.preventDefault();const A=c.findIndex(z=>z.id===T);A>0&&B(c[A-1].id);return}if(p.key==="r"||p.key==="R"){p.preventDefault(),window.dispatchEvent(new CustomEvent("mailpulse:reply-shortcut",{detail:{emailId:T}}));return}if(p.key==="e"||p.key==="E"){p.preventDefault(),n(A=>A.map(z=>z.id===T?{...z,is_read:!z.is_read}:z));return}}if(!T){if(p.key==="j"||p.key==="ArrowDown"){if(p.preventDefault(),!c.length)return;const A=c.findIndex(z=>z.id===D);A===-1||A>=c.length-1?ne(c[0].id):ne(c[A+1].id);return}if(p.key==="k"||p.key==="ArrowUp"){if(p.preventDefault(),!c.length)return;const A=c.findIndex(z=>z.id===D);A>0?ne(c[A-1].id):ne(c[c.length-1].id);return}if(p.key==="Enter"){p.preventDefault(),D&&B(D);return}if(p.key==="e"||p.key==="E"){p.preventDefault(),D&&n(A=>A.map(z=>z.id===D?{...z,is_read:!z.is_read}:z));return}if(p.key==="r"||p.key==="R"){p.preventDefault(),y(!0);return}}}};return window.addEventListener("keydown",h),()=>window.removeEventListener("keydown",h)},[T,D,c]);const le=[{id:"all",label:"Tất cả thư",icon:no},{id:"unread",label:"Chưa đọc",icon:oo},{id:"starred",label:"Có gắn sao",icon:or},{id:"attachment",label:"Có tệp đính kèm",icon:ir}],it=tn.find(h=>h.id===_),Tt=_?it?it.label:_:M==="unread"?"Thư chưa đọc":M==="starred"?"Thư gắn sao":M==="attachment"?"Thư có tệp đính kèm":"Hộp thư đến";return T?t.jsxs("div",{className:"inbox-reading-page-wrapper",children:[t.jsx(yi,{messageId:T,accounts:x,onClose:()=>B(null),onEmailUpdated:()=>he()}),t.jsx("style",{children:`
          .inbox-reading-page-wrapper {
            width: 100%;
            height: 100%;
            display: flex;
            flex-direction: column;
            overflow: hidden;
            background-color: var(--bg-surface);
          }
        `})]}):t.jsxs("div",{className:"inbox-feed-page-wrapper",children:[se&&t.jsxs("div",{className:`inbox-toast inbox-toast--${se.type}`,children:[t.jsx("span",{children:se.message}),t.jsx("button",{type:"button",onClick:()=>de(null),className:"inbox-toast-close",children:"✕"})]}),t.jsxs("div",{className:"inbox-top-card",children:[t.jsxs("div",{className:"inbox-title-row",children:[t.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap"},children:[t.jsx("h1",{className:"inbox-main-title",children:Tt}),t.jsxs("span",{className:"inbox-count-pill",children:[F," thư"]}),_&&t.jsxs("button",{type:"button",onClick:()=>S(null),className:"inbox-clear-cat-btn",title:"Bỏ lọc danh mục",children:[t.jsx(yt,{size:12}),t.jsx("span",{children:"Xóa lọc"})]})]}),t.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"8px"},children:[t.jsxs("button",{type:"button",onClick:_e,disabled:Ne,className:"inbox-sync-btn",title:"Đồng bộ ngay với Google Workspace",children:[t.jsx(er,{size:13,style:{animation:Ne?"spin 1s linear infinite":"none"}}),t.jsx("span",{children:Ne?"Đang đồng bộ...":"Đồng bộ"})]}),t.jsxs("button",{type:"button",onClick:()=>y(!0),className:"inbox-compose-btn",children:[t.jsx(rn,{size:14,strokeWidth:2.4}),t.jsx("span",{children:"Soạn thư"})]})]})]}),t.jsxs("div",{className:"inbox-filter-search-row",children:[t.jsx("div",{className:"inbox-status-tabs",children:le.map(h=>{const p=M===h.id,j=h.icon;return t.jsxs("button",{type:"button",onClick:()=>{X(h.id),ce(1)},className:`inbox-tab-btn ${p?"inbox-tab-btn--active":""}`,children:[t.jsx(j,{size:13}),t.jsx("span",{children:h.label})]},h.id)})}),t.jsxs("div",{className:"inbox-search-box",children:[t.jsx(io,{size:14,color:"var(--text-dim)"}),t.jsx("input",{type:"text",placeholder:"Tìm theo người gửi, tiêu đề... (⌘K)",value:Y,onChange:h=>V(h.target.value),className:"inbox-search-input"}),Y&&t.jsx("button",{type:"button",onClick:()=>V(""),className:"inbox-clear-search-btn",children:t.jsx(yt,{size:12})})]})]}),t.jsxs("div",{className:"inbox-ai-chips-scroll",children:[t.jsxs("span",{className:"inbox-ai-chips-label",children:[t.jsx(Ie,{size:12,color:"var(--accent-primary)"}),t.jsx("span",{children:"PHÂN LOẠI AI:"})]}),t.jsx("button",{type:"button",onClick:()=>S(null),className:`inbox-cat-chip ${_?"":"inbox-cat-chip--active"}`,children:"Tất cả"}),tn.map(h=>{var A;const p=_===h.id,j=h.icon,E=((A=re==null?void 0:re.category_breakdown)==null?void 0:A[h.id])||0;return t.jsxs("button",{type:"button",onClick:()=>S(h.id),className:`inbox-cat-chip ${p?"inbox-cat-chip--active":""}`,style:{borderColor:p?h.color:void 0,color:p?h.color:void 0,backgroundColor:p?`${h.color}15`:void 0},children:[t.jsx(j,{size:12,color:p?h.color:"inherit"}),t.jsx("span",{children:h.label}),E>0&&t.jsx("span",{className:"inbox-cat-chip-count",children:E})]},h.id)})]})]}),t.jsx("div",{className:"inbox-list-card",children:t.jsx(So,{emails:c,selectedEmailId:T,focusedEmailId:D,isLoading:Ue,page:ie,pageSize:C,total:F,onPageChange:h=>ce(h),onSelectEmail:B,onToggleStar:Ae})}),t.jsxs("div",{className:"inbox-keyboard-bar",children:[t.jsx("span",{children:"⌨️ Phím tắt:"}),t.jsxs("span",{children:[t.jsx("kbd",{className:"inbox-kbd",children:"↑"}),"/",t.jsx("kbd",{className:"inbox-kbd",children:"↓"})," hoặc ",t.jsx("kbd",{className:"inbox-kbd",children:"J"}),"/",t.jsx("kbd",{className:"inbox-kbd",children:"K"})," Chọn thư"]}),t.jsx("span",{className:"inbox-bar-dot",children:"•"}),t.jsxs("span",{children:[t.jsx("kbd",{className:"inbox-kbd",children:"Enter"})," Đọc thư"]}),t.jsx("span",{className:"inbox-bar-dot",children:"•"}),t.jsxs("span",{children:[t.jsx("kbd",{className:"inbox-kbd",children:"E"})," Đã đọc"]}),t.jsx("span",{className:"inbox-bar-dot",children:"•"}),t.jsxs("span",{children:[t.jsx("kbd",{className:"inbox-kbd",children:"R"})," Soạn thư"]})]}),f&&t.jsx("div",{className:"inbox-compose-backdrop",children:t.jsxs("div",{className:"inbox-compose-modal",children:[t.jsxs("div",{className:"inbox-compose-header",children:[t.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"8px"},children:[t.jsx(Ie,{size:16,color:"var(--accent-primary)"}),t.jsx("span",{style:{fontSize:"14px",fontWeight:600,color:"var(--text-primary)"},children:"Soạn email mới với Trợ lý AI"})]}),t.jsx("button",{type:"button",onClick:()=>y(!1),className:"inbox-compose-close-btn",children:t.jsx(yt,{size:16})})]}),t.jsx(nn,{isInline:!0,accounts:x,onDiscard:()=>y(!1),onSent:()=>{y(!1),he()}})]})}),t.jsx("style",{children:`
        .inbox-feed-page-wrapper {
          display: flex;
          flex-direction: column;
          gap: 12px;
          padding: 16px 24px;
          max-width: 1280px;
          margin: 0 auto;
          width: 100%;
          height: 100%;
          box-sizing: border-box;
          overflow: hidden;
        }

        .inbox-toast {
          position: fixed;
          top: 60px;
          right: 24px;
          z-index: 1000;
          padding: 8px 14px;
          border-radius: 8px;
          font-size: 12.5px;
          font-weight: 500;
          display: flex;
          align-items: center;
          gap: 10px;
          box-shadow: var(--shadow-md);
        }
        .inbox-toast--success {
          background-color: var(--success-bg);
          color: var(--success);
          border: 1px solid var(--success-border);
        }
        .inbox-toast--danger {
          background-color: var(--danger-bg);
          color: var(--danger);
          border: 1px solid var(--danger-border);
        }
        .inbox-toast-close {
          background: transparent;
          border: none;
          color: inherit;
          cursor: pointer;
          padding: 0;
          font-size: 12px;
        }

        /* Top card */
        .inbox-top-card {
          background-color: var(--bg-surface);
          border: 1px solid var(--border-subtle);
          border-radius: 12px;
          padding: 12px 16px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
          flex-shrink: 0;
        }

        .inbox-title-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
        }

        .inbox-main-title {
          font-size: 17px;
          font-weight: 700;
          color: var(--text-primary);
          margin: 0;
          letter-spacing: -0.01em;
        }

        .inbox-count-pill {
          font-size: 11.5px;
          font-weight: 600;
          padding: 2px 8px;
          border-radius: 999px;
          background-color: var(--bg-surface-subtle);
          color: var(--text-muted);
          border: 1px solid var(--border-subtle);
        }

        .inbox-clear-cat-btn {
          background-color: var(--accent-subtle);
          color: var(--accent-primary);
          border: 1px solid var(--accent-glow);
          border-radius: 6px;
          padding: 2px 8px;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }

        .inbox-sync-btn {
          padding: 6px 12px;
          border-radius: 8px;
          border: 1px solid var(--border-subtle);
          background-color: var(--bg-surface);
          color: var(--text-secondary);
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 6px;
          transition: all 0.12s ease;
        }
        .inbox-sync-btn:hover:not(:disabled) {
          background-color: var(--bg-surface-hover);
          border-color: var(--border-strong);
        }

        .inbox-compose-btn {
          padding: 6px 14px;
          border-radius: 8px;
          border: none;
          background-color: var(--accent-primary);
          color: #ffffff;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 6px;
          transition: background 0.12s ease;
        }
        .inbox-compose-btn:hover {
          background-color: var(--accent-hover);
        }

        .inbox-filter-search-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }

        .inbox-status-tabs {
          display: flex;
          align-items: center;
          gap: 4px;
          overflow-x: auto;
        }

        .inbox-tab-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 12px;
          border-radius: 8px;
          border: 1px solid transparent;
          background: transparent;
          color: var(--text-secondary);
          font-size: 12.5px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.12s ease;
          white-space: nowrap;
        }
        .inbox-tab-btn:hover {
          background-color: var(--bg-surface-hover);
          color: var(--text-primary);
        }
        .inbox-tab-btn--active {
          background-color: var(--accent-subtle) !important;
          color: var(--accent-primary) !important;
          font-weight: 600;
          border-color: var(--accent-glow) !important;
        }

        .inbox-search-box {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 5px 10px;
          border-radius: 8px;
          background-color: var(--bg-surface-subtle);
          border: 1px solid var(--border-subtle);
          width: 260px;
          transition: all 0.15s ease;
        }
        .inbox-search-box:focus-within {
          background-color: var(--bg-surface);
          border-color: var(--accent-primary);
          box-shadow: 0 0 0 2px var(--accent-glow);
          width: 300px;
        }

        .inbox-search-input {
          flex: 1;
          border: none;
          background: transparent;
          outline: none;
          font-size: 12px;
          color: var(--text-primary);
        }

        .inbox-clear-search-btn {
          background: transparent;
          border: none;
          color: var(--text-dim);
          cursor: pointer;
          padding: 0;
          display: flex;
          align-items: center;
        }

        /* Category Chips Horizontal Bar */
        .inbox-ai-chips-scroll {
          display: flex;
          align-items: center;
          gap: 6px;
          overflow-x: auto;
          padding-top: 4px;
          border-top: 1px solid var(--border-subtle);
        }

        .inbox-ai-chips-label {
          font-size: 11px;
          font-weight: 700;
          color: var(--text-dim);
          letter-spacing: 0.04em;
          display: flex;
          align-items: center;
          gap: 5px;
          flex-shrink: 0;
          margin-right: 2px;
        }

        .inbox-cat-chip {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 3px 9px;
          border-radius: 6px;
          border: 1px solid var(--border-subtle);
          background-color: var(--bg-surface);
          color: var(--text-secondary);
          font-size: 11.5px;
          font-weight: 500;
          cursor: pointer;
          white-space: nowrap;
          transition: all 0.12s ease;
        }
        .inbox-cat-chip:hover {
          background-color: var(--bg-surface-hover);
          color: var(--text-primary);
        }
        .inbox-cat-chip--active {
          border-color: var(--accent-primary) !important;
          background-color: var(--accent-subtle) !important;
          color: var(--accent-primary) !important;
          font-weight: 600;
        }

        .inbox-cat-chip-count {
          font-size: 10px;
          font-weight: 700;
          padding: 0 5px;
          border-radius: 999px;
          background: rgba(0, 0, 0, 0.08);
        }

        /* List container card */
        .inbox-list-card {
          flex: 1;
          background-color: var(--bg-surface);
          border: 1px solid var(--border-subtle);
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
          display: flex;
          flex-direction: column;
          min-height: 0;
        }

        /* Bottom keyboard helper */
        .inbox-keyboard-bar {
          display: flex;
          align-items: center;
          justifyContent: center;
          gap: 8px;
          padding: 6px 14px;
          background-color: var(--bg-surface);
          border: 1px solid var(--border-subtle);
          border-radius: 8px;
          font-size: 11.5px;
          color: var(--text-muted);
          flex-shrink: 0;
        }

        .inbox-kbd {
          padding: 1px 5px;
          border-radius: 4px;
          background-color: var(--bg-surface-subtle);
          border: 1px solid var(--border-subtle);
          font-size: 10.5px;
          font-family: monospace;
          color: var(--text-secondary);
        }

        .inbox-bar-dot {
          color: var(--border-strong);
        }

        /* Compose modal */
        .inbox-compose-backdrop {
          position: fixed;
          inset: 0;
          z-index: 1000;
          background-color: rgba(15, 23, 42, 0.55);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
        }

        .inbox-compose-modal {
          width: 100%;
          max-width: 780px;
          max-height: 90vh;
          overflow-y: auto;
          border-radius: 12px;
          background-color: var(--bg-surface);
          border: 1px solid var(--border-subtle);
          box-shadow: var(--shadow-xl);
          display: flex;
          flex-direction: column;
        }

        .inbox-compose-header {
          padding: 12px 18px;
          border-bottom: 1px solid var(--border-subtle);
          display: flex;
          align-items: center;
          justify-content: space-between;
          background-color: var(--bg-surface-elevated);
        }

        .inbox-compose-close-btn {
          background: transparent;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          display: flex;
          align-items: center;
        }

        @media (max-width: 768px) {
          .inbox-feed-page-wrapper {
            padding: 10px;
            gap: 8px;
          }
          .inbox-search-box {
            width: 100%;
          }
          .inbox-search-box:focus-within {
            width: 100%;
          }
          .inbox-keyboard-bar {
            display: none;
          }
        }
      `})]})}export{Ni as default};
