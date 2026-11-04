import ReactDOM from "react-dom/client";
import App from "./App";
import { api } from './lib/api'

api.get('/servers').then(r => console.log(r.data)).catch(e => console.log(e.message))

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
    <App />
);
