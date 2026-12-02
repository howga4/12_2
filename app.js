"use strict";

const form = document.querySelector("#todo-form");
const input = document.querySelector("#todo-input");
const list = document.querySelector("#todo-list");
const emptyState = document.querySelector("#empty-state");
const totalCount = document.querySelector("#total-count");
const remainingCount = document.querySelector("#remaining-count");
const focusTask = document.querySelector("#focus-task");
const testMode = document.querySelector("#test-mode");
const timerDisplay = document.querySelector("#timer-display");
const timerStatus = document.querySelector("#timer-status");
const startButton = document.querySelector("#start-button");
const pauseButton = document.querySelector("#pause-button");
const continueButton = document.querySelector("#continue-button");
const resetButton = document.querySelector("#reset-button");

const DEFAULT_DURATION_MS = 25 * 60 * 1000;
const TEST_DURATION_MS = 10 * 1000;
let nextId = 1;
let todos = [];
let timerState = "idle";
let remainingMs = DEFAULT_DURATION_MS;
let endTime = null;
let intervalId = null;

function isTimerLocked() {
  return timerState === "running" || timerState === "paused";
}

function getSelectedTodo() {
  return todos.find((todo) => todo.id === Number(focusTask.value) && !todo.completed);
}

function updateCounts() {
  totalCount.textContent = String(todos.length);
  remainingCount.textContent = String(todos.filter((todo) => !todo.completed).length);
  emptyState.hidden = todos.length > 0;
}

function updateFocusOptions() {
  const selectedId = focusTask.value;
  const unfinishedTodos = todos.filter((todo) => !todo.completed);
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.disabled = true;
  placeholder.textContent = unfinishedTodos.length
    ? "請選擇一項未完成的待辦"
    : "目前沒有未完成的待辦事項";
  focusTask.replaceChildren(placeholder);

  unfinishedTodos.forEach((todo) => {
    const option = document.createElement("option");
    option.value = String(todo.id);
    option.textContent = todo.text;
    focusTask.append(option);
  });

  focusTask.value = unfinishedTodos.some((todo) => String(todo.id) === selectedId)
    ? selectedId
    : "";
  updateTimerControls();
}

