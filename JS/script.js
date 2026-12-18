/* ============================================================
   MODERN CALCULATOR
   ============================================================ */

// ---------- DOM ELEMENTS ----------
const currentDisplay = document.getElementById('current');
const historyDisplay = document.getElementById('history');
const themeToggle = document.getElementById('themeToggle');
const calculator = document.getElementById('calculator');

// ---------- STATE ----------
let currentInput = '0';       // what's shown on screen
let previousValue = null;     // stored first operand
let operator = null;          // pending operator
let waitingForOperand = false; // true after pressing an operator
let history = '';             // expression string for history display

// ---------- DISPLAY UPDATE ----------
function updateDisplay() {
    // Format large numbers nicely
    currentDisplay.textContent = formatNumber(currentInput);
    historyDisplay.textContent = history;
}

function formatNumber(numStr) {
    // If it's not a pure number, show as is
    if (isNaN(Number(numStr))) return numStr;

    // Split integer and decimal parts
    const [intPart, decPart] = numStr.split('.');

    // Add thousand separators to integer part
    const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

    // Reattach decimal part if it exists
    if (decPart !== undefined) {
        return formattedInt + '.' + decPart;
    }
    return formattedInt;
}

// ---------- NUMBER INPUT ----------
function inputNumber(num) {
    if (waitingForOperand) {
        currentInput = num === '.' ? '0.' : num;
        waitingForOperand = false;
    } else {
        // Don't allow multiple decimal points
        if (num === '.' && currentInput.includes('.')) return;

        // Replace leading zero
        if (currentInput === '0' && num !== '.') {
            currentInput = num;
        } else {
            currentInput += num;
        }
    }
    updateDisplay();
}

// ---------- OPERATOR INPUT ----------
function inputOperator(op) {
    // If there's a pending operator and we have a value, calculate first
    if (operator !== null && !waitingForOperand) {
        calculate();
    } else if (operator !== null && waitingForOperand) {
        // Just replace the operator
        operator = op;
        history = history.replace(/[+\-*/] $/, `${getOperatorSymbol(op)} `);
        updateDisplay();
        return;
    }

    previousValue = currentInput;
    operator = op;
    waitingForOperand = true;
    history = `${formatNumber(previousValue)} ${getOperatorSymbol(op)} `;
    updateDisplay();
}

function getOperatorSymbol(op) {
    return { '+': '+', '-': '−', '*': '×', '/': '÷' }[op];
}

// ---------- CALCULATE ----------
function calculate() {
    if (operator === null || previousValue === null) return;

    const prev = parseFloat(previousValue);
    const curr = parseFloat(currentInput);
    let result;

    switch (operator) {
        case '+':
            result = prev + curr;
            break;
        case '-':
            result = prev - curr;
            break;
        case '*':
            result = prev * curr;
            break;
        case '/':
            if (curr === 0) {
                showError('Cannot divide by zero');
                return;
            }
            result = prev / curr;
            break;
        default:
            return;
    }

    // Round to avoid floating point errors (e.g., 0.1 + 0.2)
    result = Math.round(result * 1e12) / 1e12;
    result = String(result);

    history = `${formatNumber(previousValue)} ${getOperatorSymbol(operator)} ${formatNumber(currentInput)} =`;
    currentInput = result;
    previousValue = result;
    operator = null;
    waitingForOperand = true;

    flashDisplay();
    updateDisplay();
}

// ---------- ACTIONS ----------
function clearAll() {
    currentInput = '0';
    previousValue = null;
    operator = null;
    waitingForOperand = false;
    history = '';
    updateDisplay();
}

function deleteLast() {
    if (waitingForOperand) return;

    if (currentInput.length > 1) {
        currentInput = currentInput.slice(0, -1);
    } else {
        currentInput = '0';
    }
    updateDisplay();
}

function toggleSign() {
    if (currentInput === '0') return;
    if (currentInput.startsWith('-')) {
        currentInput = currentInput.slice(1);
    } else {
        currentInput = '-' + currentInput;
    }
    updateDisplay();
}

function percent() {
    const value = parseFloat(currentInput);
    if (isNaN(value)) return;

    // If there's a pending operator with previous value, percent is relative
    if (operator && previousValue !== null) {
        const base = parseFloat(previousValue);
        currentInput = String(base * value / 100);
    } else {
        currentInput = String(value / 100);
    }
    updateDisplay();
}

function equals() {
    if (operator === null) {
        // Just show current as history
        if (currentInput !== '0') {
            history = `${formatNumber(currentInput)} =`;
        }
        updateDisplay();
        return;
    }
    calculate();
}

function showError(message) {
    currentInput = message;
    previousValue = null;
    operator = null;
    waitingForOperand = true;
    history = '';
    updateDisplay();
    flashDisplay();
}

function flashDisplay() {
    currentDisplay.classList.remove('flash');
    void currentDisplay.offsetWidth; // force reflow
    currentDisplay.classList.add('flash');
}

// ---------- BUTTON CLICKS ----------
calculator.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;

    // Number buttons
    if (btn.dataset.number !== undefined) {
        inputNumber(btn.dataset.number);
        return;
    }

    // Operator buttons
    if (btn.dataset.operator !== undefined) {
        inputOperator(btn.dataset.operator);
        return;
    }

    // Action buttons
    const action = btn.dataset.action;
    switch (action) {
        case 'clear':
            clearAll();
            break;
        case 'delete':
            deleteLast();
            break;
        case 'negate':
            toggleSign();
            break;
        case 'percent':
            percent();
            break;
        case 'equals':
            equals();
            break;
    }
});

// ---------- KEYBOARD SUPPORT ----------
const keyMap = {
    '0': '[data-number="0"]',
    '1': '[data-number="1"]',
    '2': '[data-number="2"]',
    '3': '[data-number="3"]',
    '4': '[data-number="4"]',
    '5': '[data-number="5"]',
    '6': '[data-number="6"]',
    '7': '[data-number="7"]',
    '8': '[data-number="8"]',
    '9': '[data-number="9"]',
    '.': '[data-number="."]',
    '+': '[data-operator="+"]',
    '-': '[data-operator="-"]',
    '*': '[data-operator="*"]',
    '/': '[data-operator="/"]',
    'Enter': '[data-action="equals"]',
    '=': '[data-action="equals"]',
    'Backspace': '[data-action="delete"]',
    'Escape': '[data-action="clear"]',
    'Delete': '[data-action="clear"]',
    '%': '[data-action="percent"]',
    'n': '[data-action="negate"]'
};

document.addEventListener('keydown', (e) => {
    const selector = keyMap[e.key];
    if (!selector) return;

    e.preventDefault();
    const btn = document.querySelector(selector);
    if (!btn) return;

    // Visual feedback
    btn.classList.add('pressed');
    setTimeout(() => btn.classList.remove('pressed'), 100);

    // Trigger action
    btn.click();
});

// ---------- THEME TOGGLE ----------
themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('light-mode');
    const isLight = document.body.classList.contains('light-mode');
    themeToggle.textContent = isLight ? '☀️' : '🌙';
});

// ---------- INITIALIZATION ----------
updateDisplay();