"use strict";
const $=id=>typeof document!=="undefined"?document.getElementById(id):null;
const CACHE_KEY="solpocket.cache.v1",WATCH_KEY="solpocket.watch.v1",ALERT_KEY="solpocket.alerts.v1",KEY_KEY="solpocket.demokey.v1";
const DEMO=[
 {id:"solana",symbol:"sol",name:"Solana",image:"",current_price:212.4,price_change_percentage_24h:3.2,market_cap:1.1e11},
 {id:"jupiter-exchange-solana",symbol:"jup",name:"Jupiter",image:"",current_price:0.82,price_change_percentage_24h:-1.4,market_cap:2.6e9},
 {id:"bonk",symbol:"bonk",name:"Bonk",image:"",current_price:0.000031,price_change_percentage_24h:8.7,market_cap:2.4e9},
 {id:"raydium",symbol:"ray",name:"Raydium",image:"",current_price:2.41,price_change_percentage_24h:1.1,market_cap:7.8e8},
 {id:"pyth-network",symbol:"pyth",name:"Pyth Network",image:"",current_price:0.16,price_change_percentage_24h:-3.9,market_cap:8.5e8},
 {id:"jito-governance-token",symbol:"jto",name:"Jito",image:"",current_price:2.05,price_change_percentage_24h:5.4,market_cap:6.9e8}];
