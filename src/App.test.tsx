import { render, screen } from '@testing-library/react'
import { HashRouter } from 'react-router-dom'
import App from './App'

test('renders the GIA Drill heading', () => {
  render(
    <HashRouter>
      <App />
    </HashRouter>,
  )
  expect(screen.getByText('GIA Drill')).toBeInTheDocument()
})
