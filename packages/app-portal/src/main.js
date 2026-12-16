import "./style.css";
import "@fontsource/nunito-sans/latin-400.css";
import "@fontsource/nunito-sans/latin-600.css";
import "@fontsource/nunito-sans/latin-700.css";
import { DEMO_FRAME_PREFIX, DEMO_READY, DEMO_SELECTION, demoMethods, demoScenarios } from "mock-api/scenarios";

const apps = [
  {
    element: document.getElementById("accounts"),
    title: "Aplicación de cuentas",
    url: import.meta.env.VITE_ACCOUNTS_URL || (import.meta.env.DEV ? "http://localhost:4210/" : ""),
    variable: "VITE_ACCOUNTS_URL",
  },
  {
    element: document.getElementById("movements"),
    title: "Aplicación de movimientos",
    url: import.meta.env.VITE_MOVEMENTS_URL || (import.meta.env.DEV ? "http://localhost:4310/" : ""),
    variable: "VITE_MOVEMENTS_URL",
  },
];

let selection = { scenario: "normal", method: "GET" };
const scenarioSelect = document.getElementById("scenario");
const methodSelect = document.getElementById("method");
for (const item of demoMethods) methodSelect.add(new Option(item.label, item.value));
for (const group of [...new Set(demoScenarios.map((item) => item.group))]) {
  const options = document.createElement("optgroup");
  options.label = group;
  for (const item of demoScenarios.filter((scenario) => scenario.group === group)) options.append(new Option(item.label, item.value));
  scenarioSelect.append(options);
}

function sendSelection(app) {
  app.frame?.contentWindow?.postMessage({ type: DEMO_SELECTION, selection }, app.origin);
}

function applySelection() {
  const scenario = demoScenarios.find((item) => item.value === scenarioSelect.value);
  if (scenario.method) methodSelect.value = scenario.method;
  methodSelect.disabled = Boolean(scenario.method);
  selection = { scenario: scenarioSelect.value, method: methodSelect.value };
  document.getElementById("scenario-badge").textContent = scenario.label;
  document.getElementById("scenario-description").textContent = scenario.description;
  apps.forEach(sendSelection);
}

scenarioSelect.addEventListener("change", applySelection);
methodSelect.addEventListener("change", applySelection);
document.getElementById("reset-scenario").addEventListener("click", () => {
  scenarioSelect.value = "normal";
  methodSelect.value = "GET";
  applySelection();
});
window.addEventListener("message", (event) => {
  const app = apps.find((item) => item.frame?.contentWindow === event.source && item.origin === event.origin);
  if (app && event.data?.type === DEMO_READY) sendSelection(app);
});
applySelection();

for (const app of apps) {
  if (!app.url) {
    const message = document.createElement("p");
    message.className = "configuration-error";
    message.textContent = `Falta configurar ${app.variable} al generar el portal.`;
    app.element.append(message);
    continue;
  }

  const frame = document.createElement("iframe");
  const url = new URL(app.url, window.location.href);
  app.frame = frame;
  app.origin = url.origin;
  frame.title = app.title;
  frame.name = `${DEMO_FRAME_PREFIX}${window.location.origin}`;
  frame.src = url.href;
  app.element.append(frame);
}
