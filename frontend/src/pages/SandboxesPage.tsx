// Sandboxes page - sandbox list/create views
import { useState, useEffect } from 'react'
import { api } from '../api/client'

interface SandboxPortMapping {
  host_port: number
  container_port: number
  host_ip: string
  protocol: string
}

interface Sandbox {
  id: string
  name: string
  image: string
  arch: string
  status: 'pending' | 'building' | 'running' | 'stopped' | 'error'
  created_at: string
}

interface CreateSandboxForm {
  name: string
  provider: string
  image: string
  architecture: string
  cpu: number
  memory_mb: number
  disk_gb: number
}

export function SandboxesPage() {
  const [sandboxes, setSandboxes] = useState<Sandbox[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState<CreateSandboxForm>({
    name: '',
    provider: 'docker',
    image: 'ubuntu',
    architecture: 'AMD64',
    cpu: 2,
    memory_mb: 4096,
    disk_gb: 20,
  })

  useEffect(() => {
    fetchSandboxes()
  }, [])

  const fetchSandboxes = async () => {
    try {
      setLoading(true)
      const data = await api.get<{ items: Sandbox[] }>('/api/v1/sandboxes')
      setSandboxes(data.items || [])
    } catch (err) {
      setError('Failed to load sandboxes')
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async () => {
    try {
      setError(null)
      const response = await api.post<Sandbox>('/api/v1/sandboxes', {
        name: form.name,
        provider: form.provider as any,
        image: form.image,
        architecture: form.architecture as any,
        cpu: form.cpu,
        memory_mb: form.memory_mb,
        disk_gb: form.disk_gb,
      })
      setShowCreate(false)
      setForm({
        name: '',
        provider: 'docker',
        image: 'ubuntu',
        architecture: 'AMD64',
        cpu: 2,
        memory_mb: 4096,
        disk_gb: 20,
      })
      fetchSandboxes()
    } catch (err) {
      setError('Failed to create sandbox')
    }
  }

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, name: e.target.value })

  const handleProviderChange = (e: React.ChangeEvent<HTMLSelectElement>) =>
    setForm({ ...form, provider: e.target.value })

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, image: e.target.value })

  const handleArchitectureChange = (e: React.ChangeEvent<HTMLSelectElement>) =>
    setForm({ ...form, architecture: e.target.value })

  const handleCpuChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, cpu: parseInt(e.target.value, 10) })

  const handleMemoryChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, memory_mb: parseInt(e.target.value, 10) })

  const handleDiskChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, disk_gb: parseInt(e.target.value, 10) })

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '3rem' }}><div className="spinner" /></div>
  }

  if (error) {
    return (
      <div className="card">
        <p className="badge badge-error">{error}</p>
        <button className="btn btn-primary" onClick={fetchSandboxes}>Retry</button>
      </div>
    )
  }

  return (
    <div>
      <h1 style={{ marginBottom: '1.5rem' }}>Sandboxes</h1>

      {showCreate && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h3>Create Sandbox</h3>
          <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: '1fr 1fr' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>
                Name
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="Sandbox name"
                value={form.name}
                onChange={handleNameChange}
                style={{ width: '100%' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>
                Provider
              </label>
              <select
                className="form-input"
                value={form.provider}
                onChange={handleProviderChange}
                style={{ width: '100%' }}
              >
                <option value="docker">Docker</option>
                <option value="vmware">VMware</option>
                <option value="hyperv">Hyper-V</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>
                Image
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="Docker image (e.g., ubuntu:latest)"
                value={form.image}
                onChange={handleImageChange}
                style={{ width: '100%' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>
                Architecture
              </label>
              <select
                className="form-input"
                value={form.architecture}
                onChange={handleArchitectureChange}
                style={{ width: '100%' }}
              >
                <option value="AMD64">AMD64</option>
                <option value="ARM64">ARM64</option>
              </select>
            </div>
          </div>
          <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: '1fr 1fr' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>
                CPU
              </label>
              <input
                type="number"
                className="form-input"
                value={form.cpu}
                onChange={handleCpuChange}
                style={{ width: '100%' }}
                min="1"
                max="128"
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>
                Memory (MB)
              </label>
              <input
                type="number"
                className="form-input"
                value={form.memory_mb}
                onChange={handleMemoryChange}
                style={{ width: '100%' }}
                min="256"
                max="1048576"
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>
                Disk (GB)
              </label>
              <input
                type="number"
                className="form-input"
                value={form.disk_gb}
                onChange={handleDiskChange}
                style={{ width: '100%' }}
                min="1"
                max="1000"
              />
            </div>
          </div>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
            <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreate}>Create</button>
          </div>
        </div>
      )}

      <button className="btn btn-primary" onClick={() => setShowCreate(!showCreate)}>
        {showCreate ? 'Cancel' : 'Create Sandbox'}
      </button>

      {sandboxes.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-icon">📦</div>
          <h3>No sandboxes yet</h3>
          <p>Create a sandbox environment for cross-OS testing.</p>
        </div>
      ) : (
        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Image</th>
                  <th>Arch</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {sandboxes.map(s => (
                  <tr key={s.id}>
                    <td>{s.id.slice(0, 8)}...</td>
                    <td>{s.name}</td>
                    <td>{s.image}</td>
                    <td>{s.arch}</td>
                    <td><span className={`badge badge-${s.status === 'running' ? 'success' : 'warning'}`}>{s.status}</span></td>
                    <td>{new Date(s.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