function updateTimerDisplay() {
  const totalSeconds = Math.ceil(Math.max(0, remainingMs) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  timerDisplay.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function updateTimerControls() {
  const locked = isTimerLocked();
  focusTask.disabled = locked || !todos.some((todo) => !todo.completed);
  testMode.disabled = locked;
  startButton.hidden = timerState !== "idle";
  startButton.disabled = !getSelectedTodo();
  pauseButton.hidden = timerState !== "running";
  continueButton.hidden = timerState !== "paused";
  resetButton.disabled = timerState === "idle";

  const statusMessages = {
    idle: "狀態：尚未開始",
    running: "狀態：專注中",
    paused: "狀態：已暫停",
    completed: "專注完成！可以休息一下，或重設開始下一輪。"
  };
  timerStatus.textContent = statusMessages[timerState];
}

function renderTodos() {
  list.replaceChildren();

  todos.forEach((todo) => {
    const item = document.createElement("li");
    item.className = `todo-item${todo.completed ? " is-complete" : ""}`;

    const checkbox = document.createElement("input");
    checkbox.className = "todo-toggle";
    checkbox.type = "checkbox";
    checkbox.checked = todo.completed;
    checkbox.id = `todo-${todo.id}`;
    checkbox.disabled = isTimerLocked() && todo.id === Number(focusTask.value);
    checkbox.setAttribute(
      "aria-label",
      `${todo.completed ? "恢復未完成" : "標記完成"}：${todo.text}`
    );
    checkbox.addEventListener("change", () => {
      if (isTimerLocked() && todo.id === Number(focusTask.value)) {
        checkbox.checked = todo.completed;
        return;
      }
      todo.completed = checkbox.checked;
      item.classList.toggle("is-complete", todo.completed);
      checkbox.setAttribute(
        "aria-label",
        `${todo.completed ? "恢復未完成" : "標記完成"}：${todo.text}`
      );
      updateCounts();
      updateFocusOptions();
    });

    const label = document.createElement("label");
    label.className = "todo-text";
    label.htmlFor = checkbox.id;
    label.textContent = todo.text;

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "×";
    deleteButton.disabled = isTimerLocked() && todo.id === Number(focusTask.value);
    deleteButton.setAttribute("aria-label", `刪除：${todo.text}`);
    deleteButton.addEventListener("click", () => {
      if (isTimerLocked() && todo.id === Number(focusTask.value)) {
        return;
      }
      const deletedIndex = todos.findIndex((currentTodo) => currentTodo.id === todo.id);
      todos = todos.filter((itemToKeep) => itemToKeep.id !== todo.id);
      renderTodos();
      const remainingCheckboxes = list.querySelectorAll(".todo-toggle");
      const nextCheckbox = remainingCheckboxes[Math.min(deletedIndex, remainingCheckboxes.length - 1)];
      (nextCheckbox || input).focus();
    });

    item.append(checkbox, label, deleteButton);
    list.append(item);
  });

  updateCounts();
  updateFocusOptions();
}

function clearTimerInterval() {
  if (intervalId !== null) {
    window.clearInterval(intervalId);
    intervalId = null;
  }
}

function completeTimer() {
  clearTimerInterval();
  remainingMs = 0;
  endTime = null;
  timerState = "completed";
  updateTimerDisplay();
  renderTodos();
}

function tickTimer() {
  if (timerState !== "running" || endTime === null) {
    return;
  }

  remainingMs = Math.max(0, endTime - Date.now());
  updateTimerDisplay();
  if (remainingMs === 0) {
    completeTimer();
  }
}

function startTimer() {
  if (timerState !== "idle" || intervalId !== null || !getSelectedTodo()) {
    return;
  }

  timerState = "running";
  endTime = Date.now() + remainingMs;
  renderTodos();
  updateTimerControls();
  intervalId = window.setInterval(tickTimer, 250);
}

function pauseTimer() {
  if (timerState !== "running" || intervalId === null || endTime === null) {
    return;
  }

  remainingMs = Math.max(0, endTime - Date.now());
  if (remainingMs === 0) {
    completeTimer();
    return;
  }

  clearTimerInterval();
  endTime = null;
  timerState = "paused";
  updateTimerDisplay();
  renderTodos();
}

function continueTimer() {
  if (timerState !== "paused" || intervalId !== null) {
    return;
  }

  timerState = "running";
  endTime = Date.now() + remainingMs;
  renderTodos();
  intervalId = window.setInterval(tickTimer, 250);
}

function resetTimer() {
  clearTimerInterval();
  endTime = null;
  timerState = "idle";
  remainingMs = testMode.checked ? TEST_DURATION_MS : DEFAULT_DURATION_MS;
  updateTimerDisplay();
  renderTodos();
}

input.addEventListener("input", () => {
  input.setCustomValidity("");
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = input.value.trim();

  if (!text) {
    input.setCustomValidity("請輸入待辦事項，不能只輸入空格。");
    input.reportValidity();
    return;
  }

  todos.push({ id: nextId, text, completed: false });
  nextId += 1;
  input.value = "";
  input.setCustomValidity("");
  renderTodos();
  input.focus();
});

focusTask.addEventListener("change", updateTimerControls);

testMode.addEventListener("change", () => {
  if (timerState === "idle") {
    remainingMs = testMode.checked ? TEST_DURATION_MS : DEFAULT_DURATION_MS;
    updateTimerDisplay();
  }
});

startButton.addEventListener("click", startTimer);
pauseButton.addEventListener("click", pauseTimer);
continueButton.addEventListener("click", continueTimer);
resetButton.addEventListener("click", resetTimer);

updateTimerDisplay();
renderTodos();
