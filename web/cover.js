// 斑斓课堂·星星榜 —— 登录封面：星空雪山云海背景图（cover-night.jpg，程序渲染的原创图）+ 会闪的星星 + 磨砂登录框
// window.ktCover() 返回 { el, form }：el 是整个封面，form 里有 u / p 两个输入框、.e 报错行、登录按钮
(function () {

  // 固定种子的随机数
  function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

  // 星空：canvas 画一次星星，慢慢闪
  function sky(canvas) {
    const ctx = canvas.getContext('2d'), r = rng(97);
    let stars = [], raf = 0, W = 0, H = 0;
    function size() {
      const dpr = Math.min(2, devicePixelRatio || 1);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(W * H / 3000);
      stars = Array.from({ length: n }, () => ({ x: r() * W, y: Math.pow(r(), 1.1) * H * (W < 600 ? 0.5 : 0.58), s: r() < 0.12 ? 1.9 : 0.6 + r() * 0.9, p: r() * 6.28, v: 0.6 + r() * 2.2 }));
    }
    function draw(t) {
      ctx.clearRect(0, 0, W, H);
      for (const s of stars) {
        const w = 0.5 + 0.5 * Math.sin(s.p + t / 1000 * s.v), a = 0.3 + 0.7 * w * w;  // 一明一暗，闪得更明显
        ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.shadowColor = '#cfe0ff'; ctx.shadowBlur = s.s * 3;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.s, 0, 6.283); ctx.fill();
        if (s.s > 1.2 && w > 0.7) {  // 亮星闪的时候带一点十字光芒
          const L = s.s * 5 * (w - 0.7) / 0.3; ctx.globalAlpha = a * 0.55; ctx.fillRect(s.x - L, s.y - 0.4, L * 2, 0.8); ctx.fillRect(s.x - 0.4, s.y - L, 0.8, L * 2);
        }
      }
      if (canvas.isConnected) raf = requestAnimationFrame(draw);
    }
    size(); addEventListener('resize', size);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) draw(0); else raf = requestAnimationFrame(draw);
  }

  const CSS = `
  #kt-login{position:fixed;inset:0;z-index:5000;overflow:hidden;color:#fff;
    font-family:"SF Pro Rounded","PingFang SC","Hiragino Sans GB","Noto Sans CJK SC","Microsoft YaHei",system-ui,sans-serif;
    background:#05070d url(cover-night.jpg) 45% 70%/cover no-repeat}
  @media (max-aspect-ratio:3/4){#kt-login{background-image:url(cover-night-phone.jpg);background-position:center 80%}}  /* 手机竖屏：月亮在上方的竖版图 */
  #kt-login::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,transparent 60%,#0a101c88 100%)}
  #kt-login canvas{position:absolute;inset:0;width:100%;height:100%}
  #kt-login .top,#kt-login form,#kt-login .credit{z-index:1}
  #kt-login .top{position:absolute;left:0;right:0;top:10vh;text-align:center;pointer-events:none}
  #kt-login .title{margin-top:.15em;font-size:clamp(40px,6.5vw,92px);font-weight:800;line-height:1.05;letter-spacing:.04em;
    background:linear-gradient(180deg,#eef3fb 0%,#b3c2dc 100%);-webkit-background-clip:text;background-clip:text;color:transparent;
    opacity:.93}
  #kt-login .sub{margin-top:.35em;font-size:clamp(15px,1.8vw,21px);color:#b9c5da;letter-spacing:.28em;text-shadow:0 1px 6px #0007}
  #kt-login form{position:absolute;left:50%;top:34vh;transform:translateX(-50%);width:min(340px,88vw);text-align:center}
  #kt-login input{display:block;width:100%;box-sizing:border-box;margin:0 0 9px;padding:11px 16px;border-radius:999px;border:1px solid #ffffff38;
    background:#ffffff26;color:#fff;font-size:15px;outline:none;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
  #kt-login input::placeholder{color:#ffffffb3}
  #kt-login input:focus{border-color:#ffffff8c;background:#ffffff33}
  #kt-login button{width:100%;padding:11px;border:0;border-radius:999px;background:#ffffffe6;color:#18202e;font-size:16px;font-weight:700;cursor:pointer}
  #kt-login button:disabled{opacity:.6}
  #kt-login .e{min-height:20px;margin:6px 0;font-size:14px;color:#ffc2bb;text-shadow:0 1px 4px #000a}
  #kt-login .hint{margin-top:10px;font-size:12px;color:#d5deedcc;line-height:1.6;text-shadow:0 1px 4px #0009}
  #kt-login .credit{position:absolute;left:0;right:0;bottom:12px;text-align:center;font-size:12px;color:#c8d2e2b3;letter-spacing:.05em;text-shadow:0 1px 4px #000a}
  @media (max-width:520px){#kt-login .credit span{display:block}#kt-login .credit i{display:none}#kt-login .credit{bottom:8px;line-height:1.5}}
  @media (max-height:640px){#kt-login .top{top:4vh}#kt-login form{top:30vh}}
`;

  window.ktCover = function () {
    if (!document.getElementById('kt-cover-css')) { const st = document.createElement('style'); st.id = 'kt-cover-css'; st.textContent = CSS; document.head.append(st); }
    const el = document.createElement('div'); el.id = 'kt-login';
    el.innerHTML = `<canvas></canvas>
      <div class="top"><div class="title">斑斓课堂</div><div class="sub">星 星 榜</div></div>
      <form autocomplete="on">
        <input name="u" placeholder="用户名" autocomplete="username" autocapitalize="off" required>
        <input name="p" type="password" placeholder="密码" autocomplete="current-password" required>
        <p class="e"></p><button>登录</button>
        <p class="hint">和斑斓汉字同一个账号 · 还没有账号先到斑斓汉字注册<br>忘记密码请联系管理员重置</p>
      </form>
      <div class="credit"><span>Original by Dr. Zhou Fang</span><i> · </i><span>Designed &amp; improved by Wu Junhua</span></div>`;
    requestAnimationFrame(() => sky(el.querySelector('canvas')));
    return { el, form: el.querySelector('form') };
  };
})();
