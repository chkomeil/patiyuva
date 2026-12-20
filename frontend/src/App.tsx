import { Routes, Route } from 'react-router-dom'

export default function App() {
  return (
    <Routes>
      <Route path="*" element={<div className="p-xl font-title text-title-lg">PatiYuva</div>} />
    </Routes>
  )
}
