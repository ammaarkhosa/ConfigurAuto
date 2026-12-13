import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import Garage from './pages/Garage.jsx'
const Configurator = lazy(() => import('./pages/Configurator.jsx'))
const Studio = lazy(() => import('./pages/Studio.jsx'))
const Competition = lazy(() => import('./pages/Competition.jsx'))
const WorldCatalogue = lazy(() => import('./pages/WorldCatalogue.jsx'))
const Drive = lazy(() => import('./pages/Drive.jsx'))
const PersonalVehicle = lazy(() => import('./pages/PersonalVehicle.jsx'))
import Compare from './pages/Compare.jsx'
import { CarsProvider } from './context/CarsContext.jsx'
import BuildRedirect from './pages/BuildRedirect.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <CarsProvider>
        <Suspense fallback={<p role="status">Loading page…</p>}><Routes>
          <Route path="/" element={<App />}>
            <Route index element={<Garage />} />
            <Route path="catalogue" element={<WorldCatalogue />} />
            <Route path="catalogue/:id" element={<WorldCatalogue />} />
            <Route path="personal-vehicle" element={<PersonalVehicle />} />
            <Route path="drive" element={<Drive />} />
            <Route path="car/:id" element={<Configurator />} />
            <Route path="studio" element={<Studio />} />
            <Route path="competition" element={<Competition />} />
            <Route path="*" element={<div className="workshop"><h1>Page unavailable</h1><a href="/">Return to garage</a></div>} />
            <Route path="compare" element={<Compare />} />
            <Route path="build/:buildId" element={<BuildRedirect />} />
          </Route>
        </Routes></Suspense>
      </CarsProvider>
    </BrowserRouter>
  </StrictMode>,
)
