import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/jetbrains-mono";
import ReactDOM from "react-dom/client";
import App from "./App";
import { initTheme } from "./store/useTheme";

initTheme();

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
    <App />
);
