// Calculator logic
(() => {
  const exprInput = document.getElementById('expr');
  const resultDiv = document.getElementById('result');
  const buttons = document.querySelectorAll('.buttons button');
  const toggleAngleBtn = document.getElementById('toggle-angle');

  let lastAnswer = '';
  let angleMode = 'DEG'; // or 'RAD'

  function fact(n){
    n = Math.floor(n);
    if(n < 0) throw 'Factorial of negative';
    if(n === 0 || n === 1) return 1;
    let res = 1;
    for(let i=2;i<=n;i++) res *= i;
    return res;
  }

  function mapExpression(input){
    // Basic replacements to translate a human input into valid JS expression.
    let s = input;

    // replace unicode minus signs
    s = s.replace(/−/g, '-');

    // Replace constants
    s = s.replace(/\bpi\b/g, `(${Math.PI})`);
    s = s.replace(/\be\b/g, `(${Math.E})`);

    // Factorial operator '!' --> call fact(x)
    // We'll replace occurrences like 5! or (expr)! by a wrapper: fact(<expr>)
    s = s.replace(/(\d+\.?\d*|\([^()]+\))!/g, 'fact($1)');

    // Allow ^ as exponentiation
    s = s.replace(/\^/g, '**');

    // Map sqrt
    s = s.replace(/\bsqrt\(/g, 'Math.sqrt(');

    // Map ln (natural log) and log (base 10)
    s = s.replace(/\bln\(/g, 'Math.log(');
    s = s.replace(/\blog\(/g, 'Math.log10(');

    // Map exp(x) to Math.exp(x)
    s = s.replace(/\bexp\(/g, 'Math.exp(');

    // Map trig functions - apply angle conversion depending on mode
    const trig = ['sin','cos','tan','asin','acos','atan'];
    trig.forEach(fn => {
      // Replace fn(x) with __TRIG_fn__(x) so we can handle DEG/RAD
      const re = new RegExp('\\b'+fn+'\\(', 'g');
      s = s.replace(re, `__TRIG_${fn}__(`);
    });

    return s;
  }

  function evaluateExpression(input){
    if(!input || input.trim() === '') return '';
    // replace 'Ans' with lastAnswer
    input = input.replace(/\bAns\b/g, `(${lastAnswer || 0})`);
    const mapped = mapExpression(input);

    // Build a safe evaluator function scope
    const scope = {
      Math,
      fact,
    };

    // Create trig wrappers depending on angleMode
    const degToRad = (d) => (d * Math.PI) / 180;
    const wrapTrig = {
      '__TRIG_sin__': (x) => angleMode === 'DEG' ? Math.sin(degToRad(x)) : Math.sin(x),
      '__TRIG_cos__': (x) => angleMode === 'DEG' ? Math.cos(degToRad(x)) : Math.cos(x),
      '__TRIG_tan__': (x) => angleMode === 'DEG' ? Math.tan(degToRad(x)) : Math.tan(x),
      '__TRIG_asin__': (x) => {
        const v = angleMode === 'DEG' ? Math.asin(x) * 180/Math.PI : Math.asin(x);
        return v;
      },
      '__TRIG_acos__': (x) => {
        const v = angleMode === 'DEG' ? Math.acos(x) * 180/Math.PI : Math.acos(x);
        return v;
      },
      '__TRIG_atan__': (x) => {
        const v = angleMode === 'DEG' ? Math.atan(x) * 180/Math.PI : Math.atan(x);
        return v;
      },
    };

    // Replace the __TRIG_x__ names with function calls in the evaluated scope.
    let evalStr = mapped;
    Object.keys(wrapTrig).forEach(name => {
      // Replace occurrences like __TRIG_sin__( with wrapTrig["__TRIG_sin__"](
      evalStr = evalStr.replace(new RegExp(name + '\\(', 'g'), `${name}(`);
    });

    try{
      // Build a function with limited scope using Function constructor.
      const funcArgs = ['Math','fact'].concat(Object.keys(wrapTrig));
      const funcBody = `
        return (${evalStr});
      `;
      const func = new Function(...funcArgs, funcBody);
      const args = [Math, fact].concat(Object.values(wrapTrig));
      const value = func(...args);
      if(typeof value === 'number' && !isFinite(value)) throw 'Result not finite';
      return value;
    }catch(err){
      throw err;
    }
  }

  function updateResult(){
    const expr = exprInput.value;
    try{
      const val = evaluateExpression(expr);
      resultDiv.textContent = '= ' + String(val);
      return val;
    }catch(e){
      resultDiv.textContent = '= ERROR';
      return null;
    }
  }

  // Button handling
  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-value');
      const action = btn.getAttribute('data-action');

      if(action === 'clear'){
        exprInput.value = '';
        resultDiv.textContent = '= 0';
        return;
      }
      if(action === 'back'){
        exprInput.value = exprInput.value.slice(0,-1);
        updateResult();
        return;
      }
      if(action === 'equals'){
        try{
          const v = updateResult();
          if(v !== null && v !== undefined) lastAnswer = v;
          exprInput.value = String(v);
          resultDiv.textContent = '= ' + String(v);
        }catch(err){}
        return;
      }
      if(action === 'ans'){
        exprInput.value += 'Ans';
        updateResult();
        return;
      }
      if(val){
        exprInput.value += val;
        updateResult();
      }
    });
  });

  // Toggle angle mode
  toggleAngleBtn.addEventListener('click', () => {
    angleMode = angleMode === 'DEG' ? 'RAD' : 'DEG';
    toggleAngleBtn.textContent = angleMode;
    updateResult();
  });

  // Keyboard support
  exprInput.addEventListener('keydown', (e) => {
    if(e.key === 'Enter'){
      e.preventDefault();
      document.getElementById('equals').click();
    }
  });

  // Live evaluate on input
  exprInput.addEventListener('input', updateResult);

  // initialize
  exprInput.value = '';
  updateResult();
})();
