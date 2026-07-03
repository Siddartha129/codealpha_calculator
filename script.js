(function () {
  "use strict";

  const expressionEl = document.getElementById("expression");
  const resultEl = document.getElementById("result");
  const buttons = document.querySelectorAll(".btn");

  let currentValue = "0";
  let previousValue = "";
  let operator = null;
  let shouldResetDisplay = false;
  let lastAction = null;

  const OPERATORS = {
    "+": (a, b) => a + b,
    "-": (a, b) => a - b,
    "*": (a, b) => a * b,
    "/": (a, b) => a / b,
  };

  const OPERATOR_SYMBOLS = {
    "+": "+",
    "-": "−",
    "*": "×",
    "/": "÷",
  };

  function parseNumber(str) {
    return parseFloat(str);
  }

  function formatDisplay(value) {
    if (value === "Error") return value;

    const num = parseNumber(value);
    if (Number.isNaN(num)) return "0";
    if (!Number.isFinite(num)) return "Error";

    const str = String(num);
    if (str.length <= 12) return str;

    if (Math.abs(num) >= 1e12 || Math.abs(num) < 1e-6) {
      return num.toExponential(6).replace(/\.?0+e/, "e");
    }

    return num.toPrecision(10).replace(/\.?0+$/, "");
  }

  function updateDisplay() {
    resultEl.textContent = formatDisplay(currentValue);
    resultEl.classList.toggle("error", currentValue === "Error");

    if (previousValue && operator) {
      expressionEl.textContent = `${formatDisplay(previousValue)} ${OPERATOR_SYMBOLS[operator]}`;
    } else {
      expressionEl.textContent = "";
    }
  }

  function flashButton(selector) {
    const btn = document.querySelector(selector);
    if (!btn) return;
    btn.classList.add("pressed");
    setTimeout(() => btn.classList.remove("pressed"), 150);
  }

  function setActiveOperator(op) {
    buttons.forEach((btn) => {
      if (btn.dataset.action === "operator") {
        btn.classList.toggle("active", btn.dataset.value === op);
      }
    });
  }

  function clearAll() {
    currentValue = "0";
    previousValue = "";
    operator = null;
    shouldResetDisplay = false;
    lastAction = null;
    setActiveOperator(null);
    updateDisplay();
  }

  function inputNumber(digit) {
    if (currentValue === "Error") clearAll();

    if (shouldResetDisplay) {
      currentValue = digit;
      shouldResetDisplay = false;
    } else if (currentValue === "0" && digit !== ".") {
      currentValue = digit;
    } else if (currentValue.replace("-", "").replace(".", "").length < 15) {
      currentValue += digit;
    }

    lastAction = "number";
    updateDisplay();
  }

  function inputDecimal() {
    if (currentValue === "Error") clearAll();
    if (shouldResetDisplay) {
      currentValue = "0.";
      shouldResetDisplay = false;
    } else if (!currentValue.includes(".")) {
      currentValue += ".";
    }
    lastAction = "decimal";
    updateDisplay();
  }

  function toggleSign() {
    if (currentValue === "Error" || currentValue === "0") return;
    currentValue = currentValue.startsWith("-")
      ? currentValue.slice(1)
      : "-" + currentValue;
    updateDisplay();
  }

  function inputPercent() {
    if (currentValue === "Error") return;
    const num = parseNumber(currentValue) / 100;
    currentValue = String(num);
    updateDisplay();
  }

  function calculate(a, b, op) {
    const fn = OPERATORS[op];
    if (!fn) return b;

    const result = fn(a, b);
    if (!Number.isFinite(result)) return "Error";
    return String(result);
  }

  function handleOperator(op) {
    if (currentValue === "Error") return;

    const current = parseNumber(currentValue);

    if (operator && !shouldResetDisplay && lastAction !== "operator" && lastAction !== "equals") {
      const result = calculate(parseNumber(previousValue), current, operator);
      currentValue = result;
      previousValue = result === "Error" ? "" : result;
    } else {
      previousValue = currentValue;
    }

    operator = op;
    shouldResetDisplay = true;
    lastAction = "operator";
    setActiveOperator(op);
    updateDisplay();
  }

  function handleEquals() {
    if (currentValue === "Error" || !operator || previousValue === "") return;

    const result = calculate(parseNumber(previousValue), parseNumber(currentValue), operator);

    expressionEl.textContent = `${formatDisplay(previousValue)} ${OPERATOR_SYMBOLS[operator]} ${formatDisplay(currentValue)} =`;
    currentValue = result;
    previousValue = "";
    operator = null;
    shouldResetDisplay = true;
    lastAction = "equals";
    setActiveOperator(null);
    updateDisplay();
  }

  function handleAction(action, value) {
    switch (action) {
      case "clear":
        clearAll();
        break;
      case "toggle-sign":
        toggleSign();
        break;
      case "percent":
        inputPercent();
        break;
      case "number":
        inputNumber(value);
        break;
      case "decimal":
        inputDecimal();
        break;
      case "operator":
        handleOperator(value);
        break;
      case "equals":
        handleEquals();
        break;
    }
  }

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      handleAction(btn.dataset.action, btn.dataset.value);
    });
  });

  const KEY_MAP = {
    "0": () => handleAction("number", "0"),
    "1": () => handleAction("number", "1"),
    "2": () => handleAction("number", "2"),
    "3": () => handleAction("number", "3"),
    "4": () => handleAction("number", "4"),
    "5": () => handleAction("number", "5"),
    "6": () => handleAction("number", "6"),
    "7": () => handleAction("number", "7"),
    "8": () => handleAction("number", "8"),
    "9": () => handleAction("number", "9"),
    ".": () => handleAction("decimal"),
    ",": () => handleAction("decimal"),
    "+": () => { handleAction("operator", "+"); flashButton('[data-value="+"]'); },
    "-": () => { handleAction("operator", "-"); flashButton('[data-value="-"]'); },
    "*": () => { handleAction("operator", "*"); flashButton('[data-value="*"]'); },
    "/": () => { handleAction("operator", "/"); flashButton('[data-value="/"]'); },
    Enter: () => { handleAction("equals"); flashButton('[data-action="equals"]'); },
    "=": () => { handleAction("equals"); flashButton('[data-action="equals"]'); },
    Escape: () => { handleAction("clear"); flashButton('[data-action="clear"]'); },
    Backspace: () => {
      if (currentValue === "Error") {
        clearAll();
        return;
      }
      if (currentValue.length <= 1 || (currentValue.length === 2 && currentValue.startsWith("-"))) {
        currentValue = "0";
      } else {
        currentValue = currentValue.slice(0, -1);
      }
      updateDisplay();
    },
    "%": () => handleAction("percent"),
  };

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    const handler = KEY_MAP[e.key];
    if (!handler) return;

    e.preventDefault();
    handler();

    if (/^[0-9]$/.test(e.key)) {
      flashButton(`[data-value="${e.key}"]`);
    } else if (e.key === "." || e.key === ",") {
      flashButton('[data-action="decimal"]');
    }
  });

  updateDisplay();
})();
