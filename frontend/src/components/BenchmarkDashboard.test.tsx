import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { BenchmarkDashboard } from './BenchmarkDashboard'

// Mock fetch
const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

describe('BenchmarkDashboard', () => {
  beforeEach(() => {
    mockFetch.mockReset()
  })

  it('component renders initially', () => {
    // Component renders without crashing
    const { unmount } = render(<BenchmarkDashboard />)
    unmount()
  })

  it('fetches and displays benchmarks', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        items: [
          { id: 'bench-001', name: 'latency-test', status: 'running', created_at: '2024-01-15T10:30:00Z', max_latency_ms: 150 },
          { id: 'bench-002', name: 'click-test', status: 'completed', created_at: '2024-01-14T14:20:00Z', max_latency_ms: 85 },
        ],
      }),
    })

    const { unmount } = render(<BenchmarkDashboard />)

    // Wait for fetch to complete and data to appear
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(screen.getByText(/latency-test/i)).toBeInTheDocument()
    expect(screen.getByText(/click-test/i)).toBeInTheDocument()
    unmount()
  })

  it('shows error state on failed fetch', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
    })

    const { unmount } = render(<BenchmarkDashboard />)

    // Wait for error state - the badge shows the error message
    await new Promise(resolve => setTimeout(resolve, 100))
    const errorBadge = screen.getByText(/Failed to load benchmarks/i)
    expect(errorBadge).toBeInTheDocument()
    unmount()
  })

  it('renders empty state when no benchmarks', async () => {
    // Mock successful fetch with empty items
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ items: [] }),
    })

    const { unmount } = render(<BenchmarkDashboard />)

    // Wait for loading to finish
    await new Promise(resolve => setTimeout(resolve, 100))
    const emptyState = screen.getByText(/No benchmarks yet/i)
    expect(emptyState).toBeInTheDocument()
    unmount()
  })

  it('creates a new benchmark and adds it to the list', async () => {
    // Mock initial fetch with existing benchmarks (so list is rendered, not empty state)
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        items: [
          { id: 'bench-001', name: 'latency-test', status: 'running', created_at: '2024-01-15T10:30:00Z', max_latency_ms: 150 },
        ],
      }),
    })

    // Mock create response
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 201,
      json: async () => ({ id: 'bench-003', name: 'new-benchmark', status: 'pending', created_at: '2024-01-15T11:00:00Z' }),
    })

    const { unmount } = render(<BenchmarkDashboard />)

    // Wait for initial load - benchmarks should be rendered
    await new Promise(resolve => setTimeout(resolve, 100))

    // Click "New Benchmark" button
    const newBtn = screen.getByRole('button', { name: /New Benchmark/i })
    fireEvent.click(newBtn)

    // Wait for create to complete
    await new Promise(resolve => setTimeout(resolve, 100))

    // Should show the new benchmark among the list
    const newBenchmark = screen.getByText(/new-benchmark/i)
    expect(newBenchmark).toBeInTheDocument()

    unmount()
  })

  it('toggles creating state during benchmark creation', async () => {
    // Mock initial fetch with existing benchmarks
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        items: [
          { id: 'bench-001', name: 'latency-test', status: 'running', created_at: '2024-01-15T10:30:00Z', max_latency_ms: 150 },
        ],
      }),
    })

    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 201,
      json: async () => ({ id: 'bench-003', name: 'new-benchmark', status: 'pending', created_at: '2024-01-15T11:00:00Z' }),
    })

    const { unmount } = render(<BenchmarkDashboard />)

    await new Promise(resolve => setTimeout(resolve, 100))

    const newBtn = screen.getByRole('button', { name: /New Benchmark/i })
    // Button starts enabled (creating=false)
    expect(newBtn).not.toBeDisabled()

    fireEvent.click(newBtn)

    // After click, while creating, button shows "Creating…" and is disabled
    await new Promise(resolve => setTimeout(resolve, 100))
    const creatingBtn = screen.getByText(/Creating…/i)
    expect(creatingBtn).toBeInTheDocument()
    // Button should now be disabled during creation
    expect(newBtn).toBeDisabled()

    unmount()
  })
})