let coins=[],mode="demo";
function fmtPrice(p){if(p==null||!isFinite(p))return"—";if(p>=100)return"$"+p.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});if(p>=1)return"$"+p.toFixed(2);if(p>=0.01)return"$"+p.toFixed(4);return"$"+p.toPrecision(3)}
function fmtPct(v){return (v>=0?"▲ +":"▼ ")+Number(v||0).toFixed(1)+"%"}
function glanceText(list,isDemo){if(!list.length)return"No prices yet.";const sol=list.find(c=>c.id==="solana")||list[0];const sorted=[...list].sort((a,b)=>(b.price_change_percentage_24h||0)-(a.price_change_percentage_24h||0));const top=sorted[0],bot=sorted[sorted.length-1];return `${isDemo?"(Demo data) ":""}SOL is ${fmtPrice(sol.current_price)} (${fmtPct(sol.price_change_percentage_24h)} today). ${top.name} is having the best day (${fmtPct(top.price_change_percentage_24h)}), while ${bot.name} is the softest (${fmtPct(bot.price_change_percentage_24h)}). That's your minute — pocket the rest of the day.`}
function dcaPlan(amount,perYear,months,price){const periods=Math.max(1,Math.round(perYear*months/12));const total=amount*periods;const tokens=price>0?total/price:0;return{periods,total,tokens,scenarios:[-0.2,0,0.5].map(r=>({change:r,value:tokens*price*(1+r)}))}}
function alertHit(alert,price){return alert.dir==="above"?price>=alert.price:price<=alert.price}
function isSolanaAddress(a){return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test((a||"").trim())}
function loadJSON(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch(e){return f}}
function saveJSON(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
async function fetchCoins(force){
 const cached=loadJSON(CACHE_KEY,null);
 if(!force&&cached&&Date.now()-cached.at<5*60*1000){coins=cached.data;mode="cached";render();return}
 try{
  const headers={};const key=localStorage.getItem(KEY_KEY);if(key)headers["x-cg-demo-api-key"]=key;
  const r=await fetch("https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=30&page=1&price_change_percentage=24h",{headers});
  if(!r.ok)throw new Error("HTTP "+r.status);
  const data=await r.json();if(!Array.isArray(data)||!data.length)throw new Error("empty");
  coins=data;mode="live";saveJSON(CACHE_KEY,{at:Date.now(),data});
 }catch(e){
  if(cached&&cached.data&&cached.data.length){coins=cached.data;mode="cached"}
  else{coins=DEMO;mode="demo"}
 }
 render();
}
function coinCard(c,watch){
 const starred=watch.includes(c.id);
 return `<div class="coin">${c.image?`<img src="${c.image}" alt="">`:`<span style="font-size:28px">🪙</span>`}
 <div class="nm"><b>${c.name}</b><span class="sym">${c.symbol}</span></div>
 <div class="pr"><b>${fmtPrice(c.current_price)}</b><br><span class="${(c.price_change_percentage_24h||0)>=0?"up":"down"}">${fmtPct(c.price_change_percentage_24h)}</span></div>
 <button class="star" data-star="${c.id}" aria-label="Save ${c.name}">${starred?"★":"☆"}</button></div>`;
}
function render(){
 const badge=$("dataBadge");if(!badge)return;
 badge.textContent=mode==="live"?"● Live prices · Data by Coingecko API":mode==="cached"?"◐ Saved prices (under 5 min old) · Data by Coingecko API":"○ Demo data — live prices unavailable right now";
 $("glance").textContent=glanceText(coins,mode==="demo");
 const q=($("search").value||"").toLowerCase();
 const watch=loadJSON(WATCH_KEY,[]);
 const shown=coins.filter(c=>!q||c.name.toLowerCase().includes(q)||c.symbol.toLowerCase().includes(q)).slice(0,12);
 $("coins").innerHTML=shown.map(c=>coinCard(c,watch)).join("")||`<p class="fine">No coin matches “${q}”.</p>`;
 const saved=coins.filter(c=>watch.includes(c.id));
 $("watchlist").innerHTML=saved.length?saved.map(c=>coinCard(c,watch)).join(""):`<p class="fine">Nothing saved yet — star a coin above.</p>`;
 for(const sel of["dcaCoin","alertCoin"]){const el=$(sel);const cur=el.value;el.innerHTML=coins.map(c=>`<option value="${c.id}">${c.name} (${c.symbol.toUpperCase()})</option>`).join("");if(cur)el.value=cur}
 document.querySelectorAll("[data-star]").forEach(b=>b.onclick=()=>{let w=loadJSON(WATCH_KEY,[]);w=w.includes(b.dataset.star)?w.filter(x=>x!==b.dataset.star):[...w,b.dataset.star];saveJSON(WATCH_KEY,w);render()});
 renderDca();renderAlerts();drawCard();
}
function selected(id){return coins.find(c=>c.id===$(id).value)||coins[0]}
function renderDca(){const c=selected("dcaCoin");if(!c)return;const amount=+($("dcaAmount").value||0),perYear=+$("dcaFreq").value,months=+($("dcaMonths").value||0);
 const p=dcaPlan(amount,perYear,months,c.current_price);
 $("dcaOut").innerHTML=`You'd set aside <b>$${p.total.toLocaleString()}</b> over <b>${p.periods} payments</b>. At today's ${c.symbol.toUpperCase()} price (${fmtPrice(c.current_price)}) that's about <b>${p.tokens.toLocaleString(undefined,{maximumFractionDigits:4})} ${c.symbol.toUpperCase()}</b>.<br>`+
 p.scenarios.map(s=>`If the price ends ${s.change===0?"unchanged":(s.change>0?"up ":"down ")+Math.abs(s.change*100)+"%"}: worth about <b>$${s.value.toLocaleString(undefined,{maximumFractionDigits:0})}</b>`).join(" · ")+
 `<br><span class="fine">Sketch only — real prices move, and this isn't financial advice.</span>`}
function renderAlerts(){const alerts=loadJSON(ALERT_KEY,[]);const el=$("alerts");
 el.innerHTML=alerts.length?alerts.map((a,i)=>{const c=coins.find(x=>x.id===a.id);const price=c?c.current_price:null;const hit=price!=null&&alertHit(a,price);
 return `<div class="alert ${hit?"hit":""}"><span>${hit?"🔔 It's time! ":""}${a.name} ${a.dir==="above"?"rises above":"falls below"} ${fmtPrice(a.price)}${price!=null?` · now ${fmtPrice(price)}`:""}</span><button data-del="${i}">✕</button></div>`}).join("")
 :`<p class="fine">No alerts yet.</p>`;
 el.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{const a=loadJSON(ALERT_KEY,[]);a.splice(+b.dataset.del,1);saveJSON(ALERT_KEY,a);renderAlerts()})}
