import { Navigate, Route, Routes } from 'react-router-dom'
import { DataProvider } from './context/DataContext'
import { AdoptionTrackingPage } from './pages/AdoptionTrackingPage'
import { AnimalDetailPage } from './pages/AnimalDetailPage'
import { AnimalsPage } from './pages/AnimalsPage'
import { AuthPage } from './pages/AuthPage'
import { DashboardPage } from './pages/DashboardPage'
import { HomePage } from './pages/HomePage'
import { SupportsPage } from './pages/SupportsPage'
import { VolunteerPage } from './pages/VolunteerPage'

export default function App() {
  return (
    <DataProvider>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/dostlarimiz" element={<AnimalsPage />} />
        <Route path="/hayvan/:id?" element={<AnimalDetailPage />} />
        <Route path="/acil-destek/:campaignId?" element={<SupportsPage />} />
        <Route path="/basvuru-takip" element={<AdoptionTrackingPage />} />
        <Route path="/gonullu-basvuru" element={<VolunteerPage />} />
        <Route path="/personel-giris" element={<AuthPage />} />
        <Route path="/barinak-paneli" element={<DashboardPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </DataProvider>
  )
}
