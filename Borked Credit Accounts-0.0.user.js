// ==UserScript==
// @name         Borked Credit Accounts
// @match        https://*.merchantos.com/*
// @grant        none
// ==/UserScript==
(function(){
  const q=s=>document.querySelector(s), qa=s=>Array.from(document.querySelectorAll(s));
  const gp=k=>new URL(location.href).searchParams.get(k)||'';
  const onAcct=()=>gp('name')==='customer.views.customer'&&gp('form_name')==='view'&&gp('tab')==='account'&&!!gp('id');
  const acctId=()=>{const e=q('#help_account_id var')||q('#help_account_id');return (e&&e.textContent.match(/\d+/)||[])[0]||''};
  const api=(a,s)=>`https://${location.host}/API/Account/${a}/DisplayTemplate/Sale/${s}.json`;
  async function go(){
    if(!onAcct()) return;
    const panel=q('#credit_account_listings_activity_view'); if(!panel) return;
    const aId=acctId(); if(!aId) return;
    const bal=(q('#accountActivityTotalValue')?.textContent||'').trim().replace(/\s+/g,' ')||'—';
    qa('a[href*="name=transaction.views.transaction"][href*="form_name=view"]',panel).forEach(link=>{
      if(link.dataset.jb) return; link.dataset.jb=1;
      const b=document.createElement('button'); b.textContent='JSON'; b.style='margin-left:6px;font-size:11px';
      b.onclick=async()=>{
        const tr=link.closest('tr'); if(!tr) return;
        const n=tr.nextElementSibling;
        if(n&&n.classList.contains('peek')){ n.style.display=n.style.display?'':'none'; return; }
        let sid=''; try{ sid=new URL(link.href,location.href).searchParams.get('id')||''; }catch{}
        if(!sid) sid=(link.textContent||'').match(/\d+/)?.[0]||'';
        if(!sid) return;
        const row=document.createElement('tr'); row.className='peek';
        const td=document.createElement('td'); td.colSpan=tr.children.length||3; td.textContent='Loading…';
        row.appendChild(td); tr.parentNode.insertBefore(row,tr.nextSibling);
        try{
          const r=await fetch(api(aId,sid),{credentials:'include',headers:{Accept:'application/json'}}); if(!r.ok) throw new Error(`HTTP ${r.status}`);
          const d=await r.json(), s=d.Sale||{}, c=s.Customer||{};
          const name=[(c.firstName||'').trim(),(c.lastName||'').trim()].filter(Boolean).join(' ')||'(none)';
          const cid=c.customerID||s.customerID||'—';
          const crid=(c.CreditAccount&&c.CreditAccount.creditAccountID)||(s.CreditAccount&&s.CreditAccount.creditAccountID)||'—';
          const msg=`Hi team, another issue regarding an account balance discrepancy for RAD ID: ${aId}
Customer: ${name}
customerID: ${cid}
creditAccountID: ${crid}
balance: ${bal}`;
          const slack='https://grid-lightspeedhq.enterprise.slack.com/archives/C08D181L70S/p1762444727400379';
          td.innerHTML=`<div><b>Customer name:</b> ${name}</div>
<div><b>Customer ID:</b> ${cid}</div>
<div><b>Credit Account ID:</b> ${crid}</div>
<div style="margin-top:8px;"><button id="cp${sid}" style="font-size:11px">Copy + Open Slack</button><span id="st${sid}" style="margin-left:6px;font-size:11px;color:#555"></span></div>`;
          td.querySelector('#cp'+sid).onclick=async()=>{
            try{ await navigator.clipboard.writeText(msg); td.querySelector('#st'+sid).textContent='Copied! Opening Slack…'; }
            catch{ td.querySelector('#st'+sid).textContent='Copy failed, opening Slack…'; }
            window.open(slack,'_blank','noopener'); setTimeout(()=>td.querySelector('#st'+sid).textContent='',2000);
          };
        }catch(e){ td.textContent=e.message||String(e); }
      };
      link.after(b);
    });
  }
  document.addEventListener('DOMContentLoaded',go);
  const p=history.pushState; history.pushState=function(){const r=p.apply(this,arguments); setTimeout(go,100); return r;};
  addEventListener('popstate',()=>setTimeout(go,100));
  new MutationObserver(()=>go()).observe(document.documentElement,{childList:true,subtree:true});
})();
