const DEMO_PHONE_NUMBER = "01712345678";
const DEMO_PIN = "1234";
const ACCOUNT_STORAGE_KEY = "payoo-account-v1";

const loginForm = document.querySelector(".log-container form");
if (loginForm) {
  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const phone = document.getElementById("number-input").value.trim();
    const enteredPin = document.getElementById("pin-input").value.trim();
    const message = document.getElementById("msg-box");
    message.style.color = "#ef4444";

    if (!/^\d{11}$/.test(phone)) {
      message.textContent = "Please enter a valid 11-digit phone number";
      return;
    }
    if (!/^\d{4}$/.test(enteredPin)) {
      message.textContent = "Please enter a valid 4-digit PIN";
      return;
    }
    if (phone !== DEMO_PHONE_NUMBER || enteredPin !== DEMO_PIN) {
      message.textContent = "Incorrect phone number or PIN";
      return;
    }

    message.style.color = "#047857";
    message.textContent = "Welcome back!";
    window.setTimeout(() => {
      window.location.href = "dashboard.html";
    }, 500);
  });
}

const balanceElement = document.getElementById("main-balance");
if (balanceElement) {
  const readAccount = () => {
    const storedAccount = localStorage.getItem(ACCOUNT_STORAGE_KEY);
    if (storedAccount === null) {
      return { balance: 0, transactions: [], redeemedCoupons: [] };
    }

    const account = JSON.parse(storedAccount);
    if (
      !account ||
      !Number.isSafeInteger(account.balance) ||
      account.balance < 0 ||
      !Array.isArray(account.transactions) ||
      !Array.isArray(account.redeemedCoupons)
    ) {
      throw new Error("Saved Payoo account data is invalid.");
    }
    return account;
  };

  const account = readAccount();
  const transactionList = document.getElementById("transaction-list");
  const transactionEmpty = document.getElementById("transaction-empty");
  const allSections = [
    "addMoney-option-section",
    "cashout-option-section",
    "transfer-option-section",
    "bonus-option-section",
    "bill-option-section",
    "transactions-option-section",
  ]
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const formatMoney = (cents) => (cents / 100).toFixed(2);
  const saveAccount = () => {
    localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(account));
    renderAccount();
  };

  const renderTransactions = () => {
    if (!transactionList || !transactionEmpty) return;
    transactionList.replaceChildren();
    transactionEmpty.classList.toggle(
      "hidden",
      account.transactions.length > 0,
    );

    account.transactions.forEach((transaction) => {
      const row = document.createElement("li");
      row.className =
        "flex flex-col gap-2 rounded-xl border border-[#08080810] bg-white p-4 sm:flex-row sm:items-center sm:justify-between";

      const details = document.createElement("div");
      const title = document.createElement("p");
      title.className = "font-semibold";
      title.textContent = transaction.title;
      const date = document.createElement("p");
      date.className = "text-sm text-[#08080880]";
      date.textContent = new Date(transaction.date).toLocaleString();
      details.append(title, date);

      const amount = document.createElement("p");
      amount.className = `font-semibold ${
        transaction.kind === "credit" ? "text-emerald-700" : "text-[#080808]"
      }`;
      const sign = transaction.kind === "credit" ? "+" : "-";
      amount.textContent = `BDT ${sign}${formatMoney(transaction.amount)}`;
      row.append(details, amount);
      transactionList.append(row);
    });
  };

  const renderAccount = () => {
    balanceElement.textContent = formatMoney(account.balance);
    renderTransactions();
  };

  const recordTransaction = (kind, title, amount) => {
    account.balance += kind === "credit" ? amount : -amount;
    account.transactions.unshift({
      kind,
      title,
      amount,
      date: new Date().toISOString(),
    });
    account.transactions = account.transactions.slice(0, 50);
    saveAccount();
  };

  const showMessage = (element, text, isSuccess) => {
    if (!element) return;
    element.style.color = isSuccess ? "#047857" : "#ef4444";
    element.textContent = text;
  };

  const readAmount = (value) => {
    const normalized = value.trim();
    if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
    const cents = Math.round(Number(normalized) * 100);
    return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
  };

  const validatePin = (value) => {
    if (!/^\d{4}$/.test(value.trim())) return "Please enter a valid 4-digit PIN";
    if (value.trim() !== DEMO_PIN) return "Incorrect PIN";
    return "";
  };

  const bindForm = (formId, messageId, handler) => {
    const form = document.getElementById(formId);
    const message = document.getElementById(messageId);
    if (!form || !message) return;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      showMessage(message, "", false);
      handler(form, message);
    });
  };

  const bindDebitForm = ({
    formId,
    messageId,
    numberId,
    numberLabel,
    amountId,
    pinId,
    title,
  }) => {
    bindForm(formId, messageId, (form, message) => {
      const number = document.getElementById(numberId).value.trim();
      const amount = readAmount(document.getElementById(amountId).value);
      const pinError = validatePin(document.getElementById(pinId).value);

      if (!/^\d{11}$/.test(number)) {
        showMessage(message, `Please enter a valid 11-digit ${numberLabel}`, false);
        return;
      }
      if (amount === null) {
        showMessage(message, "Enter an amount greater than zero (up to 2 decimals)", false);
        return;
      }
      if (pinError) {
        showMessage(message, pinError, false);
        return;
      }
      if (amount > account.balance) {
        showMessage(message, "Insufficient balance", false);
        return;
      }

      recordTransaction("debit", title, amount);
      showMessage(
        message,
        `${title} successful. New balance: BDT ${formatMoney(account.balance)}`,
        true,
      );
      form.reset();
    });
  };

  bindForm("add-money-form", "addMoney-msg-box", (form, message) => {
    const bank = document.getElementById("bank-select").value;
    const bankAccount = document.getElementById("account-input").value.trim();
    const amount = readAmount(document.getElementById("amount-input").value);
    const pinError = validatePin(document.getElementById("add-money-pin-input").value);

    if (!bank) {
      showMessage(message, "Please select a bank", false);
      return;
    }
    if (!/^\d{11}$/.test(bankAccount)) {
      showMessage(message, "Please enter a valid 11-digit account number", false);
      return;
    }
    if (amount === null) {
      showMessage(message, "Enter an amount greater than zero (up to 2 decimals)", false);
      return;
    }
    if (pinError) {
      showMessage(message, pinError, false);
      return;
    }

    recordTransaction("credit", `Add money via ${bank.toUpperCase()}`, amount);
    showMessage(
      message,
      `Money added successfully. New balance: BDT ${formatMoney(account.balance)}`,
      true,
    );
    form.reset();
  });

  bindDebitForm({
    formId: "cashout-form",
    messageId: "cashout-msg-box",
    numberId: "agent-input",
    numberLabel: "agent number",
    amountId: "cashout-amount-input",
    pinId: "cashout-pin-input",
    title: "Cash out",
  });

  bindDebitForm({
    formId: "transfer-form",
    messageId: "transfer-msg-box",
    numberId: "user-number-input",
    numberLabel: "recipient number",
    amountId: "transfer-amount-input",
    pinId: "transfer-pin-input",
    title: "Transfer money",
  });

  bindForm("pay-bill-form", "bill-msg-box", (form, message) => {
    const provider = document.getElementById("bill-provider").value;
    const accountNumber = document.getElementById("bill-account-input").value.trim();
    const amount = readAmount(document.getElementById("bill-amount-input").value);
    const pinError = validatePin(document.getElementById("bill-pin-input").value);

    if (!provider) {
      showMessage(message, "Please select a bill type", false);
      return;
    }
    if (!/^\d{5,20}$/.test(accountNumber)) {
      showMessage(message, "Enter a valid account number (5–20 digits)", false);
      return;
    }
    if (amount === null) {
      showMessage(message, "Enter an amount greater than zero (up to 2 decimals)", false);
      return;
    }
    if (pinError) {
      showMessage(message, pinError, false);
      return;
    }
    if (amount > account.balance) {
      showMessage(message, "Insufficient balance", false);
      return;
    }

    recordTransaction("debit", `Pay ${provider} bill`, amount);
    showMessage(
      message,
      `Bill paid successfully. New balance: BDT ${formatMoney(account.balance)}`,
      true,
    );
    form.reset();
  });

  bindForm("bonus-form", "bonus-msg-box", (form, message) => {
    const code = document.getElementById("bonus-code-input").value.trim().toUpperCase();
    const coupons = { PAYOO100: 10000, WELCOME50: 5000 };
    if (!Object.prototype.hasOwnProperty.call(coupons, code)) {
      showMessage(message, "Invalid bonus code", false);
      return;
    }
    if (account.redeemedCoupons.includes(code)) {
      showMessage(message, "This bonus code has already been used", false);
      return;
    }

    const bonus = coupons[code];
    account.redeemedCoupons.push(code);
    recordTransaction("credit", `Bonus: ${code}`, bonus);
    showMessage(
      message,
      `Bonus claimed: BDT ${formatMoney(bonus)}. New balance: BDT ${formatMoney(account.balance)}`,
      true,
    );
    form.reset();
  });

  document.querySelectorAll("[data-payoo-section]").forEach((option) => {
    option.addEventListener("click", () => {
      const section = document.getElementById(option.dataset.payooSection);
      if (!section) return;
      allSections.forEach((item) => item.classList.add("hidden"));
      section.classList.remove("hidden");
      section.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  const logoutButton = document.getElementById("log-out");
  if (logoutButton) {
    logoutButton.addEventListener("click", () => {
      window.location.href = "login.html";
    });
  }

  renderAccount();
}