async function rpc(method,params){const r=await fetch("https://api.mainnet-beta.solana.com",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params})});const j=await r.json();if(j.error)throw new Error(j.error.message||"RPC error");return j.result}
async function peekWallet(){const addr=$("wallet").value.trim();const out=$("walletOut");
 if(!isSolanaAddress(addr)){out.textContent="That doesn't look like a Solana address (32–44 base58 characters).";return}
 out.textContent="Peeking (read-only)…";
 try{
  const bal=await rpc("getBalance",[addr]);const sol=bal.value/1e9;
  const programs=["TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA","TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"];
  let tokens=[];
  for(const p of programs){try{const res=await rpc("getTokenAccountsByOwner",[addr,{programId:p},{encoding:"jsonParsed"}]);
   for(const a of res.value){const info=a.account.data.parsed.info;const amt=info.tokenAmount.uiAmount;if(amt>0)tokens.push({mint:info.mint,amount:amt})}}catch(e){}}
  tokens.sort((a,b)=>b.amount-a.amount);
  const solCoin=coins.find(c=>c.id==="solana");const usd=solCoin?sol*solCoin.current_price:null;
  out.innerHTML=`<b>${sol.toLocaleString(undefined,{maximumFractionDigits:6})} SOL</b>${usd!=null?` ≈ ${fmtPrice(usd)}`:""}<br>`+
   (tokens.length?`Plus ${tokens.length} token type(s). Biggest balances:<br>`+tokens.slice(0,5).map(t=>`• ${t.amount.toLocaleString(undefined,{maximumFractionDigits:4})} of <span class="sym">${t.mint.slice(0,4)}…${t.mint.slice(-4)}</span>`).join("<br>")
   :`No token balances found — a clean, simple wallet.`)+
   `<br><span class="fine">Read-only peek via Solana public RPC. Nothing was connected or signed.</span>`;
 }catch(e){out.textContent="Couldn't reach Solana RPC just now ("+e.message+"). Try again in a moment."}}
function drawCard(){const cv=$("shareCanvas");if(!cv||!coins.length)return;const x=cv.getContext("2d");
 const g=x.createLinearGradient(0,0,1080,1080);g.addColorStop(0,"#7c3aed");g.addColorStop(1,"#f59e0b");x.fillStyle=g;x.fillRect(0,0,1080,1080);
 x.fillStyle="#fff";x.font="900 64px system-ui";x.fillText("◉ SolPocket",70,130);
 x.font="700 44px system-ui";x.fillText("My Solana minute",70,210);
 const lines=wrapText(glanceText(coins,mode==="demo"),38);
 x.font="500 40px system-ui";lines.slice(0,9).forEach((l,i)=>x.fillText(l,70,320+i*58));
 x.font="700 34px system-ui";x.fillText(mode==="demo"?"Demo data · Data by Coingecko API":"Data by Coingecko API",70,990)}
function wrapText(t,n){const words=t.split(" ");const lines=[];let cur="";for(const w of words){if((cur+" "+w).trim().length>n){lines.push(cur.trim());cur=w}else cur+=" "+w}if(cur.trim())lines.push(cur.trim());return lines}
function init(){
 $("search").oninput=render;$("refresh").onclick=()=>fetchCoins(true);
 for(const id of["dcaCoin","dcaAmount","dcaFreq","dcaMonths"])$(id).oninput=renderDca;
 $("addAlert").onclick=()=>{const c=selected("alertCoin");const price=parseFloat($("alertPrice").value);if(!c||!(price>0)){$("alertPrice").focus();return}
  const a=loadJSON(ALERT_KEY,[]);a.push({id:c.id,name:c.name,dir:$("alertDir").value,price});saveJSON(ALERT_KEY,a);renderAlerts()};
 $("peek").onclick=peekWallet;
 $("makeCard").onclick=()=>{drawCard();$("shareMsg").textContent="Card ready — download it or copy the caption."};
 $("downloadCard").onclick=()=>{drawCard();const a=document.createElement("a");a.download="solpocket-card.png";a.href=$("shareCanvas").toDataURL("image/png");a.click()};
 $("copyCard").onclick=async()=>{const text=glanceText(coins,mode==="demo")+" — via SolPocket (Data by Coingecko API)";try{await navigator.clipboard.writeText(text);$("shareMsg").textContent="Caption copied."}catch(e){$("shareMsg").textContent=text}};
 $("demoKey").value=localStorage.getItem(KEY_KEY)||"";
 $("saveKey").onclick=()=>{const v=$("demoKey").value.trim();if(v)localStorage.setItem(KEY_KEY,v);else localStorage.removeItem(KEY_KEY);fetchCoins(true)};
 fetchCoins(false);
}
if(typeof document!=="undefined")document.addEventListener("DOMContentLoaded",init);
if(typeof module!=="undefined")module.exports={fmtPrice,fmtPct,glanceText,dcaPlan,alertHit,isSolanaAddress,wrapText,DEMO};
