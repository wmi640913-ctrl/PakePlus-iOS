(() => {
  const resultEl = document.getElementById('result');
  const expressionEl = document.getElementById('expression');
  const keypadEl = document.querySelector('.keypad');
  const memoryButtons = [...document.querySelectorAll('[data-memory]')];
  const layoutDebug = new URLSearchParams(window.location.search).has('layoutDebug');
  let display = '0', stored = null, pending = null, waiting = false, expression = '', justEvaluated = false;
  let operands = [], operators = [];
  let memory = [], history = [];

  function logLayout(reason) {
    if (!layoutDebug) return;
    const calculatorRect = document.querySelector('.calculator').getBoundingClientRect();
    const keypadRect = keypadEl.getBoundingClientRect();
    const viewport = window.visualViewport;
    const visibleLeft = viewport?.offsetLeft || 0;
    const visibleTop = viewport?.offsetTop || 0;
    const visibleRight = visibleLeft + (viewport?.width || window.innerWidth);
    const visibleBottom = visibleTop + (viewport?.height || window.innerHeight);
    const keys = [...keypadEl.querySelectorAll('button')].map((button, index) => {
      const rect = button.getBoundingClientRect();
      return { index: index + 1, key: button.getAttribute('aria-label') || button.textContent.trim(),
        x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height),
        insideViewport: rect.left >= visibleLeft && rect.right <= visibleRight && rect.top >= visibleTop && rect.bottom <= visibleBottom };
    });
    console.debug('[calculator layout]', {
      reason,
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      visualViewportWidth: Math.round(window.visualViewport?.width || 0),
      visualViewportHeight: Math.round(window.visualViewport?.height || 0),
      visualViewportOffsetTop: Math.round(visibleTop),
      calculator: { x: Math.round(calculatorRect.x), y: Math.round(calculatorRect.y), width: Math.round(calculatorRect.width), height: Math.round(calculatorRect.height) },
      keypad: { x: Math.round(keypadRect.x), y: Math.round(keypadRect.y), width: Math.round(keypadRect.width), height: Math.round(keypadRect.height) },
      safeTop: getComputedStyle(document.documentElement).getPropertyValue('--safe-top').trim(),
      safeBottom: getComputedStyle(document.documentElement).getPropertyValue('--safe-bottom').trim(),
      appHeight: getComputedStyle(document.documentElement).getPropertyValue('--app-height').trim(),
      allKeysInsideViewport: keys.length === 20 && keys.every(key => key.insideViewport),
      keys
    });
  }

  let layoutFrame = 0;
  function updateViewportSize() {
    const height = Math.round(window.visualViewport?.height || window.innerHeight);
    const width = Math.round(window.visualViewport?.width || window.innerWidth);
    const root = document.documentElement;
    if (height > 0) {
      root.style.setProperty('--app-height', `${height}px`);
      root.style.setProperty('--app-width-cap', `${height * 0.58}px`);
    }
    if (width > 0) root.style.setProperty('--app-width', `${width}px`);
  }
  function updateButtonSize() {
    const calculator = document.querySelector('.calculator');
    if (!calculator || !keypadEl) return;
    const styles = getComputedStyle(calculator);
    const padTop = parseFloat(styles.paddingTop) || 0;
    const padBottom = parseFloat(styles.paddingBottom) || 0;
    const padLeft = parseFloat(styles.paddingLeft) || 0;
    const padRight = parseFloat(styles.paddingRight) || 0;
    const innerHeight = calculator.clientHeight - padTop - padBottom;
    const innerWidth = calculator.clientWidth - padLeft - padRight;
    const topControls = document.querySelector('.top-controls');
    const display = document.querySelector('.display');
    const topH = topControls ? topControls.getBoundingClientRect().height : 0;
    const displayH = display ? display.getBoundingClientRect().height : 0;
    const gap = parseFloat(getComputedStyle(keypadEl).gap) || 0;
    const isLandscapePhone = window.matchMedia('(orientation: landscape) and (max-height: 40rem) and (max-width: 60rem)').matches;
    const availableHeight = isLandscapePhone
      ? Math.max(0, innerHeight - gap)
      : Math.max(0, innerHeight - topH - displayH);
    const availableWidth = keypadEl.clientWidth || innerWidth;
    const byHeight = (availableHeight - (gap * 4)) / 5;
    const byWidth = (availableWidth - (gap * 3)) / 4;
    const maxSize = isLandscapePhone ? 96 : 132;
    const minSize = isLandscapePhone ? 34 : 44;
    const buttonSize = Math.max(minSize, Math.min(maxSize, byHeight, byWidth));
    document.documentElement.style.setProperty('--button-size', `${Math.floor(buttonSize)}px`);
  }
  function scheduleLayout(reason = 'layout') {
    if (layoutFrame) cancelAnimationFrame(layoutFrame);
    updateViewportSize();
    updateButtonSize();
    // WebKit can publish the restored viewport one frame after pageshow/visibilitychange.
    layoutFrame = requestAnimationFrame(() => {
      layoutFrame = requestAnimationFrame(() => {
        layoutFrame = 0;
        updateViewportSize();
        updateButtonSize();
        render();
        logLayout(reason);
      });
    });
  }

  function calculate(a,b,op) {
    if (op === '+') return a+b;
    if (op === '\u2212') return a-b;
    if (op === '\u00d7') return a*b;
    if (op === '\u00f7') { if (b===0) throw new Error('Cannot divide by zero'); return a/b; }
    throw new Error('Unknown operator');
  }
  function evaluatePrecedence(nums,ops) {
    const reducedNums=[nums[0]],reducedOps=[];
    for(let i=0;i<ops.length;i++) {
      if(ops[i]==='\u00d7'||ops[i]==='\u00f7') reducedNums[reducedNums.length-1]=calculate(reducedNums.at(-1),nums[i+1],ops[i]);
      else { reducedOps.push(ops[i]); reducedNums.push(nums[i+1]); }
    }
    return reducedNums.slice(1).reduce((acc,n,i)=>calculate(acc,n,reducedOps[i]),reducedNums[0]);
  }

  const fmt = n => {
    if (!Number.isFinite(n)) throw new Error('Error');
    if (Object.is(n, -0)) n = 0;
    return Number(n.toPrecision(12)).toString();
  };
  function render() {
    const shown = display.replace('.', ',');
    resultEl.textContent = shown;
    const available = Math.max(120, document.querySelector('.display').clientWidth - 8);
    resultEl.style.fontSize = `${Math.max(30, Math.min(76, available / (Math.max(1, shown.length) * 0.57)))}px`;
    expressionEl.textContent = expression.replaceAll('.', ',');
    document.querySelectorAll('[data-op]').forEach(b => b.classList.toggle('selected', !waiting && b.dataset.op === pending));
  }
  function current() { const n = Number(display); return Number.isFinite(n) ? n : 0; }
  function pushDigit(d) {
    if (waiting || justEvaluated) { display = d; waiting = false; justEvaluated = false; }
    else if (display === '0') display = d;
    else if (display.replace('-', '').replace('.', '').length < 16) display += d;
    render();
  }
  function inputDecimal() {
    if (waiting || justEvaluated) { display = '0'; waiting = false; justEvaluated = false; }
    if (!display.includes('.')) display += '.';
    render();
  }
  function chooseOperator(op) {
    const value = current();
    if (pending && !waiting) { operands.push(value); operators.push(pending); }
    else if (!pending) { operands=[value]; operators=[]; }
    pending = op; waiting = true; justEvaluated = false;
    expression = operands.map((n,i)=>fmt(n)+(operators[i] ? ` ${operators[i]}` : '')).join(' ')+` ${op}`; render();
  }
  function equals() {
    if (!pending || waiting) return;
    const nums=[...operands,current()], ops=[...operators,pending];
    try {
      const answer = evaluatePrecedence(nums,ops), formatted = fmt(answer);
      expression = nums.map((n,i)=>fmt(n)+(ops[i] ? ` ${ops[i]}` : '')).join(' ')+' =';
      display = formatted; history.unshift({expression, result:formatted}); history = history.slice(0,100);
      stored = answer; pending = null; operands=[]; operators=[]; waiting = true; justEvaluated = true; render(); renderHistory();
      if (typeof handleCalculatedResult === 'function') handleCalculatedResult(answer);
    } catch { display = 'Error'; expression = ''; stored = null; pending = null; operands=[]; operators=[]; waiting = true; justEvaluated = true; render(); }
  }
  function clearAll() { display='0'; stored=null; pending=null; operands=[]; operators=[]; waiting=false; expression=''; justEvaluated=false; render(); }
  function unary(action) {
    const x=current(), base=pending ? (operands.at(-1) ?? stored) : null;
    try {
      let value;
      if(action==='sign') value=-x;
      else if(action==='percent') value=base===null ? x/100 : base*x/100;
      else if(action==='reciprocal') { if(x===0) throw new Error('Cannot divide by zero'); value=1/x; }
      else if(action==='square') value=x*x;
      else if(action==='sqrt') { if(x<0) throw new Error('Invalid input'); value=Math.sqrt(x); }
      display=fmt(value); waiting=false; justEvaluated=false;
    } catch(error) { display=error.message; waiting=false; justEvaluated=false; }
    render();
  }
  function backspace() { if (waiting || justEvaluated) return; display = display.length<=1 || (display.length===2 && display[0]==='-') ? '0' : display.slice(0,-1); render(); }
  function clearEntry() { display='0'; waiting=false; justEvaluated=false; render(); }
  function renderHistory() {
    document.querySelector('.history-list').innerHTML = history.map((h,i)=>`<div class="history-item" data-history="${i}"><div class="equation">${escapeHtml(h.expression.replaceAll('.', ','))}</div><div class="answer">${escapeHtml(h.result.replaceAll('.', ','))}</div></div>`).join('') || '<div class="empty-history">No history yet</div>';
  }
  function escapeHtml(s) { return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function renderMemory() {
    document.querySelector('.memory-list').innerHTML=memory.map((n,i)=>`<div class="memory-item" data-mem-index="${i}">${escapeHtml(n.replaceAll('.', ','))}</div>`).join('') || '<div class="memory-item">Memory is empty</div>';
    memoryButtons.find(b=>b.dataset.memory==='mc').disabled=memory.length===0;
    memoryButtons.find(b=>b.dataset.memory==='mr').disabled=memory.length===0;
  }
  document.querySelector('.keypad').addEventListener('click', e=>{
    const b=e.target.closest('button'); if(!b)return;
    if(b.dataset.digit) pushDigit(b.dataset.digit);
    else if(b.dataset.op) chooseOperator(b.dataset.op);
    else switch(b.dataset.action) {
      case 'decimal': inputDecimal(); break; case 'equals': equals(); break; case 'clear': clearAll(); break;
      case 'ce': clearEntry(); break; case 'backspace': backspace(); break; default: unary(b.dataset.action);
    }
  });
  memoryButtons.forEach(b=>b.addEventListener('click',()=>{
    const act=b.dataset.memory, x=current();
    if(act==='ms') memory.unshift(display);
    if(act==='mplus') memory.length ? memory[0]=fmt(Number(memory[0])+x) : memory.unshift(fmt(x));
    if(act==='mminus') memory.length ? memory[0]=fmt(Number(memory[0])-x) : memory.unshift(fmt(-x));
    if(act==='mc') memory=[];
    if(act==='mr'&&memory.length){display=memory[0]; waiting=false; justEvaluated=false; render();}
    if(act==='toggle') document.querySelector('.memory-list').hidden=!document.querySelector('.memory-list').hidden;
    renderMemory();
  }));
  document.querySelector('.history-button').addEventListener('click',()=>{
    document.querySelector('.tools-panel').hidden=true;
    document.querySelector('.history-panel').hidden=!document.querySelector('.history-panel').hidden;
  });
  document.querySelector('.tools-button').addEventListener('click',()=>{
    document.querySelector('.history-panel').hidden=true;
    document.querySelector('.tools-panel').hidden=!document.querySelector('.tools-panel').hidden;
  });
  document.querySelectorAll('.close-panel').forEach(b=>b.addEventListener('click',()=>b.closest('aside').hidden=true));
  document.querySelector('.clear-history').addEventListener('click',()=>{history=[];renderHistory();});
  document.querySelector('.history-list').addEventListener('click',e=>{const item=e.target.closest('[data-history]');if(item){display=history[Number(item.dataset.history)].result;expression='';pending=null;waiting=false;justEvaluated=false;render();}});
  document.querySelector('.memory-list').addEventListener('click',e=>{const item=e.target.closest('[data-mem-index]');if(item){display=memory[Number(item.dataset.memIndex)];waiting=false;justEvaluated=false;render();}});
  document.querySelector('.tools-panel').addEventListener('click',e=>{const b=e.target.closest('[data-extra]');if(b) unary(b.dataset.extra);});
  document.addEventListener('keydown',e=>{
    if (/^[0-9]$/.test(e.key)) pushDigit(e.key);
    else if (e.key==='.'||e.key===',') inputDecimal();
    else if (e.key==='Enter'||e.key==='=') {e.preventDefault();equals();}
    else if (e.key==='Backspace') backspace();
    else if (e.key==='Escape') clearAll();
    else if (e.key==='Delete') clearEntry();
    else if (e.key==='+') chooseOperator('+'); else if (e.key==='-') chooseOperator('\u2212');
    else if (e.key==='*') chooseOperator('\u00d7'); else if (e.key==='/') {e.preventDefault();chooseOperator('\u00f7');}
    else if (e.key==='%') unary('percent');
  });
  window.addEventListener('resize', () => scheduleLayout('resize'));
  window.addEventListener('orientationchange', () => scheduleLayout('orientationchange'));
  window.addEventListener('pageshow', () => scheduleLayout('pageshow'));
  window.addEventListener('pagehide', () => logLayout('pagehide'));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') scheduleLayout('visibilitychange:visible');
    else logLayout('visibilitychange:hidden');
  });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => scheduleLayout('visualViewport.resize'));
  if (window.ResizeObserver) new window.ResizeObserver(() => scheduleLayout('keypad.ResizeObserver')).observe(keypadEl);
  updateViewportSize();
  updateButtonSize();
  render(); renderHistory(); renderMemory();
  logLayout('initial');
})();
