import { render } from '@testing-library/react'
import Sparkline from './Sparkline'

test('renders a polyline when given enough points', () => {
  const { container } = render(<Sparkline values={[1, 2, 3, 2]} />)
  const polyline = container.querySelector('polyline')
  expect(polyline).not.toBeNull()
  expect(polyline?.getAttribute('points')?.split(' ')).toHaveLength(4)
})

test('renders a dash with fewer than 2 points', () => {
  const { container } = render(<Sparkline values={[5]} />)
  expect(container.querySelector('polyline')).toBeNull()
  expect(container.textContent).toContain('—')
})
