"use strict";

const form = document.querySelector("#todo-form");
const input = document.querySelector("#todo-input");
const list = document.querySelector("#todo-list");
const emptyState = document.querySelector("#empty-state");
const totalCount = document.querySelector("#total-count");
const remainingCount = document.querySelector("#remaining-count");

let nextId = 1;
let todos = [];

function updateCounts() {
  totalCount.textContent = String(todos.length);
  remainingCount.textContent = String(todos.filter((todo) => !todo.completed).length);
  emptyState.hidden = todos.length > 0;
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
    checkbox.setAttribute(
      "aria-label",
      `${todo.completed ? "恢復未完成" : "標記完成"}：${todo.text}`
    );
    checkbox.addEventListener("change", () => {
      todo.completed = checkbox.checked;
      item.classList.toggle("is-complete", todo.completed);
      checkbox.setAttribute(
        "aria-label",
        `${todo.completed ? "恢復未完成" : "標記完成"}：${todo.text}`
      );
      updateCounts();
    });

    const label = document.createElement("label");
    label.className = "todo-text";
    label.htmlFor = checkbox.id;
    label.textContent = todo.text;

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "×";
    deleteButton.setAttribute("aria-label", `刪除：${todo.text}`);
    deleteButton.addEventListener("click", () => {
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

renderTodos();
