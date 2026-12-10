(() => {
  const expressionEl = document.getElementById("expression");
  const resultEl = document.getElementById("result");
  const keypad = document.getElementById("keypad");
  let expression = "";
  let justEvaluated = false;

  function tokenize(input) {
    const tokens = [];
    let i = 0;
    while (i < input.length) {
      const rest = input.slice(i);
      const whitespace = rest.match(/^\s+/);
      if (whitespace) { i += whitespace[0].length; continue; }
      const number = rest.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/i);
      if (number) {
        const value = Number(number[0]);
        if (!Number.isFinite(value)) throw new Error("Number is out of range");
        tokens.push({ type: "number", value });
        i += number[0].length;
        continue;
      }
      const modulo = rest.match(/^mod/i);
      if (modulo) {
        tokens.push({ type: "operator", value: "mod" });
        i += modulo[0].length;
        continue;
      }
      const char = input[i];
      if ("+-*/^()!".includes(char)) {
        tokens.push({ type: "operator", value: char });
        i++;
        continue;
      }
      throw new Error("Invalid character");
    }
    return tokens;
  }

  function calculate(input) {
    const tokens = tokenize(input);
    let position = 0;
    const peek = () => tokens[position];
    const take = (value) => {
      if (peek() && peek().value === value) { position++; return true; }
      return false;
    };
    const checked = (value) => {
      if (!Number.isFinite(value)) throw new Error("Result is out of range");
      return value;
    };

    function primary() {
      if (take("(")) {
        const value = addSub();
        if (!take(")")) throw new Error("Missing closing parenthesis");
        return value;
      }
      if (peek() && peek().type === "number") return tokens[position++].value;
      throw new Error("Incomplete expression");
    }

    function factorial(value) {
      if (value < 0 || !Number.isInteger(value)) throw new Error("Factorial needs a whole number");
      if (value > 170) throw new Error("Factorial is too large");
      let result = 1;
      for (let n = 2; n <= value; n++) result *= n;
      return result;
    }

    function postfix() {
      let value = primary();
      while (take("!")) value = factorial(value);
      return value;
    }

    function power() {
      const base = postfix();
      if (take("^")) return checked(base ** unary());
      return base;
    }

    function unary() {
      if (take("+")) return unary();
      if (take("-")) return checked(-unary());
      return power();
    }

    function multiplyDivide() {
      let value = unary();
      while (peek() && ["*", "/", "mod"].includes(peek().value)) {
        const operator = tokens[position++].value;
        const right = unary();
        if ((operator === "/" || operator === "mod") && right === 0) {
          throw new Error("Cannot divide by zero");
        }
        if (operator === "*") value *= right;
        if (operator === "/") value /= right;
        if (operator === "mod") value %= right;
        value = checked(value);
      }
      return value;
    }

    function addSub() {
      let value = multiplyDivide();
      while (peek() && ["+", "-"].includes(peek().value)) {
        const operator = tokens[position++].value;
        const right = multiplyDivide();
        value = checked(operator === "+" ? value + right : value - right);
      }
      return value;
    }

    if (!tokens.length) throw new Error("Enter an expression");
    const value = addSub();
    if (position !== tokens.length) throw new Error("Check the expression");
    return checked(value);
  }

  function format(value) {
    if (Object.is(value, -0)) return "0";
    return new Intl.NumberFormat("en-US", {
      maximumSignificantDigits: 12,
      useGrouping: true
    }).format(value);
  }

  function render() {
    expressionEl.textContent = expression || "0";
    expressionEl.scrollLeft = expressionEl.scrollWidth;
    resultEl.classList.remove("error");
    if (!expression) { resultEl.textContent = "0"; return; }
    try {
      resultEl.textContent = format(calculate(expression));
    } catch (error) {
      resultEl.textContent = error.message === "Incomplete expression" ? "…" : " ";
    }
  }

  function append(value) {
    if (justEvaluated && /[0-9.(]/.test(value)) expression = "";
    justEvaluated = false;
    expression += value;
    render();
  }

  function evaluate() {
    try {
      const answer = calculate(expression);
      expression = String(answer);
      resultEl.textContent = format(answer);
      expressionEl.textContent = format(answer);
      justEvaluated = true;
    } catch (error) {
      resultEl.textContent = error.message;
      resultEl.classList.add("error");
    }
  }

  function changeSign() {
    if (!expression) { expression = "-"; render(); return; }
    try {
      expression = String(-calculate(expression));
      justEvaluated = false;
    } catch {
      expression = expression.startsWith("-") ? expression.slice(1) : `-(${expression})`;
    }
    render();
  }

  keypad.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.value !== undefined) append(button.dataset.value);
    if (button.dataset.action === "clear") {
      expression = "";
      justEvaluated = false;
      render();
    }
    if (button.dataset.action === "backspace") {
      expression = expression.slice(0, -1);
      justEvaluated = false;
      render();
    }
    if (button.dataset.action === "sign") changeSign();
    if (button.dataset.action === "equals") evaluate();
  });

  document.addEventListener("keydown", (event) => {
    if (/^[0-9.]$/.test(event.key)) append(event.key);
    else if (["+", "-", "*", "/", "^", "(", ")", "!"].includes(event.key)) append(event.key);
    else if (event.key === "%") append("mod");
    else if (event.key === "Enter" || event.key === "=") { event.preventDefault(); evaluate(); }
    else if (event.key === "Backspace") { expression = expression.slice(0, -1); justEvaluated = false; render(); }
    else if (event.key === "Escape" || event.key === "Delete") { expression = ""; justEvaluated = false; render(); }
  });

  render();
})();
