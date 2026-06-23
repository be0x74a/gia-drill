import { render, screen, fireEvent } from '@testing-library/react'
import { vi } from 'vitest'
import OptionList from './OptionList'

test('keyboard number key selects the matching option in single mode', () => {
  const onSelect = vi.fn()
  render(
    <OptionList
      options={['Alpha', 'Beta', 'Gamma']}
      mode="single"
      selected={[]}
      onSelect={onSelect}
    />,
  )

  fireEvent.keyDown(window, { key: '2' })
  expect(onSelect).toHaveBeenCalledWith([1])
})

test('clicking an option fires onSelect with its index', () => {
  const onSelect = vi.fn()
  render(
    <OptionList
      options={['Alpha', 'Beta']}
      mode="single"
      selected={[]}
      onSelect={onSelect}
    />,
  )

  fireEvent.click(screen.getByText('Alpha'))
  expect(onSelect).toHaveBeenCalledWith([0])
})

test('feedback locks input', () => {
  const onSelect = vi.fn()
  render(
    <OptionList
      options={['Alpha', 'Beta']}
      mode="single"
      selected={[]}
      onSelect={onSelect}
      feedback={{ correctIndices: [0] }}
    />,
  )

  fireEvent.keyDown(window, { key: '1' })
  expect(onSelect).not.toHaveBeenCalled()
})
