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
      json: async () => ({ detail: 'Internal server error' }),
    })

    const { unmount } = render(<BenchmarkDashboard />)

    // Wait for error state - the badge shows the error message
    await new Promise(resolve => setTimeout(resolve, 100))
    const errorBadge = screen.getByText(/Failed to load benchmarks/i)
    expect(errorBadge).toBeInTheDocument()
    unmount()
  })

  it('renders empty state when no benchmarks', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ items: [] }),
    })

    const { unmount } = render(<BenchmarkDashboard />)

    // Wait for fetch to complete and empty state to appear
    await new Promise(resolve => setTimeout(resolve, 100))
    const emptyState = screen.getByText(/no benchmarks yet/i)
    expect(emptyState).toBeInTheDocument()
    unmount()
  })

  it('cancels a running benchmark and removes it from list', async () => {
    // Mock initial data fetch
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

    // Mock cancel response
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ id: 'bench-001', name: 'latency-test', status: 'cancelled' }),
    })

    const { unmount } = render(<BenchmarkDashboard />)

    // Wait for data to load first
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(screen.getByText(/latency-test/i)).toBeInTheDocument()

    const cancelBtn = screen.getByRole('button', { name: /Cancel/i })
    fireEvent.click(cancelBtn)
    // After cancel, the benchmark should be removed from the list
    await new Promise(resolve => setTimeout(resolve, 100))
    const result = screen.queryByText(/latency-test/i)
    expect(result).not.toBeInTheDocument()
    // Verify the cancel API was called
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/benchmarks/bench-001/cancel'),
      expect.objectContaining({ method: 'POST' })
    )
    unmount()
  })
})
