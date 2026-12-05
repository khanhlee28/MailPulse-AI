import{c,s}from"./index-B6Y3VLnm.js";/**
 * @license lucide-react v0.363.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const r=c("ChevronRight",[["path",{d:"m9 18 6-6-6-6",key:"mthhwq"}]]);/**
 * @license lucide-react v0.363.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const i=c("CircleCheck",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"m9 12 2 2 4-4",key:"dzmm74"}]]);/**
 * @license lucide-react v0.363.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const h=c("RotateCw",[["path",{d:"M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8",key:"1p45f6"}],["path",{d:"M21 3v5h-5",key:"1q7to0"}]]),l={async getEmails(e={}){const a={};return Object.keys(e).forEach(t=>{e[t]!==void 0&&e[t]!==null&&e[t]!==""&&(a[t]=e[t])}),(await s.get("/emails",{params:a})).data},async getEmailDetail(e){return(await s.get(`/emails/${e}`)).data},async getThreadDetail(e){return(await s.get(`/threads/${e}`)).data}};export{r as C,h as R,i as a,l as e};
