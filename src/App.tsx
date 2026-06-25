import { Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import Practice from './pages/Practice'
import Mock from './pages/Mock'
import Exam from './pages/Exam'
import Review from './pages/Review'
import History from './pages/History'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/practice" element={<Practice />} />
      <Route path="/mock" element={<Mock />} />
      <Route path="/exam" element={<Exam />} />
      <Route path="/review" element={<Review />} />
      <Route path="/history" element={<History />} />
    </Routes>
  )
}

export default App
