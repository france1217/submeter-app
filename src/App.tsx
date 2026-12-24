import { HashRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { BillPage } from './pages/BillPage'
import { NewReadingPage } from './pages/NewReadingPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { AddRoomPage, EditRoomPage } from './pages/RoomFormPage'
import { RoomPage } from './pages/RoomPage'
import { RoomsPage } from './pages/RoomsPage'
import { SettingsPage } from './pages/SettingsPage'

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<RoomsPage />} />
          <Route path="rooms/new" element={<AddRoomPage />} />
          <Route path="rooms/:id" element={<RoomPage />} />
          <Route path="rooms/:id/edit" element={<EditRoomPage />} />
          <Route path="new-reading" element={<NewReadingPage />} />
          <Route path="bills/:id" element={<BillPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
