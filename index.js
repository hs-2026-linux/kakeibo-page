"use strict";

const STORAGE_KEY = "kakeibo.entries";
const yenFormatter = new Intl.NumberFormat("ja-JP");

const form = document.querySelector("#entry-form");
const formMessage = document.querySelector("#form-message");
const entriesList = document.querySelector("#entries-list");
const incomeTotal = document.querySelector("#income-total");
const expenseTotal = document.querySelector("#expense-total");
const balanceTotal = document.querySelector("#balance-total");
const submitButton = form.querySelector('button[type="submit"]');

let entries = [];
let storageReady = true;

function isEntry(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof value.date === "string" &&
    typeof value.item === "string" &&
    (value.type === "income" || value.type === "expense") &&
    Number.isSafeInteger(value.amount) &&
    value.amount > 0
  );
}

function showMessage(message, isError = false) {
  formMessage.textContent = message;
  formMessage.hidden = message === "";
  formMessage.classList.toggle("is-error", isError);
}

function formatYen(amount) {
  return `${yenFormatter.format(amount)}円`;
}

function renderEntries() {
  entriesList.replaceChildren();

  if (entries.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 4;
    cell.textContent = "登録されたデータはありません。";
    row.append(cell);
    entriesList.append(row);
  } else {
    for (const entry of entries) {
      const row = document.createElement("tr");
      const values = [
        entry.date,
        entry.item,
        entry.type === "income" ? "収入" : "支出",
        formatYen(entry.amount),
      ];

      for (const value of values) {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.append(cell);
      }

      entriesList.append(row);
    }
  }

  const income = entries.reduce(
    (total, entry) => total + (entry.type === "income" ? entry.amount : 0),
    0,
  );
  const expense = entries.reduce(
    (total, entry) => total + (entry.type === "expense" ? entry.amount : 0),
    0,
  );

  incomeTotal.value = String(income);
  incomeTotal.textContent = formatYen(income);
  expenseTotal.value = String(expense);
  expenseTotal.textContent = formatYen(expense);
  balanceTotal.value = String(income - expense);
  balanceTotal.textContent = formatYen(income - expense);
}

function loadEntries() {
  try {
    const storedEntries = localStorage.getItem(STORAGE_KEY);
    if (storedEntries === null) {
      return [];
    }

    const parsedEntries = JSON.parse(storedEntries);
    if (!Array.isArray(parsedEntries) || !parsedEntries.every(isEntry)) {
      throw new Error("保存データの形式が正しくありません。");
    }

    return parsedEntries;
  } catch (error) {
    storageReady = false;
    submitButton.disabled = true;
    showMessage(
      `保存データを読み込めませんでした。データを保護するため登録を停止しました。${error.message ? ` ${error.message}` : ""}`,
      true,
    );
    return [];
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  if (!storageReady) {
    return;
  }

  const formData = new FormData(form);
  const entry = {
    date: String(formData.get("date") ?? ""),
    item: String(formData.get("item") ?? "").trim(),
    type: String(formData.get("type") ?? ""),
    amount: Number(formData.get("amount")),
  };

  if (
    entry.date === "" ||
    entry.item === "" ||
    (entry.type !== "income" && entry.type !== "expense") ||
    !Number.isSafeInteger(entry.amount) ||
    entry.amount <= 0
  ) {
    showMessage("日付、品目、区分、1円以上の整数の金額を入力してください。", true);
    return;
  }

  const updatedEntries = [...entries, entry];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedEntries));
  } catch (error) {
    showMessage(
      `データを保存できませんでした。入力内容を確認して、もう一度お試しください。${error.message ? ` ${error.message}` : ""}`,
      true,
    );
    return;
  }

  entries = updatedEntries;
  renderEntries();
  form.reset();
  showMessage("家計簿に登録しました。");
});

entries = loadEntries();
renderEntries();
