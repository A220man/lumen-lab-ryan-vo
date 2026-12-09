import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { SandboxDashboard } from './SandboxDashboard'

// Mock fetch
const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

describe('SandboxDashboard', () => {
  beforeEach(() => {
    mockFetch.mockReset()
  })

  it('component renders initially', () => {
    // Component renders without crashing
    const { unmount } = render(<SandboxDashboard />)
    unmount()
  })

  it('fetches and displays sandboxes', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        items: [
          {
            id: 'sbox-001',
            name: 'arm64-sandbox',
            image: 'ghcr.io/lumen-lab/arm64-image:latest',
            arch: 'arm64',
            status: 'running',
            created_at: '2024-01-15T10:30:00Z',
          },
        ],
      }),
    })

    const { unmount } = render(<SandboxDashboard />)

    // Wait for fetch to complete and data to appear
    await waitFor(() => {
      expect(screen.getByText(/arm64-sandbox/i)).toBeInTheDocument()
    })
    unmount()
  })

  it('shows error state on failed fetch', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({ detail: 'Internal server error' }),
    })

    const { unmount } = render(<SandboxDashboard />)

    // Wait for error state - the badge shows the error message
    await waitFor(() => {
      const errorBadge = screen.getByText(/Failed to load sandboxes/i)
      expect(errorBadge).toBeInTheDocument()
    })
    unmount()
  })

  it('renders empty state when no sandboxes', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ items: [] }),
    })

    const { unmount } = render(<SandboxDashboard />)

    // Wait for fetch to complete and empty state to appear
    await waitFor(() => {
      const emptyState = screen.getByText(/no sandboxes yet/i)
      expect(emptyState).toBeInTheDocument()
    })
    unmount()
  })

  it('deletes a sandbox and removes it from list', async () => {
    // Mock initial data fetch with stopped status (delete button enabled)
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        items: [
          {
            id: 'sbox-001',
            name: 'x86-sandbox',
            image: 'ghcr.io/lumen-lab/x86-image:latest',
            arch: 'amd64',
            status: 'stopped',
            created_at: '2024-01-14T14:20:00Z',
          },
        ],
      }),
    })

    // Mock delete response
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 204,
    })

    const { unmount } = render(<SandboxDashboard />)

    // Wait for data to load first
    await waitFor(() => {
      expect(screen.getByText(/x86-sandbox/i)).toBeInTheDocument()
    })

    const deleteBtn = screen.getByRole('button', { name: /Delete/i })
    fireEvent.click(deleteBtn)
    // After delete, the sandbox should be removed from the list
    await waitFor(() => {
      // The deleted sandbox should no longer be in the table
      const result = screen.queryByText(/x86-sandbox/i)
      expect(result).not.toBeInTheDocument()
    })
    // Verify the delete API was called
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/sandboxes/sbox-001'),
      expect.objectContaining({ method: 'DELETE' })
    )
    unmount()
  })
})
