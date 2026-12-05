import{c as U,u as re,a as oe,r as i,i as le,C as j,g as K,l as E,o as V,m as ce,n as de,j as e,M as Y,S as pe,I as xe,t as ge}from"./index-B6Y3VLnm.js";import{e as he,R as f,C as be,a as ue}from"./emailService-B42LJt-5.js";import{s as B}from"./syncService-VaGh3bGO.js";import{c as fe}from"./connectedAccountService-CbNIQ1zL.js";import{a as q}from"./actionService-4nPMMZeZ.js";import{d as G}from"./deadlineService-C94jL6IN.js";import{A as me}from"./arrow-right-B2Fik3Ua.js";/**
 * @license lucide-react v0.363.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ye=U("Activity",[["path",{d:"M22 12h-4l-3 9L9 3l-3 9H2",key:"d5dnw9"}]]);/**
 * @license lucide-react v0.363.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ve=U("ArrowUpRight",[["path",{d:"M7 7h10v10",key:"1tivn9"}],["path",{d:"M7 17 17 7",key:"1vkiza"}]]);function je(l,r=450){const[s,c]=i.useState(0);return i.useEffect(()=>{if(!l){c(0);return}let p=0;const b=l/(r/16),d=setInterval(()=>{p+=b,p>=l?(c(l),clearInterval(d)):c(Math.floor(p))},16);return()=>clearInterval(d)},[l,r]),s}function k({icon:l,label:r,value:s,subtitle:c,badgeClass:p,variant:b="neutral",isHot:d,onClick:m}){const u=je(typeof s=="number"?s:0);return e.jsxs("div",{onClick:m,className:`kpi-card ${d?`kpi-card--hot kpi-card--hot-${b}`:""}`,children:[e.jsxs("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between"},children:[e.jsxs("span",{className:`office-badge ${p}`,style:{gap:"8px",display:"inline-flex",alignItems:"center"},children:[e.jsx(l,{size:13,strokeWidth:2.4}),e.jsx("span",{children:r})]}),e.jsx(ve,{size:14,color:"var(--text-dim)",style:{opacity:.6}})]}),e.jsxs("div",{style:{marginTop:"6px"},children:[e.jsx("div",{style:{fontSize:"30px",fontWeight:800,color:"var(--text-primary)",lineHeight:1.1,letterSpacing:"-0.03em"},children:typeof s=="number"?u:s}),e.jsx("div",{style:{fontSize:"11.5px",color:"var(--text-muted)",marginTop:"3px",fontWeight:500},children:c})]})]})}function Ee(){const{user:l}=re(),r=oe(),[s,c]=i.useState(null),[p,b]=i.useState([]),[d,m]=i.useState([]),[u,_]=i.useState([]),[Q,X]=i.useState([]),[I,T]=i.useState(!0),[w,D]=i.useState(!1),[L,H]=i.useState(null),[F,J]=i.useState(new Date),[h,y]=i.useState("deadlines"),[R,v]=i.useState(new Set);i.useEffect(()=>{const a=setInterval(()=>J(new Date),6e4);return()=>clearInterval(a)},[]);const S=i.useCallback(async()=>{var a;T(!0);try{const[t,n,o,W,O]=await Promise.allSettled([le.getDashboardSummary(),he.getEmails({page:1,page_size:10}),fe.getAccounts(),q.getActions({status:"pending",limit:8}),G.getDeadlines({status:"upcoming",limit:8})]);t.status==="fulfilled"&&c(t.value),n.status==="fulfilled"&&b(((a=n.value)==null?void 0:a.items)||[]),o.status==="fulfilled"&&X(o.value||[]);const M=W.status==="fulfilled"?W.value||[]:[],ie=O.status==="fulfilled"?O.value||[]:[];m(M),_(ie),M.length===0?y("deadlines"):y("actions")}finally{T(!1)}},[]);i.useEffect(()=>{S()},[S]);const x=(a,t)=>{H({type:a,message:t}),setTimeout(()=>H(null),3500)},Z=async()=>{const a=Q.filter(t=>t.connection_status==="connected"&&t.sync_enabled);if(!a.length){x("warning","Chưa có tài khoản email kết nối. Hãy thêm tài khoản trong Cài đặt.");return}D(!0);try{let t=0;for(const n of a)try{const o=await B.incrementalSync(n.id);t+=o.synced_messages||0}catch{const o=await B.initialSync(n.id);t+=o.synced_messages||0}x("success",`Đồng bộ thành công! Đã cập nhật ${t} thư mới.`),await S()}catch{x("danger","Đồng bộ thất bại. Kiểm tra kết nối mạng.")}finally{D(!1)}},ee=async a=>{v(t=>new Set(t).add(`action-${a}`));try{await q.updateStatus(a,"completed"),m(t=>t.filter(n=>n.id!==a)),x("success","Đã đánh dấu hoàn thành việc cần làm!"),c(t=>t&&{...t,pending_actions:Math.max(0,(t.pending_actions||1)-1)})}catch{x("danger","Không thể cập nhật trạng thái việc cần làm.")}finally{v(t=>{const n=new Set(t);return n.delete(`action-${a}`),n})}},ae=async a=>{v(t=>new Set(t).add(`dl-${a}`));try{await G.updateStatus(a,"completed"),_(t=>t.filter(n=>n.id!==a)),x("success","Đã đánh dấu hoàn thành hạn chót!"),c(t=>t&&{...t,upcoming_deadlines:Math.max(0,(t.upcoming_deadlines||1)-1)})}catch{x("danger","Không thể cập nhật trạng thái hạn chót.")}finally{v(t=>{const n=new Set(t);return n.delete(`dl-${a}`),n})}},P=F.getHours(),te=P<12?"Chào buổi sáng":P<18?"Chào buổi chiều":"Chào buổi tối",ne=F.toLocaleDateString("vi-VN",{weekday:"long",day:"numeric",month:"long",year:"numeric"}),g=(s==null?void 0:s.category_breakdown)||{},C=(s==null?void 0:s.need_reply_count)??g.NEED_REPLY??0,z=g.APPROVAL??0,N=(s==null?void 0:s.upcoming_deadlines)??0,A=(s==null?void 0:s.pending_actions)??0,$=p.filter(a=>{const t=a.primary_category;return t==="NEED_REPLY"||t==="APPROVAL"||t==="DEADLINE"||t==="IMPORTANT"||!a.is_read}).slice(0,5),se=[{key:"DEADLINE",label:"Hạn chót & Deadline",count:g.DEADLINE||0,badgeClass:"office-badge-deadline",icon:j},{key:"APPROVAL",label:"Cần phê duyệt",count:g.APPROVAL||0,badgeClass:"office-badge-approval",icon:K},{key:"TASK",label:"Dự án & Báo cáo",count:g.TASK||0,badgeClass:"office-badge-task",icon:E},{key:"NEED_REPLY",label:"Cần phản hồi",count:C,badgeClass:"office-badge-reply",icon:V},{key:"MEETING",label:"Lịch họp",count:g.MEETING||0,badgeClass:"office-badge-meeting",icon:ce},{key:"NOTIFICATION",label:"Biên lai & Thông báo",count:g.NOTIFICATION||0,badgeClass:"office-badge-neutral",icon:de}];return e.jsxs("div",{className:"dashboard-content-wrapper",children:[L&&e.jsxs("div",{className:"dashboard-toast",children:[e.jsx(ye,{size:13}),L.message]}),e.jsxs("div",{className:"dashboard-row-1",children:[e.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap",minWidth:0},children:[e.jsxs("h1",{style:{fontSize:"16px",fontWeight:700,color:"var(--text-primary)",margin:0,letterSpacing:"-0.01em"},children:[te,", ",((l==null?void 0:l.full_name)||"Khánh").split(" ").pop()," 👋"]}),e.jsx("span",{className:"hide-on-mobile",style:{color:"var(--border-strong)",fontSize:"11px"},children:"•"}),e.jsxs("div",{style:{fontSize:"12.5px",color:"var(--text-secondary)",display:"flex",alignItems:"center",gap:"6px",flexWrap:"wrap"},children:[e.jsxs("span",{className:"hide-on-mobile",style:{textTransform:"capitalize",color:"var(--text-muted)"},children:[ne,":"]}),e.jsxs("span",{children:[e.jsx("strong",{children:A+N})," việc cần xử lý hôm nay"]}),e.jsx("span",{style:{color:"var(--border-strong)"},children:"•"}),e.jsxs("span",{children:[e.jsx("strong",{children:z})," thư chờ duyệt"]})]})]}),e.jsxs("button",{onClick:Z,disabled:w,className:"dashboard-sync-btn",children:[e.jsx(f,{size:13,style:{animation:w?"spin 1s linear infinite":"none"}}),e.jsx("span",{children:w?"Đang đồng bộ...":"Đồng bộ email"})]})]}),e.jsxs("div",{className:"dashboard-row-2",children:[e.jsx(k,{icon:V,label:"Cần phản hồi",value:C,subtitle:"Email đang chờ trả lời",badgeClass:"office-badge-reply",variant:"reply",isHot:C>0,onClick:()=>r("/inbox?category=NEED_REPLY")}),e.jsx(k,{icon:K,label:"Cần phê duyệt",value:z,subtitle:"Yêu cầu trình ký & duyệt",badgeClass:"office-badge-approval",variant:"approval",isHot:z>0,onClick:()=>r("/inbox?category=APPROVAL")}),e.jsx(k,{icon:j,label:"Deadline hôm nay",value:N,subtitle:"Hạn chót trong 7 ngày tới",badgeClass:"office-badge-deadline",variant:"deadline",isHot:N>0,onClick:()=>r("/deadlines")}),e.jsx(k,{icon:E,label:"Việc cần làm",value:A,subtitle:"Hành động được trích xuất",badgeClass:"office-badge-task",variant:"task",isHot:A>0,onClick:()=>r("/actions")})]}),e.jsxs("div",{className:"dashboard-row-3",children:[e.jsxs("div",{className:"dashboard-panel",children:[e.jsxs("div",{className:"dashboard-panel-header",children:[e.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"4px"},children:[e.jsxs("button",{type:"button",onClick:()=>y("actions"),className:`panel-tab-btn ${h==="actions"?"panel-tab-btn--active":""}`,children:[e.jsx(E,{size:13}),e.jsx("span",{children:"Việc cần làm"}),e.jsx("span",{className:`panel-tab-counter ${h==="actions"?"panel-tab-counter--active":""}`,children:d.length})]}),e.jsxs("button",{type:"button",onClick:()=>y("deadlines"),className:`panel-tab-btn ${h==="deadlines"?"panel-tab-btn--active":""}`,children:[e.jsx(j,{size:13}),e.jsx("span",{children:"Hạn chót sắp tới"}),e.jsx("span",{className:`panel-tab-counter ${h==="deadlines"?"panel-tab-counter--active":""}`,children:u.length})]})]}),e.jsxs("button",{type:"button",onClick:()=>r(h==="actions"?"/actions":"/deadlines"),className:"panel-view-all-btn",children:[e.jsx("span",{children:"Xem tất cả"}),e.jsx(be,{size:13})]})]}),e.jsx("div",{className:"dashboard-panel-body",children:I?e.jsxs("div",{style:{padding:"36px",textAlign:"center",color:"var(--text-muted)",fontSize:"12.5px"},children:[e.jsx(f,{size:16,style:{animation:"spin 1s linear infinite",margin:"0 auto 8px",display:"block"}}),"Đang tải dữ liệu công việc..."]}):h==="actions"?d.length===0?e.jsxs("div",{style:{padding:"36px 20px",textAlign:"center",color:"var(--text-muted)",fontSize:"13px",margin:"auto"},children:[e.jsx(ue,{size:30,color:"var(--success)",style:{margin:"0 auto 8px",display:"block",opacity:.85}}),e.jsx("strong",{children:"Tuyệt vời! Không còn việc tồn đọng."}),e.jsx("div",{style:{fontSize:"11.5px",color:"var(--text-dim)",marginTop:"2px"},children:"Tất cả hành động trích xuất từ email đã được hoàn tất."})]}):d.map(a=>{const t=R.has(`action-${a.id}`);return e.jsxs("div",{className:"task-item-row",children:[e.jsx("button",{type:"button",onClick:()=>ee(a.id),disabled:t,title:"Đánh dấu hoàn thành",className:"task-checkbox",children:t?e.jsx(f,{size:9,style:{animation:"spin 0.8s linear infinite"}}):null}),e.jsxs("div",{style:{flex:1,minWidth:0},children:[e.jsx("div",{style:{fontSize:"12.5px",fontWeight:600,color:"var(--text-primary)",lineHeight:1.35},children:a.title}),a.email_subject&&e.jsxs("div",{onClick:()=>r(`/inbox?selected=${a.email_message_id}`),className:"task-source-link",children:[e.jsx(Y,{size:10}),e.jsx("span",{children:a.email_subject})]})]}),a.assignee&&e.jsx("span",{className:"office-badge office-badge-neutral",style:{fontSize:"10px"},children:a.assignee})]},a.id)}):u.length===0?e.jsxs("div",{style:{padding:"36px 20px",textAlign:"center",color:"var(--text-muted)",fontSize:"13px",margin:"auto"},children:[e.jsx(j,{size:30,color:"var(--info)",style:{margin:"0 auto 8px",display:"block",opacity:.85}}),e.jsx("strong",{children:"Không có hạn chót nào trong tuần này."}),e.jsx("div",{style:{fontSize:"11.5px",color:"var(--text-dim)",marginTop:"2px"},children:"Mọi deadline quan trọng đã được xử lý xong."})]}):u.map(a=>{const t=R.has(`dl-${a.id}`);return e.jsxs("div",{className:"task-item-row",children:[e.jsx("button",{type:"button",onClick:()=>ae(a.id),disabled:t,title:"Đánh dấu hoàn thành deadline",className:"task-checkbox",children:t?e.jsx(f,{size:9,style:{animation:"spin 0.8s linear infinite"}}):null}),e.jsxs("div",{style:{flex:1,minWidth:0},children:[e.jsx("div",{style:{fontSize:"12.5px",fontWeight:600,color:"var(--text-primary)",lineHeight:1.35},children:a.raw_deadline_text}),a.email_subject&&e.jsxs("div",{onClick:()=>r(`/inbox?selected=${a.email_message_id}`),className:"task-source-link",children:[e.jsx(Y,{size:10}),e.jsx("span",{children:a.email_subject})]})]}),a.due_date&&new Date(a.due_date)<new Date?e.jsx("span",{className:"office-badge",style:{fontSize:"10px",background:"var(--badge-deadline-bg)",color:"var(--badge-deadline-text)",border:"1px solid var(--badge-deadline-border)",fontWeight:700},children:"Quá hạn"}):e.jsx("span",{className:"office-badge office-badge-deadline",style:{fontSize:"10px"},children:"Sắp đến hạn"})]},a.id)})})]}),e.jsxs("div",{className:"dashboard-panel",children:[e.jsxs("div",{className:"dashboard-panel-header",children:[e.jsxs("div",{style:{fontSize:"13px",fontWeight:700,color:"var(--text-primary)",display:"flex",alignItems:"center",gap:"6px"},children:[e.jsx(pe,{size:14,color:"var(--accent-primary)"}),e.jsx("span",{children:"Email cần xử lý ngay"})]}),e.jsx("button",{type:"button",onClick:()=>r("/inbox"),className:"panel-view-all-btn",style:{marginLeft:"auto"},children:e.jsx("span",{children:"Hộp thư →"})})]}),e.jsx("div",{className:"dashboard-panel-body",children:I?e.jsxs("div",{style:{padding:"36px",textAlign:"center",color:"var(--text-muted)",fontSize:"12.5px"},children:[e.jsx(f,{size:16,style:{animation:"spin 1s linear infinite",margin:"0 auto 8px",display:"block"}}),"Đang quét email ưu tiên..."]}):$.length===0?e.jsxs("div",{style:{padding:"36px 20px",textAlign:"center",color:"var(--text-muted)",fontSize:"13px",margin:"auto"},children:[e.jsx(xe,{size:30,style:{margin:"0 auto 8px",display:"block",opacity:.35}}),e.jsx("strong",{children:"Không có thư chờ xử lý gấp."}),e.jsx("div",{style:{fontSize:"11.5px",color:"var(--text-dim)",marginTop:"2px"},children:"Hộp thư của bạn đã được dọn dẹp sạch sẽ."})]}):$.map(a=>{const t=a.primary_category;let n="office-badge-neutral",o="Thông báo";return t==="NEED_REPLY"?(n="office-badge-reply",o="Cần phản hồi"):t==="APPROVAL"?(n="office-badge-approval",o="Chờ duyệt"):t==="DEADLINE"?(n="office-badge-deadline",o="Hạn chót"):t==="TASK"&&(n="office-badge-task",o="Công việc"),e.jsxs("div",{onClick:()=>r(`/inbox?selected=${a.id}`),className:"urgent-email-row",children:[e.jsxs("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"8px"},children:[e.jsx("span",{style:{fontSize:"12px",fontWeight:600,color:"var(--text-primary)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},children:a.sender_name||a.sender_email}),e.jsx("span",{className:`office-badge ${n}`,style:{fontSize:"9.5px"},children:o})]}),e.jsx("div",{style:{fontSize:"12.5px",fontWeight:a.is_read?500:700,color:"var(--text-primary)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},children:a.subject||"(Không có tiêu đề)"}),e.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center"},children:[e.jsx("div",{style:{fontSize:"11px",color:"var(--text-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:"75%"},children:a.snippet?a.snippet.slice(0,50)+"...":""}),e.jsxs("span",{className:"urgent-reply-btn",children:[e.jsx("span",{children:"Trả lời"}),e.jsx(me,{size:10})]})]})]},a.id)})})]})]}),e.jsxs("div",{className:"dashboard-row-4",children:[e.jsxs("div",{style:{fontSize:"11px",fontWeight:700,color:"var(--text-dim)",letterSpacing:"0.04em",display:"flex",alignItems:"center",gap:"5px"},children:[e.jsx(ge,{size:12,color:"var(--accent-primary)"}),e.jsx("span",{children:"PHÂN LOẠI AI:"})]}),e.jsx("div",{className:"dashboard-chips-container",children:se.map(a=>{const t=a.icon;return e.jsxs("button",{type:"button",onClick:()=>r(`/inbox?category=${a.key}`),className:`dashboard-chip ${a.badgeClass}`,children:[e.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"6px"},children:[e.jsx(t,{size:12}),e.jsx("span",{children:a.label})]}),e.jsx("span",{className:"dashboard-chip-count",children:a.count})]},a.key)})})]}),e.jsx("style",{children:`
        .dashboard-content-wrapper {
          padding: 16px 24px;
          display: flex;
          flex-direction: column;
          gap: 14px;
          max-width: 1280px;
          margin: 0 auto;
          width: 100%;
          box-sizing: border-box;
        }

        .dashboard-toast {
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
          gap: 7px;
          background-color: var(--success-bg);
          color: var(--success);
          border: 1px solid var(--success-border);
          box-shadow: var(--shadow-md);
        }

        /* Hàng 1: Header bar */
        .dashboard-row-1 {
          background-color: var(--bg-surface);
          border-radius: 12px;
          border: 1px solid var(--border-subtle);
          padding: 12px 18px;
          display: flex;
          align-items: center;
          justifyContent: space-between;
          gap: 12px;
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
        }

        .dashboard-sync-btn {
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
        .dashboard-sync-btn:hover:not(:disabled) {
          background-color: var(--bg-surface-hover);
          border-color: var(--border-strong);
        }

        /* Hàng 2: 4 Thẻ KPI */
        .dashboard-row-2 {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 12px;
        }

        .kpi-card {
          background-color: var(--bg-surface);
          border-radius: 12px;
          border: 1px solid var(--border-subtle);
          padding: 14px 16px;
          display: flex;
          flex-direction: column;
          cursor: pointer;
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
          transition: all 0.15s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .kpi-card:hover {
          transform: translateY(-1.5px);
          border-color: var(--accent-primary);
          box-shadow: 0 4px 12px rgba(15, 23, 42, 0.06);
        }
        .kpi-card--hot {
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.06);
        }
        .kpi-card--hot-reply {
          border-color: var(--accent-border);
          background: linear-gradient(180deg, var(--accent-soft) 0%, var(--bg-surface) 100%);
        }
        .kpi-card--hot-approval {
          border-color: var(--warning-border);
          background: linear-gradient(180deg, #FFFDF7 0%, #FFFFFF 100%);
        }
        .kpi-card--hot-deadline {
          border-color: var(--danger-border);
          background: linear-gradient(180deg, #FFFBFB 0%, #FFFFFF 100%);
        }
        .kpi-card--hot-task {
          border-color: var(--accent-border);
          background: linear-gradient(180deg, var(--accent-soft) 0%, var(--bg-surface) 100%);
        }

        /* Hàng 3: 2 Cột Workspace */
        .dashboard-row-3 {
          display: grid;
          grid-template-columns: 1.15fr 0.85fr;
          gap: 14px;
          align-items: start;
        }

        .dashboard-panel {
          background-color: var(--bg-surface);
          border-radius: 14px;
          border: 1px solid var(--border-subtle);
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }

        .dashboard-panel-header {
          padding: 10px 16px;
          border-bottom: 1px solid var(--border-subtle);
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          box-sizing: border-box;
          background-color: var(--bg-surface);
        }

        .panel-tab-btn {
          padding: 5px 11px;
          border-radius: 6px;
          border: none;
          background: transparent;
          color: var(--text-muted);
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 5px;
          transition: all 0.12s ease;
        }
        .panel-tab-btn--active {
          background-color: var(--accent-subtle);
          color: var(--accent-primary);
        }

        .panel-tab-counter {
          font-size: 10.5px;
          padding: 1px 5px;
          border-radius: 999px;
          background-color: var(--border-default);
          color: var(--text-muted);
        }
        .panel-tab-counter--active {
          background-color: var(--accent-primary);
          color: #ffffff;
        }

        .panel-view-all-btn {
          background: none;
          border: none;
          color: var(--text-muted);
          font-size: 11.5px;
          font-weight: 500;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 2px;
        }
        .panel-view-all-btn:hover {
          color: var(--accent-primary);
        }

        .dashboard-panel-body {
          max-height: 380px;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
        }

        .task-item-row {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 10px 16px;
          border-bottom: 1px solid var(--border-subtle);
          transition: background 0.1s ease;
        }
        .task-item-row:hover {
          background-color: var(--bg-surface-hover);
        }

        .task-checkbox {
          margin-top: 2px;
          width: 16px;
          height: 16px;
          border-radius: 4px;
          border: 1.5px solid var(--border-strong);
          background-color: transparent;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          flex-shrink: 0;
          padding: 0;
          transition: all 0.15s ease;
        }
        .task-checkbox:hover {
          border-color: var(--success);
          background-color: var(--success-bg);
        }

        .task-source-link {
          font-size: 11px;
          color: var(--accent-primary);
          margin-top: 3px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 3px;
          font-weight: 500;
          max-width: 100%;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .urgent-email-row {
          padding: 10px 14px;
          border-bottom: 1px solid var(--border-subtle);
          cursor: pointer;
          transition: background 0.1s ease;
          display: flex;
          flex-direction: column;
          gap: 3px;
        }
        .urgent-email-row:hover {
          background-color: var(--bg-surface-hover);
        }

        .urgent-reply-btn {
          font-size: 11px;
          color: var(--accent-primary);
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          gap: 2px;
        }

        /* Hàng 4: Compact Chips */
        .dashboard-row-4 {
          background-color: var(--bg-surface);
          border-radius: 10px;
          border: 1px solid var(--border-subtle);
          padding: 8px 14px;
          display: flex;
          align-items: center;
          gap: 12px;
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
          flex-wrap: wrap;
        }

        .dashboard-chips-container {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
          flex: 1;
        }

        .dashboard-chip {
          padding: 4px 10px;
          border-radius: 6px;
          border: 1px solid transparent;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          transition: all 0.12s ease;
        }
        .dashboard-chip:hover {
          filter: brightness(0.96);
          transform: translateY(-1px);
        }

        .dashboard-chip-count {
          font-size: 10.5px;
          font-weight: 700;
          padding: 1px 6px;
          border-radius: 999px;
          background: rgba(0, 0, 0, 0.08);
          margin-left: 4px;
        }

        /* ── Responsive Mobile & Tablet ──────────────────────────────────── */
        @media (max-width: 1024px) {
          .dashboard-row-2 {
            grid-template-columns: repeat(2, 1fr);
          }
          .dashboard-row-3 {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 768px) {
          .dashboard-content-wrapper {
            padding: 10px 12px;
            gap: 10px;
          }
          .dashboard-row-1 {
            flex-direction: column;
            align-items: stretch;
            padding: 10px;
          }
          .dashboard-sync-btn {
            justify-content: center;
          }
          .dashboard-row-2 {
            grid-template-columns: repeat(2, 1fr);
            gap: 8px;
          }
          .dashboard-row-4 {
            flex-direction: column;
            align-items: flex-start;
          }
        }
      `})]})}export{Ee as default};
