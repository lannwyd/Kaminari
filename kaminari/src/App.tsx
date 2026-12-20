import "./App.css"
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import Login from "./pages/Login"
import Register from "./pages/Register"
import Main from "./pages/Main"
import ToastHost from "./components/ToastHost"
import { useAuth } from "./store/useAuth"

const Protected = ({ children }: { children: React.ReactNode }) => {
  const token = useAuth((s) => s.token)
  return token ? <>{children}</> : <Navigate to="/login" replace />
}
const GuestOnly = ({ children }: { children: React.ReactNode }) => {
  const token = useAuth((s) => s.token)
  return token ? <Navigate to="/app" replace /> : <>{children}</>
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
        <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
        <Route path="/app" element={<Protected><Main /></Protected>} />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
      <ToastHost />
    </BrowserRouter>
  )
}

export default App
