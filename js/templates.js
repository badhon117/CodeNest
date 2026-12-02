export const templates = [
  {
    id: 'starter',
    name: 'Starter Website',
    description: 'Clean HTML, CSS & JS starter',
    icon: '✦',
    files: {
      'index.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>My Website</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <main class="hero">
    <span class="eyebrow">WELCOME TO MY SITE</span>
    <h1>Build something<br><em>remarkable.</em></h1>
    <p>Your new website starts here. Edit the code and press Run.</p>
    <button id="hello">Get started</button>
  </main>
  <script src="script.js"></script>
</body>
</html>`,
      'style.css': `*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#111522;color:#f4f5fb;font-family:system-ui,sans-serif}.hero{max-width:680px;padding:40px}.eyebrow{color:#9d8cff;letter-spacing:3px;font-size:12px;font-weight:700}h1{font-size:clamp(42px,8vw,80px);line-height:1.02;letter-spacing:-3px;margin:24px 0}h1 em{color:#a99bff;font-style:normal}p{color:#a4acc0;font-size:17px;line-height:1.7}button{margin-top:18px;background:#7a68ef;color:white;border:0;padding:13px 22px;border-radius:9px;font-weight:700;cursor:pointer}`,
      'script.js': `document.querySelector('#hello')?.addEventListener('click',()=>alert('Hello from CodeNest!'));`
    }
  },
  {
    id: 'portfolio',
    name: 'Portfolio',
    description: 'Personal profile & projects',
    icon: '◈',
    files: {
      'index.html': `<!doctype html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Portfolio</title><link rel="stylesheet" href="style.css"></head><body><nav><b>YOURNAME<span>.</span></b><a href="#work">Work</a><a href="#about">About</a></nav><main><p class="tag">DESIGNER · DEVELOPER</p><h1>Creating digital<br><span>experiences.</span></h1><p class="intro">I build thoughtful websites and useful digital products.</p><a class="cta" href="#work">Explore my work ↗</a></main><section id="work"><h2>Selected work</h2><div class="cards"><article>01 / Website<br><b>Project One</b></article><article>02 / App<br><b>Project Two</b></article></div></section><script src="script.js"></script></body></html>`,
      'style.css': `*{box-sizing:border-box}body{margin:0;background:#f5f3ef;color:#222;font-family:Arial,sans-serif}nav{display:flex;gap:25px;padding:25px 8%;align-items:center}nav b{margin-right:auto;font-size:18px}nav b span,main span{color:#e36d4e}nav a{color:#444;text-decoration:none}main{padding:13vh 8% 10vh}main .tag{letter-spacing:3px;font-size:12px}h1{font-size:clamp(45px,8vw,100px);letter-spacing:-5px;line-height:1;margin:25px 0}main .intro{font-size:20px;color:#666;max-width:500px}.cta{display:inline-block;margin-top:25px;background:#222;color:white;padding:15px 22px;text-decoration:none;border-radius:4px}section{padding:40px 8% 80px}.cards{display:flex;gap:20px;flex-wrap:wrap}.cards article{background:#e8e4dc;padding:35px;flex:1;min-width:200px;min-height:150px}.cards b{display:block;margin-top:20px;font-size:24px}`,
      'script.js': `console.log('Portfolio ready');`
    }
  },
  {
    id: 'calculator',
    name: 'Calculator',
    description: 'Functional mini calculator',
    icon: '⌗',
    files: {
      'index.html': `<!doctype html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Calculator</title><link rel="stylesheet" href="style.css"></head><body><div class="calc"><input id="display" value="0" readonly><div id="keys"></div></div><script src="script.js"></script></body></html>`,
      'style.css': `*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#e9eaf0;font-family:system-ui}.calc{width:min(330px,92vw);padding:18px;background:#202333;border-radius:24px;box-shadow:0 20px 50px #25283b55}#display{width:100%;height:80px;background:#151827;border:0;border-radius:12px;color:white;text-align:right;font-size:35px;padding:12px;margin-bottom:12px}#keys{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}button{height:58px;border:0;border-radius:12px;background:#303449;color:white;font-size:20px;cursor:pointer}button.op{background:#6557d9}button.eq{background:#8e7cff}button.clear{background:#613d51}`,
      'script.js': `const keys=['C','←','÷','×','7','8','9','−','4','5','6','+','1','2','3','=','0','.'];
const d=document.querySelector('#display');
const k=document.querySelector('#keys');
let expr='';
keys.forEach(x=>{
  const b=document.createElement('button');
  b.textContent=x;
  if(['÷','×','−','+'].includes(x))b.className='op';
  if(x==='=')b.className='eq';
  if(x==='C')b.className='clear';
  if(x==='0')b.style.gridColumn='span 2';
  b.onclick=()=>{
    if(x==='C')expr='';
    else if(x==='←')expr=expr.slice(0,-1);
    else if(x==='='){
      try{expr=String(Function('return ('+expr.replace(/÷/g,'/').replace(/×/g,'*').replace(/−/g,'-')+')')())}
      catch{expr='Error'}
    }else expr+=x;
    d.value=expr||'0';
  };
  k.append(b);
});`
    }
  },
  {
    id: 'dashboard',
    name: 'Dashboard',
    description: 'Simple analytics dashboard',
    icon: '▦',
    files: {
      'index.html': `<!doctype html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Dashboard</title><link rel="stylesheet" href="style.css"></head><body><aside><b>◈ Studio</b><p>Overview</p><p>Analytics</p><p>Projects</p></aside><main><header><h1>Overview</h1><span>Good day 👋</span></header><div class="stats"><article><small>Total visitors</small><strong>24,890</strong><em>↑ 12.8%</em></article><article><small>Conversion</small><strong>4.82%</strong><em>↑ 2.4%</em></article><article><small>Revenue</small><strong>$8,420</strong><em>↑ 8.1%</em></article></div><section><h2>Activity</h2><div class="chart"><i style="height:38%"></i><i style="height:55%"></i><i style="height:45%"></i><i style="height:70%"></i><i style="height:60%"></i><i style="height:86%"></i><i style="height:75%"></i><i style="height:95%"></i></div></section></main><script src="script.js"></script></body></html>`,
      'style.css': `*{box-sizing:border-box}body{margin:0;background:#f4f6fb;color:#20283a;font-family:system-ui;display:flex;min-height:100vh}aside{width:190px;background:#fff;padding:25px 18px;box-shadow:2px 0 20px #18234408;flex-shrink:0}aside b{font-size:18px}aside p{color:#8a92a5;margin:25px 0}main{flex:1;padding:30px;min-width:0}header{display:flex;align-items:center;justify-content:space-between}h1{font-size:27px}.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.stats article,section{background:white;padding:22px;border-radius:14px;box-shadow:0 5px 20px #1a285009}.stats small,.stats strong,.stats em{display:block}.stats small{color:#8991a4}.stats strong{font-size:27px;margin:10px 0}.stats em{color:#219b72;font-style:normal;font-size:12px}.chart{height:180px;display:flex;align-items:end;gap:14px;padding:20px}.chart i{flex:1;background:linear-gradient(#8e7cff,#6655d8);border-radius:7px 7px 0 0}section{margin-top:20px}@media(max-width:650px){aside{display:none}main{padding:15px}.stats{grid-template-columns:1fr}.chart{gap:5px}}`,
      'script.js': `console.log('Dashboard loaded');`
    }
  },
  {
    id: 'todo',
    name: 'Todo App',
    description: 'Simple task manager with JS',
    icon: '✓',
    files: {
      'index.html': `<!doctype html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Todo</title><link rel="stylesheet" href="style.css"></head><body><main><h1>My Tasks</h1><form id="form"><input id="input" placeholder="Add a task..." autocomplete="off"><button>Add</button></form><ul id="list"></ul></main><script src="script.js"></script></body></html>`,
      'style.css': `*{box-sizing:border-box}body{margin:0;min-height:100vh;background:linear-gradient(135deg,#667eea,#764ba2);font-family:system-ui;display:grid;place-items:center;padding:20px}main{width:min(480px,100%);background:#fff;border-radius:16px;padding:24px;box-shadow:0 20px 60px rgba(0,0,0,.3)}h1{margin:0 0 20px;font-size:24px;color:#333}form{display:flex;gap:8px;margin-bottom:16px}input{flex:1;padding:12px;border:1px solid #ddd;border-radius:8px;font-size:15px}form button{padding:12px 20px;background:#667eea;color:#fff;border:0;border-radius:8px;font-weight:600;cursor:pointer}ul{list-style:none;padding:0;margin:0}li{display:flex;align-items:center;gap:10px;padding:12px;background:#f7f8fc;border-radius:8px;margin-bottom:6px;color:#333}li.done span{text-decoration:line-through;opacity:.5}li span{flex:1}li button{background:#ff4757;color:#fff;border:0;border-radius:6px;padding:4px 10px;cursor:pointer;font-size:12px}`,
      'script.js': `const form=document.querySelector('#form');
const input=document.querySelector('#input');
const list=document.querySelector('#list');
const tasks=[];

function render(){
  list.replaceChildren();
  tasks.forEach((t,i)=>{
    const li=document.createElement('li');
    if(t.done)li.className='done';
    const cb=document.createElement('input');
    cb.type='checkbox';
    cb.checked=t.done;
    cb.onchange=()=>{t.done=!t.done;render()};
    const s=document.createElement('span');
    s.textContent=t.text;
    const del=document.createElement('button');
    del.textContent='Delete';
    del.onclick=()=>{tasks.splice(i,1);render()};
    li.append(cb,s,del);
    list.append(li);
  });
}

form.onsubmit=e=>{
  e.preventDefault();
  if(!input.value.trim())return;
  tasks.push({text:input.value.trim(),done:false});
  input.value='';
  render();
};`
    }
  },
  {
    id: 'login',
    name: 'Login Form',
    description: 'Modern auth screen',
    icon: '⬡',
    files: {
      'index.html': `<!doctype html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Login</title><link rel="stylesheet" href="style.css"></head><body><div class="card"><h1>Welcome back</h1><p>Sign in to continue</p><form id="form"><label>Email<input type="email" id="email" required></label><label>Password<input type="password" id="pass" required></label><button>Sign in</button></form><small>Don't have an account? <a href="#">Sign up</a></small></div><script src="script.js"></script></body></html>`,
      'style.css': `*{box-sizing:border-box}body{margin:0;min-height:100vh;background:#0f172a;font-family:system-ui;display:grid;place-items:center;padding:20px;color:#fff}.card{width:min(380px,100%);background:#1e293b;padding:32px;border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.5)}h1{margin:0 0 6px;font-size:26px}p{color:#94a3b8;margin:0 0 24px;font-size:14px}label{display:block;margin-bottom:16px;font-size:13px;color:#cbd5e1;font-weight:600}input{display:block;width:100%;margin-top:6px;padding:12px;background:#0f172a;border:1px solid #334155;border-radius:8px;color:#fff;font-size:14px}input:focus{outline:none;border-color:#818cf8}button{width:100%;padding:13px;background:#6366f1;color:#fff;border:0;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;margin-top:8px}button:hover{background:#4f46e5}small{display:block;text-align:center;margin-top:18px;color:#94a3b8;font-size:12px}a{color:#818cf8;text-decoration:none}`,
      'script.js': `document.querySelector('#form').onsubmit=e=>{
  e.preventDefault();
  const email=document.querySelector('#email').value;
  alert('Welcome, '+email+'!');
};`
    }
  }
];

