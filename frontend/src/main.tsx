import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import NewAnalysis from './pages/NewAnalysis'
import History from './pages/History'
import Login from './pages/Login'
import Journal from './pages/Journal'
import Risk from './pages/Risk'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="connexion" element={<Login />} />
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="analyse" element={<NewAnalysis />} />
          <Route path="historique" element={<History />} />
          <Route path="journal" element={<Journal />} />
          <Route path="risque" element={<Risk />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)