// Neural-Net's own interface, not Core's app chrome. A quiet, dark instrument
// layer over an authored world: neutral glass, warm signal, one accent at a time.
export const HUD_STYLE = `
.nn{position:fixed;inset:0;z-index:30;pointer-events:none;color:#e8e8e7;color-scheme:dark;font:500 14px/1.42 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;-webkit-font-smoothing:antialiased;--ink:#111317;--cream:#e8e8e7;--red:#fa8c77;--gold:#e0b886;--muted:#a5a9b1;--signal:#88d8c7;--rule:rgba(220,230,244,.15);--surface:rgba(22,26,33,.92);--lift:rgba(255,255,255,.065);--mono:ui-monospace,SFMono-Regular,Consolas,monospace;--focus:#a9e7df;--r:16px;--safe:clamp(12px,2vw,28px)}
.nn *, .nn *::before,.nn *::after{box-sizing:border-box}
.nn [hidden]{display:none!important}
.nn button,.nn input,.nn select,.nn textarea{font:inherit;color:inherit;max-width:100%}
.nn button{pointer-events:auto;cursor:pointer;min-height:44px;min-width:44px;padding:9px 14px;text-align:left;border:1px solid var(--rule);border-radius:10px;background:var(--lift);color:var(--cream);transition:background .12s,border-color .12s,transform .08s;-webkit-tap-highlight-color:transparent;touch-action:manipulation;font-weight:560}
.nn button:hover:not(:disabled){background:rgba(255,255,255,.12);border-color:#d1e0e747}
.nn button:active:not(:disabled){transform:scale(.985)}
.nn button:disabled{opacity:.42;cursor:default}
.nn button:focus-visible,.nn input:focus-visible,.nn select:focus-visible,.nn textarea:focus-visible{outline:2px solid var(--focus);outline-offset:3px}
.nn button[aria-pressed=true]{background:#88d8c71e;color:#c6fff1;border-color:#88d8c778}
.nn :is(input:not([type=range]):not([type=checkbox]),select,textarea){pointer-events:auto;min-height:44px;border:1px solid var(--rule);background:#06090d75;color:var(--cream);padding:10px 12px;border-radius:9px;font-size:14px;font-weight:500;min-width:0}
.nn input::placeholder,.nn textarea::placeholder{color:#90949d}
.nn :is(input[type=checkbox],input[type=range]){accent-color:var(--signal)}
.nn input[type=checkbox]{width:18px;height:18px;flex:none}
.nn small{font-size:12px;color:var(--muted);line-height:1.45;font-weight:500}
.nn a{color:var(--signal)}
.nn kbd{font:600 11px var(--mono);color:#d2dddf}
.nn .nn-card{border-radius:var(--r);background:var(--surface);color:var(--cream);border:1px solid var(--rule);box-shadow:0 24px 100px #0009,0 1px 0 #ffffff08 inset;backdrop-filter:blur(20px) saturate(.9);-webkit-backdrop-filter:blur(20px) saturate(.9)}
.nn .go{background:#cddfdb;color:#10201d;border-color:#e0f6ee60;font-weight:650;padding:10px 18px}
.nn .go:hover:not(:disabled){background:#e2f4ee;color:#10201d}
.nn .go:disabled{background:#cddfdb}
.nn .nn-danger{border-color:#fa8c7759!important;color:#ffb4a5!important;background:rgba(250,140,119,.055)}
.nn-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.nn-forms,.nn-chips,.nn-kinds,.nn-tints{display:flex;flex-wrap:wrap;gap:8px}
.nn-chips,.nn-kinds{margin:8px 0 14px}
.nn-chips button,.nn-kinds button{font-size:13px;padding:7px 12px;border-radius:24px;min-height:44px}
.nn-kinds button{text-transform:capitalize}
.nn-tints button{padding:0;width:44px;height:44px;border-radius:50%;border:3px solid #10151d}
.nn-tints button[aria-pressed=true]{outline:2px solid var(--signal);outline-offset:2px}

/* Arrival: one panel and one live body. No poster covering the world. */
.nn-title{position:absolute;inset:0;pointer-events:none;display:grid;grid-template-columns:minmax(320px,410px) minmax(0,1fr);padding:var(--safe);gap:16px;overflow:hidden;background:linear-gradient(90deg,#02040b7d 0%,transparent 62%)}
.nn-gate{pointer-events:auto;align-self:start;max-height:100%;background:linear-gradient(145deg,rgba(16,20,27,.93),rgba(17,20,25,.80));border:1px solid #dfeaf023;border-radius:22px;padding:clamp(20px,2.4vw,32px);display:flex;flex-direction:column;gap:16px;overflow:auto;box-shadow:0 18px 65px #0007;backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);scrollbar-width:thin}
.nn-kicker{font:600 10px/1.4 var(--mono);letter-spacing:.17em;text-transform:uppercase;color:var(--gold);display:flex;align-items:center;gap:9px}
.nn-kicker::before{content:"";width:6px;height:6px;background:var(--gold);border-radius:50%;box-shadow:0 0 14px #e0b8868c}
.nn-title h1{margin:0;font-size:clamp(40px,4.4vw,60px);font-weight:650;line-height:.92;letter-spacing:-.085em;white-space:nowrap;color:#f4f3ef}
.nn-title h1 em{font-style:normal;color:#b7c3c5;margin-left:.09em;font-weight:400}
.nn-title .nn-intro{margin:0;max-width:39ch;font-size:14px;line-height:1.55;color:#bdc2c9}
.nn-log{list-style:none;margin:0;padding:9px 0;display:grid;gap:3px;font:500 11px/1.5 var(--mono);border-top:1px solid var(--rule);border-bottom:1px solid var(--rule);color:var(--muted)}
.nn-log li{display:flex;justify-content:space-between;gap:12px}
.nn-log li b{font-weight:600;color:var(--signal);text-align:right}
.nn-title label{display:grid;gap:6px;font-size:12px;font-weight:550;line-height:1.35;color:#bdc2c9}
.nn-title label input:not([type=checkbox]){width:100%;font-size:16px;font-weight:550}
.nn-title .nn-row .go{flex:1;text-align:center}
.nn-title label.calm,.nn-title .nn-identity label{display:flex;align-items:center;gap:9px;min-height:44px;color:var(--muted);font-size:12px}
.nn-identity{display:grid;gap:3px;padding-top:4px;border-top:1px solid var(--rule)}
.nn-identity button{font-size:13px;text-align:center}
.nn-identity small{font-size:11px;line-height:1.5}
.nn-pick{align-self:end;justify-self:center;pointer-events:auto;display:grid;gap:9px;justify-items:center;margin-bottom:max(8px,env(safe-area-inset-bottom));max-width:100%;min-width:0}
.nn-pick .who{min-width:160px;background:rgba(11,16,24,.78);border:1px solid var(--rule);border-radius:12px;padding:10px 18px;text-align:center;backdrop-filter:blur(16px)}
.nn-pick .who strong{display:block;font-size:20px;letter-spacing:-.035em;font-weight:620;line-height:1.15}
.nn-pick .who small{font-size:11px;color:#b1bac4;display:block;margin-top:4px}
.nn-pick .nn-row{justify-content:center;flex-wrap:nowrap}
.nn-pick .arrow{font-size:21px;text-align:center;padding:6px;width:44px;height:44px;background:#111720da}
.nn-pick .nn-row:not(:first-child) button{background:#151b25cf;font-size:13px}
.nn-title.nn-ward-open>.nn-gate,.nn-title.nn-ward-open>.nn-pick{display:none}
.nn-all{position:absolute;left:var(--safe);top:var(--safe);bottom:var(--safe);width:min(420px,42vw);pointer-events:auto;overflow:hidden;padding:0;display:flex;flex-direction:column;gap:0}
.nn-title.nn-ward-open{background:none}
.nn-ward-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 16px;border-bottom:1px solid var(--rule);flex:none}
.nn-ward-head h2{margin:0;font-size:19px;color:var(--cream);font-weight:650;letter-spacing:-.03em}
.nn-ward-head small{display:block;font-size:11px;line-height:1.3;color:var(--signal)}
.nn-builder-link{display:inline-flex;align-items:center;justify-content:center;min-height:44px;pointer-events:auto;line-height:1.3;padding:7px 12px;border:1px solid var(--rule);border-radius:10px;background:#111720da;font-size:12px;text-decoration:none;color:var(--signal)}
.nn-builder-link:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.nn-human-tools{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:8px 0;border-top:1px solid var(--rule)}
.nn-human-tools>small{display:block;flex-basis:100%}
.nn-human-tools>button{font-size:12px}

.nn-all .nn-ward-forms{display:flex!important;flex-direction:column;flex:1;min-height:0;padding:12px 16px;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-width:thin;gap:8px!important}
.nn-all .nn-ward-forms>*{flex:none}
.nn-all .nn-chips{display:flex;flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;gap:5px;margin:0;padding:2px 0 4px;scrollbar-width:thin}
.nn-all .nn-chips button{white-space:nowrap;flex:none;font-size:12px;padding:6px 10px}
.nn-all .nn-bodies{max-height:none;overflow:visible;grid-template-columns:repeat(auto-fill,minmax(min(100%,130px),1fr));padding:2px}
.nn-ward-colours{border:1px solid var(--rule);border-radius:9px;padding:0 10px}
.nn-ward-colours summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:550;font-size:13px}
.nn-ward-colours summary::after{content:'+';margin-left:auto;color:var(--muted);font-size:18px}
.nn-ward-colours[open] summary::after{content:'−'}
.nn-ward-colours summary:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.nn-ward-colours .nn-tints{padding:3px 0 10px}
.nn-ward-colours>button{margin-bottom:10px}
@media(max-width:760px) and (max-aspect-ratio:23/20){
 .nn-all{top:auto;left:max(8px,env(safe-area-inset-left));right:max(8px,env(safe-area-inset-right));bottom:max(8px,env(safe-area-inset-bottom));width:auto;height:53dvh;max-height:calc(100dvh - 82px)}
 .nn-ward-head{padding:5px 12px}.nn-all .nn-ward-forms{padding:8px 12px}
}
@media(max-height:520px) and (min-aspect-ratio:23/20){
 .nn-all{left:max(8px,env(safe-area-inset-left));top:max(8px,env(safe-area-inset-top));bottom:max(8px,env(safe-area-inset-bottom));width:min(370px,46vw)}
 .nn-ward-head{padding:5px 12px}.nn-all .nn-ward-forms{padding:8px 12px}
}

/* Persistent field instrumentation. Location first, not a competing overlay. */
.nn-where{position:absolute;left:var(--safe);top:max(var(--safe),env(safe-area-inset-top));display:grid;grid-template-columns:auto 1fr;align-items:center;gap:2px 10px;max-width:min(370px,64vw);background:rgba(12,16,22,.76);border:1px solid #dce6e720;border-radius:12px;padding:10px 14px;box-shadow:0 8px 24px #0004;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
.nn-where b{grid-row:1/span 2;font:600 11px var(--mono);letter-spacing:.07em;color:var(--gold);border-right:1px solid var(--rule);padding-right:10px}
.nn-where span{font-size:15px;font-weight:650;letter-spacing:-.025em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nn-where i{font:500 10px/1.35 var(--mono);font-style:normal;letter-spacing:.02em;color:var(--signal);white-space:normal}
.nn-where i::before{content:"";display:inline-block;width:5px;height:5px;background:currentColor;border-radius:50%;margin-right:6px;vertical-align:2px}
.nn-where i.off{color:#e4b991}
.nn-where[data-gravity]:not([data-gravity=''])::after{content:attr(data-gravity);grid-column:2;font:500 10px var(--mono);color:var(--gold);letter-spacing:.03em}
.nn-line{position:absolute;right:var(--safe);top:max(var(--safe),env(safe-area-inset-top));display:flex;gap:6px}
.nn-line button{background:rgba(17,22,29,.83);border-radius:10px;font-size:12px;text-align:center;backdrop-filter:blur(12px);min-height:44px}
.nn-line button:first-child{border-color:#88d8c752;color:#d2f6ed;font-weight:650}
.nn-now{position:absolute;left:var(--safe);top:calc(max(var(--safe),env(safe-area-inset-top)) + 72px);display:grid;gap:4px;justify-items:start;font:500 11px/1.4 var(--mono);max-width:min(330px,58vw)}
.nn-now>div{background:rgba(12,16,22,.72);border-radius:7px;padding:6px 10px;display:flex;gap:8px;align-items:center;color:#b9c0c8;border-left:1px solid #b7c2d14a}
.nn-now b{color:var(--cream);font-weight:650;font-variant-numeric:tabular-nums}
.nn-now .dark{border-left:2px solid var(--gold);background:#29231de6}
.nn-now .dark b{color:var(--gold)}
.nn-now .cells{display:flex;gap:3px}
.nn-now .cells i{width:14px;height:4px;background:#e6e3d92c;display:block;overflow:hidden;border-radius:2px}
.nn-now .cells i::after{content:"";display:block;height:100%;width:var(--w);background:var(--signal)}
.nn-now .up{animation:nnup .45s ease-out}
@keyframes nnup{0%{transform:scale(1.14);color:var(--signal)}}

/* Reactions belong to space; messages stay readable without giant banners. */
.nn-prompt{position:absolute;left:50%;bottom:90px;transform:translateX(-50%);display:flex;align-items:center;gap:9px;max-width:92vw;padding:5px 12px 5px 5px;background:rgba(12,16,22,.89);color:var(--cream);border:1px solid #dce6e739;border-radius:12px;font-size:14px;font-weight:600;box-shadow:0 9px 26px #0006;backdrop-filter:blur(10px)}
.nn-prompt kbd{background:#b9d9d3;color:#10221f;border-radius:6px;min-width:30px;min-height:30px;display:grid;place-items:center;padding:4px 8px}
.nn-prompt span{padding:5px 1px;overflow-wrap:anywhere}
.nn-notes{position:absolute;left:var(--safe);bottom:var(--safe);display:grid;gap:7px;max-width:min(380px,44vw)}
.nn-notes>div{background:rgba(12,16,22,.90);color:#d5dce0;border-radius:9px;border:1px solid var(--rule);border-left:2px solid #96aead;padding:9px 12px;font-size:13px;box-shadow:0 9px 24px #0005;animation:nnin .22s ease-out}
.nn-notes>div.item{border-left-color:var(--gold);color:#f1d9ac}
.nn-notes>div button{margin:5px 5px 0 0;min-height:44px}
@keyframes nnin{from{transform:translateX(-10px);opacity:0}}
.nn-help{position:absolute;right:var(--safe);bottom:var(--safe);max-width:60vw;text-align:right;font:500 10px/1.65 var(--mono);color:#d1d4d6;text-shadow:0 1px 5px #000,0 0 10px #000}
.nn-tag{position:absolute;left:0;top:0;transform-origin:50% 100%;white-space:nowrap;font-size:12px;font-weight:650;text-align:center;will-change:transform}
.nn-tag>b{display:inline-block;background:#10161dcc;color:#edf0ef;padding:4px 8px;border:1px solid #e0e9ee28;border-radius:6px;text-shadow:0 1px 3px #000}
.nn-tag.npc>b{background:none;border:0;color:#e1c18c;text-shadow:0 1px 3px #000,0 0 6px #000}
.nn-tag.mate>b{color:#9de9d9;border-color:#88d8c766}
.nn-say{display:block;width:max-content;max-width:260px;white-space:normal;margin:0 auto 5px;background:#121820e8;color:var(--cream);border:1px solid #dce6e735;padding:8px 12px;border-radius:11px;font-size:13px;font-weight:550;text-align:left}
.nn-chat{position:absolute;left:50%;bottom:var(--safe);transform:translateX(-50%);width:min(520px,86vw);display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px;padding:8px;background:#10141dec;border:1px solid var(--rule);border-radius:13px;backdrop-filter:blur(14px)}
.nn-chat input{width:100%;font-size:16px}
.nn-chat select{max-width:150px;font-size:12px}
.nn-chat:has(select[hidden]){grid-template-columns:1fr}
.nn-party-corner{position:absolute;right:var(--safe);bottom:96px;width:min(295px,46vw);background:rgba(14,22,26,.91);color:#e0e9e7;padding:10px 13px;border:1px solid #88d8c743;border-left:2px solid var(--signal);border-radius:10px;font-size:12px;pointer-events:none;z-index:3;overflow-wrap:anywhere;box-shadow:0 10px 28px #0006}
.nn-party-corner strong{font:650 10px var(--mono);letter-spacing:.12em;color:var(--signal)}
.nn-party-corner p{margin:5px 0 0}
.nn-party-corner p b{color:#b5eee2}
.nn-call{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);background:#101820eb;border:1px solid #c9d9df45;border-radius:14px;padding:15px 22px;font-size:21px;font-weight:600;text-align:center;letter-spacing:-.035em;box-shadow:0 15px 45px #0008}
.nn-call small{display:block;font-size:12px;letter-spacing:.02em;color:var(--muted)}
.nn-way{position:absolute;left:0;top:0;background:#101820d6;border:1px solid #c9d9df29;border-radius:8px;padding:6px 10px;font-weight:650;font-size:13px;white-space:nowrap}
.nn-way small{display:block;font-weight:500;font-size:10px}

/* Dial: the interface is a real navigator, not a pile of dashboard cards. */
.nn-dial{position:absolute;inset:0;pointer-events:auto;background:rgba(3,6,10,.55);display:grid;place-items:center;padding:var(--safe);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);z-index:6}
.nn-dial .nn-card{width:min(1020px,100%);max-height:calc(100dvh - 2 * var(--safe));overflow:auto;display:grid;grid-template-columns:150px minmax(0,1fr);grid-template-rows:auto auto auto auto;gap:0 23px;padding:0 23px 21px;align-content:start;scrollbar-color:#56616b transparent;scrollbar-width:thin}
.nn-dial .nn-card>*{min-width:0}
.nn-dial-head{grid-column:1/-1;position:sticky;top:0;z-index:4;background:#161c25f7;display:flex;justify-content:space-between;align-items:center;gap:12px;margin:0 -23px 18px;padding:12px 23px;border-bottom:1px solid var(--rule);border-radius:16px 16px 0 0}
.nn-dial-head .nn-wordmark{font:620 13px var(--mono);letter-spacing:.08em;color:#e4e8ea}
.nn-dial-head .nn-context{display:block;color:var(--muted);font-size:11px;letter-spacing:.01em;margin-top:3px}
.nn-dial-head .x{border-color:transparent;background:transparent;font-size:23px;font-weight:400;line-height:1;padding:0;text-align:center}
.nn-tabs{grid-column:1;grid-row:2/span 3;display:flex;flex-direction:column;gap:4px;align-self:start;position:sticky;top:76px;overflow:auto;scrollbar-width:thin;border-right:1px solid var(--rule);padding-right:12px}
.nn-tabs{counter-reset:destination}.nn-tabs button{counter-increment:destination;white-space:nowrap;text-align:left;border-color:transparent;background:none;font-size:13px;min-height:44px;color:#bcc3cc;padding:10px 12px;position:relative}
.nn-tabs button::after{content:counter(destination,decimal-leading-zero);font:500 9px var(--mono);float:right;margin:5px 0 0 6px;color:#85959f}.nn-tabs button[aria-selected=true]::after{color:var(--signal)}
.nn-tabs button:hover:not(:disabled){background:#ffffff0c}
.nn-tabs button[aria-selected=true]{background:#8edbcb14;border-color:#88d8c731;color:#baf1e5;font-weight:650}
.nn-tabs button[aria-selected=true]::before{content:"";position:absolute;left:4px;width:2px;top:10px;bottom:10px;background:var(--signal);border-radius:1px}
.nn-subnav{grid-column:2;grid-row:2;display:flex;gap:7px;align-items:center;border-bottom:1px solid var(--rule);padding:0 0 9px;margin:0 0 16px}.nn-subnav button{min-height:44px;padding:8px 12px;background:transparent;border-color:transparent;color:var(--muted);font-size:13px}.nn-subnav button[aria-pressed=true]{color:var(--signal);border-color:#88d8c747;background:#88d8c711}.nn-panel{grid-column:2;grid-row:3;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:25px 24px;align-content:start;min-height:min(410px,52vh)}
.nn-panel>*{min-width:0}
.nn-panel .full{grid-column:1/-1}
.nn-dial .nn-card:not(:has(.nn-tabs))>section,.nn-dial .nn-card:not(:has(.nn-tabs))>button{grid-column:1/-1}
.nn-dial .nn-card:not(:has(.nn-tabs)){padding:18px 23px}
.nn-dial h2,.nn-side h2{margin:0 0 9px;font-size:19px;font-weight:650;letter-spacing:-.025em;color:#f0f1ef;line-height:1.2}
.nn-dial h2::after{content:"";display:block;width:26px;height:1px;background:#a5ccc3;margin-top:9px;opacity:.75}
.nn-dial p,.nn-side p{font-size:13px;line-height:1.55;color:#b9c1ca;margin:0 0 8px}
.nn-dial ul{list-style:none;margin:0;padding:0;display:grid;gap:7px}
.nn-dial li{display:flex;align-items:center;gap:8px;min-height:44px;flex-wrap:wrap;padding:6px 0;border-bottom:1px solid #dce7ef10}
.nn-dial li b{min-width:0}
.nn-dial li button{margin-left:auto}
.nn-dial li button+button{margin-left:0}
.nn-dial label{display:flex;justify-content:space-between;gap:12px;align-items:center;min-height:44px;font-size:13px;color:#cbd2d9}
.nn-dial input[type=range]{width:min(180px,50%);height:32px;cursor:pointer}
.nn-dial .wide{grid-column:2;grid-row:4;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;padding-top:18px;margin-top:18px;border-top:1px solid var(--rule)}
.nn-num{display:flex;gap:8px;min-width:0;margin-bottom:12px}
.nn-num input,.nn-find{flex:1;min-width:0;width:100%}
.nn-list{display:grid;gap:0;max-height:290px;overflow:auto;padding-right:3px;scrollbar-width:thin}
.nn-list button{display:flex;justify-content:space-between;gap:10px;align-items:center;width:100%;border:0;border-bottom:1px solid var(--rule);border-radius:0;background:transparent;padding:9px 4px;min-width:0}
.nn-list button:hover:not(:disabled){background:#ffffff0a;border-radius:8px}
.nn-list small{font:500 10px/1.3 var(--mono);text-align:right;color:#a1b3b9}
.nn-atlas>p{max-width:65ch}
.nn-atlas-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,232px),1fr));gap:18px 22px}
.nn-atlas-family{border-top:1px solid #a1bebf40;padding:13px 0 0;min-width:0}
.nn-atlas-family h3{margin:0;font-size:17px;font-weight:650;letter-spacing:-.025em;color:#dce8e7}
.nn-atlas-family p{font-size:12px;margin:4px 0 8px;color:var(--muted)}
.nn-atlas-family .nn-list{max-height:none;padding:0}
.nn-contact-row{border-bottom:1px solid var(--rule);padding:8px 0}
.nn-contact-title{display:grid;min-width:102px;overflow-wrap:anywhere}
.nn-contact-title b{font-size:15px;font-weight:620}
.nn-contact-title small{color:var(--muted)}
.nn-contact-actions{display:flex;flex-wrap:wrap;gap:6px;margin-left:auto}
.nn-contact-status{margin-bottom:12px!important}
.nn-contact-list{margin-top:8px!important}
.nn-contact-list form{display:grid;gap:8px}
.nn-contact-list label{display:grid;gap:5px;width:100%}
.nn-job{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 12px;align-items:center;padding:12px 0;border-bottom:1px solid var(--rule);margin-bottom:4px}
.nn-job strong{font-size:14px;font-weight:650}
.nn-job small{grid-column:1}
.nn-job button{grid-column:2;grid-row:1/span 2}
.nn-job.hot{border-left:2px solid var(--gold);padding-left:10px}
.nn-purse{display:flex;gap:22px;margin:0 0 12px;flex-wrap:wrap}
.nn-purse div{font-size:12px;color:var(--muted)}
.nn-purse b{display:block;font-size:27px;color:var(--cream);font-weight:650;letter-spacing:-.045em;font-variant-numeric:tabular-nums}
.nn-bodies{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px;max-height:43vh;overflow:auto;padding:3px;grid-auto-rows:max-content;min-width:0;scrollbar-width:thin}
.nn-bodies button{display:block;width:100%;min-height:58px;padding:8px 10px;overflow:hidden;border-radius:9px}
.nn-bodies small{display:block;font-size:11px;line-height:1.3}
.nn-side{position:absolute;right:var(--safe);top:calc(max(var(--safe),env(safe-area-inset-top)) + 66px);bottom:var(--safe);width:min(360px,42vw);pointer-events:auto;overflow:auto;padding:18px;display:flex;flex-direction:column;gap:10px;z-index:4;scrollbar-width:thin}
.nn-side .nn-bodies{grid-template-columns:repeat(auto-fill,minmax(120px,1fr))}
.nn-side>div{flex:none;grid-template-columns:minmax(0,1fr)}
.nn-side .nn-find{width:100%;flex:none}
.nn-side>button{flex:none}
.nn-side .nn-list{max-height:none;flex:1;min-height:80px}

/* The Atlas is a place chooser, not a static settings list. Reference
   captures are the visual layer; the user's actual destination is the data. */
.nn-atlas-intro{margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;gap:14px}.nn-atlas-intro>button{flex:none;margin:0!important}.nn-atlas-call{margin:17px 0 0;padding:15px 0 0;border-top:1px solid var(--rule)}.nn-atlas-call h2{font-size:15px}.nn-atlas-call h2::after{display:none}.nn-atlas-call p{font-size:12px}.nn-atlas-call .nn-chips{margin-bottom:0}.nn-atlas-intro .nn-kicker{margin-bottom:8px}.nn-atlas-intro h2{font-size:clamp(21px,3vw,30px);letter-spacing:-.045em}.nn-atlas-intro h2::after,.nn-atlas-feature h2::after,.nn-atlas-section-head h2::after{display:none}
.nn-atlas-feature{position:relative;display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);min-height:220px;border:1px solid var(--rule);border-radius:15px;overflow:hidden;background:#10151e;isolation:isolate}
.nn-atlas-visual{position:relative;min-width:0;overflow:hidden;background:#1e2630}.nn-atlas-image{width:100%;height:100%;object-fit:cover;display:block;aspect-ratio:16/9}
.nn-atlas-feature .nn-atlas-visual{min-height:220px}.nn-atlas-feature .nn-atlas-visual::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent 64%,#10151eb8)}
.nn-atlas-meta{display:flex;flex-direction:column;align-items:start;gap:6px;min-width:0;padding:15px}
.nn-atlas-feature .nn-atlas-meta{padding:22px 18px;justify-content:center}.nn-atlas-meta h2,.nn-atlas-meta h3{margin:0;font-weight:650;letter-spacing:-.035em;line-height:1.18;color:#eef0ee}.nn-atlas-feature h2{font-size:clamp(22px,3vw,32px)}.nn-atlas-meta h3{font-size:16px}.nn-atlas-code{font:500 10px/1.4 var(--mono);letter-spacing:.07em;text-transform:uppercase;color:var(--gold)}
.nn-atlas-meta p{margin:0;font-size:12px;line-height:1.45;color:var(--muted)}.nn-atlas-meta button{margin-top:auto;min-height:44px;width:100%;text-align:center}.nn-atlas-feature button{margin-top:10px}
.nn-atlas-section-head{margin:24px 0 10px;display:flex;align-items:end;justify-content:space-between;gap:12px;flex-wrap:wrap}.nn-atlas-section-head h2{margin:0}.nn-atlas-section-head>small{font-size:10px;letter-spacing:.02em;color:#a2b2b8}
.nn-atlas-gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:12px}
.nn-atlas-destination{display:flex;flex-direction:column;min-width:0;overflow:hidden;border:1px solid var(--rule);border-radius:12px;background:#ffffff04}
.nn-atlas-destination .nn-atlas-meta{flex:1;padding:12px;gap:5px}.nn-atlas-destination .nn-atlas-visual{height:auto;aspect-ratio:16/9}
.nn-atlas-enter{margin-top:8px!important;color:#d5eee8!important;border-color:#88d8c74c!important;background:#88d8c70b!important}.nn-atlas-enter:hover:not(:disabled){background:#88d8c727!important}
.nn-atlas-no-image{background:linear-gradient(135deg,#263039,#10151e);min-height:100px}
.nn-atlas-directory-list{display:grid;gap:9px}.nn-atlas-directory-list .nn-atlas-family{border:1px solid var(--rule);border-radius:10px;padding:0}.nn-atlas-directory-list .nn-list{padding:0 13px 7px}.nn-atlas-fold{width:100%;border:0!important;background:none!important;display:flex;align-items:center;gap:10px;padding:10px 13px!important}.nn-atlas-fold strong{font-size:15px}.nn-atlas-fold small{margin-left:auto}.nn-atlas-chevron{font-size:19px;color:var(--signal);transition:transform .15s}.nn-atlas-fold[aria-expanded=true] .nn-atlas-chevron{transform:rotate(90deg)}
.nn-atlas-directory .nn-find{width:min(280px,100%);flex:0 1 280px}
@media(max-width:760px){.nn-atlas-intro{align-items:flex-start;flex-wrap:wrap;gap:4px}.nn-atlas-intro>button{width:100%;text-align:center;margin-bottom:6px!important}.nn-atlas-feature{grid-template-columns:1fr;min-height:0}.nn-atlas-feature .nn-atlas-visual{min-height:0;aspect-ratio:16/9}.nn-atlas-feature .nn-atlas-visual::after{background:linear-gradient(0deg,#10151e6b,transparent 40%)}.nn-atlas-feature .nn-atlas-meta{padding:14px}.nn-atlas-gallery{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.nn-atlas-destination .nn-atlas-meta{padding:10px}.nn-atlas-destination h3{font-size:15px}.nn-atlas-destination p{font-size:11px}.nn-atlas-code{font-size:9px}.nn-atlas-section-head{align-items:start}.nn-atlas-directory .nn-find{flex:1 1 100%;width:100%}}
/* Dedicated private workspaces use the same surface language. Their controls
   and state remain owned by Workshop/Residence/Survey, not the HUD. */
.nn .nn-workshop .ws-head,.nn .nn-res-title{background:transparent;border:0;border-bottom:1px solid var(--rule);padding:0 0 14px}
.nn .nn-workshop .ws-head h2{font-size:20px}
.nn .nn-workshop article,.nn .nn-res-card{background:#ffffff05;border:1px solid var(--rule);border-radius:12px;padding:12px}
.nn .nn-res-card[aria-current=true]{background:#88d8c70b;border-color:#88d8c76b}
.nn .nn-res-view{height:86px;border-radius:8px;border:0}
.nn .nn-workshop :is(input,select){background:#080c12ad;border:1px solid var(--rule);color:var(--cream);border-radius:8px;padding:9px;min-height:44px}
.nn .nn-workshop .ws-status,.nn .nn-res-status{color:var(--signal);font-weight:600}
.nn .nn-res-title small{color:var(--gold);font:550 10px var(--mono);letter-spacing:.12em}
.nn .nn-res-card button{text-align:center}

/* Ring and cabinet keep their own high-focus, uncluttered mode. */
.nn-bout{position:absolute;inset:0}
.nn-bout .side{position:absolute;top:var(--safe);width:min(35vw,390px)}
.nn-bout .side.a{left:var(--safe)} .nn-bout .side.b{right:var(--safe);text-align:right}
.nn-bout .side strong{display:block;font-size:16px;font-weight:650;text-shadow:0 1px 5px #000}
.nn-bar{height:10px;border:1px solid #e0e8ee3a;border-radius:4px;overflow:hidden;background:#111821b5;margin-top:6px;display:flex}
.nn-bar i{background:linear-gradient(90deg,#8dc7ba,#d2eee1);display:block;transition:width .12s}
.nn-bar.st{height:4px;width:70%}
.nn-bar.st i{background:#e0b886}
.b .nn-bar{justify-content:flex-end}.b .nn-bar.st{margin-left:30%}
.nn-bout .clock{position:absolute;left:50%;top:var(--safe);transform:translateX(-50%);background:#101820d9;border:1px solid var(--rule);border-radius:11px;padding:7px 16px;font:650 26px/1.1 var(--mono);text-align:center}
.nn-bout .clock small{display:block;font:500 10px/1.5 var(--mono)}
.nn-bout .big{position:absolute;left:0;right:0;top:16%;text-align:center;font-size:clamp(46px,8vw,100px);font-weight:650;line-height:.95;letter-spacing:-.07em;text-shadow:0 3px 16px #000}
.nn-bout .big small{display:block;font-size:18px;letter-spacing:0;margin-top:11px;text-shadow:0 2px 7px #000;color:#e1e7e4}
.nn-bout .keys{position:absolute;left:50%;bottom:var(--safe);transform:translateX(-50%);background:#101820bc;border:1px solid var(--rule);border-radius:9px;padding:8px 12px;font:500 11px var(--mono);white-space:nowrap}
.nn-duel{position:absolute;left:50%;top:90px;transform:translateX(-50%);display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:center;width:min(600px,80vw);background:#101820dd;border:1px solid var(--rule);border-radius:12px;padding:10px 13px}
.nn-duel .nn-bar{margin:4px 0 0;height:8px}
.nn-duel div:last-of-type{text-align:right}
.nn-duel div:last-of-type .nn-bar{justify-content:flex-end}
.nn-duel small{grid-column:1/-1;text-align:center}
.nn-cab{position:absolute;inset:0;display:grid;place-items:center;pointer-events:auto;background:#070a0dbb;overflow:auto;backdrop-filter:blur(4px)}
.nn-cab .nn-card{padding:18px;max-width:min(760px,96vw)}
.nn-cab canvas{display:block;width:min(700px,90vw,calc((100dvh - 250px)*1.333));aspect-ratio:4/3;background:#11161d;border:1px solid var(--rule);border-radius:8px}
.nn-cab p{margin:8px 0 0;color:var(--muted);font-size:13px}
.nn-cab .nn-row{margin-top:10px}
.nn.touch .nn-cab{place-items:start center;z-index:0}
.nn.touch .nn-cab .nn-card{padding:10px;margin-top:max(8px,env(safe-area-inset-top))}
.nn.touch .nn-cab canvas{width:min(calc(94vw - 32px),calc((100dvh - 330px)*1.333))}
.nn.touch .nn-cab .keys{display:none}

/* Touch: keep 44+ hit areas, preserve the existing joystick geometry so input
   radius and visual travel stay matched. */
.nn-pad{position:absolute;inset:0;display:none;touch-action:none}
.nn.touch .nn-pad{display:block;z-index:2}
.nn-pad .stick{position:absolute;left:max(16px,env(safe-area-inset-left));bottom:max(20px,env(safe-area-inset-bottom));width:132px;height:132px;border-radius:50%;border:1px solid #d8eee54a;background:#10182051;pointer-events:auto;touch-action:none;box-shadow:0 0 0 9px #0b10151c inset}
.nn-pad .stick i{position:absolute;left:36px;top:36px;width:54px;height:54px;border-radius:50%;background:#a9c8c79e;border:1px solid #def6eb81}
.nn-pad .nn-acts{position:absolute;right:max(14px,env(safe-area-inset-right));bottom:max(20px,env(safe-area-inset-bottom));display:grid;grid-template-columns:repeat(2,62px);gap:9px;pointer-events:none}
.nn-pad .nn-acts button{width:62px;height:56px;padding:0;text-align:center;font-size:12px;font-weight:650;touch-action:none;user-select:none;-webkit-user-select:none;background:#121d29af;border:1px solid #c5e0e64a;border-radius:16px}
.nn.touch .nn-help{display:none!important}
.nn.touch .nn-notes{bottom:170px;max-width:65vw}
.nn.touch .nn-prompt{bottom:194px;pointer-events:auto;min-height:44px;padding:8px 14px}
.nn.touch .nn-prompt kbd{display:none}
.nn.touch .nn-chat{bottom:172px}
.nn.touch .nn-party-corner{bottom:174px;max-width:42vw}
.nn.touch.placing .nn-side{display:none}
@media(max-width:760px){
 .nn{--safe:12px}
 .nn-title{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) auto;gap:10px;padding:max(12px,env(safe-area-inset-top)) 12px max(12px,env(safe-area-inset-bottom));background:linear-gradient(0deg,#060a12b0,transparent 60%)}
 .nn-gate{grid-row:2;align-self:end;padding:17px;gap:10px;max-height:min(62dvh,515px);border-radius:18px}
 .nn-title h1{font-size:42px}
 .nn-title .nn-intro{font-size:12px}
 .nn-log{font-size:10px;display:grid;gap:3px;max-height:none;overflow:visible;padding:7px 0}
 .nn-pick{grid-row:1;align-self:end;margin:0 0 4px;gap:5px}
 .nn-pick .who{min-width:130px;padding:7px 12px}
 .nn-pick .who strong{font-size:16px}
 .nn-pick .who small{font-size:10px}
 .nn-pick .nn-row:not(:first-child) button{font-size:12px}
 .nn-line button{padding:6px 10px}
 .nn-where{max-width:calc(100vw - 139px);padding:8px 10px;gap:2px 6px}
 .nn-where b{display:none}
 .nn-where span,.nn-where i,.nn-where[data-gravity]:not([data-gravity=''])::after{grid-column:1/-1}
 .nn-where span{font-size:13px}
 .nn-where i{font-size:9px}
 .nn-now{top:calc(max(12px,env(safe-area-inset-top)) + 64px);max-width:calc(100vw - 24px);font-size:10px}
 .nn-dial{padding:8px}
 .nn-dial .nn-card{grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto auto auto auto;padding:0 14px 16px;max-height:calc(100dvh - 16px);border-radius:14px}
 .nn-dial-head{margin:0 -14px;padding:8px 14px;border-radius:14px 14px 0 0}
 .nn-tabs{grid-column:1;grid-row:2;position:sticky;top:61px;z-index:3;flex-direction:row;gap:4px;overflow-x:auto;overflow-y:hidden;border-right:0;border-bottom:1px solid var(--rule);padding:5px 0 7px;margin:0 -14px 14px;padding-inline:14px;background:#161c25f9;scrollbar-width:none}
 .nn-tabs button{flex:none;min-height:44px;font-size:12px;padding:9px 11px}
 .nn-dial-head .nn-context::after{content:' · Swipe tabs';color:#8b9b9f}.nn-tabs button::after{display:none}.nn-tabs button[aria-selected=true]::before{left:12px;right:12px;top:auto;bottom:4px;width:auto;height:1px}
 .nn-subnav{grid-column:1;grid-row:3;margin-top:-7px;margin-bottom:13px}.nn-panel{grid-column:1;grid-row:4;grid-template-columns:minmax(0,1fr);gap:19px;min-height:30vh}
 .nn-dial .wide{grid-column:1;grid-row:5;justify-content:start}
 .nn-dial h2{font-size:18px}
 .nn-dial .nn-card:not(:has(.nn-tabs)){padding:14px}
 .nn-atlas-grid{grid-template-columns:1fr;gap:16px}
 .nn-contact-title{min-width:98px}
 .nn-contact-actions{margin-left:0}
 .nn-job{grid-template-columns:minmax(0,1fr)}
 .nn-job button{grid-column:1;grid-row:auto}
 .nn-side{left:12px;right:12px;width:auto;top:80px;bottom:14px}
 .nn-duel{top:auto;bottom:202px;width:92vw}
 .nn-help{display:none}
}
@media(max-height:520px){
 .nn-side{top:12px;bottom:12px;right:12px}.nn-side>p{display:none}
 .nn-dial{padding:8px}.nn-dial .nn-card{max-height:calc(100dvh - 16px)}
 .nn-gate{padding:15px;gap:9px}.nn-title h1{font-size:37px}
 .nn.touch .nn-cab .nn-card{display:grid;justify-items:center;padding:6px}.nn.touch .nn-cab canvas{width:min(56vw,calc((100dvh - 34px)*1.333))}.nn.touch .nn-cab :is(h2,p){display:none}.nn.touch .nn-cab .nn-row{position:fixed;left:14px;top:14px;margin:0;flex-direction:column}
}
@media(min-width:580px) and (max-height:520px){
 .nn-title{grid-template-columns:minmax(300px,46vw) minmax(0,1fr);grid-template-rows:minmax(0,1fr);gap:12px;background:linear-gradient(90deg,#0407118c,transparent 70%)}
 .nn-gate{grid-column:1;grid-row:1;align-self:stretch;max-height:100%;padding:13px 15px;gap:8px}
 .nn-pick{grid-column:2;grid-row:1;align-self:end}
 .nn-title h1{font-size:34px;line-height:1}
 .nn-title .nn-intro{font-size:12px;line-height:1.4}
 .nn-title .nn-log{padding:5px 0}
 .nn-title .nn-row{flex-wrap:nowrap}
}
@media(prefers-reduced-motion:reduce){.nn *, .nn *::before,.nn *::after{animation:none!important;transition:none!important}}
`;
