import { useState } from 'react'
import './App.css'

function App() {
  const [url, setUrl] = useState('')
  const [repoData, setRepoData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const parseRepoPath = (input) => {
    // handles Ozan-Ucar/repoview or https://github.com/Ozan-Ucar/repoview
    const cleanInput = input.trim().replace(/\/$/, '')
    if (cleanInput.includes('github.com/')) {
      return cleanInput.split('github.com/')[1]
    }
    return cleanInput
  }

  const handleSearch = async () => {
    if (!url) return
    
    setLoading(true)
    setError(null)
    setRepoData(null)

    const path = parseRepoPath(url)
    
    try {
      const response = await fetch(`https://api.github.com/repos/${path}`)
      if (!response.ok) throw new Error('repo not found')
      
      const data = await response.ok ? await response.json() : null
      setRepoData(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="app-container">
      <header>
        <h1>repoview</h1>
        <p>explore github repositories with deeper insights</p>
      </header>

      <div className="search-section">
        <input 
          type="text" 
          placeholder="owner/repo or github url" 
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        />
        <button onClick={handleSearch} disabled={loading}>
          {loading ? 'searching...' : 'analyze'}
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      {repoData && (
        <div className="result-card">
          <div className="repo-header">
            <img src={repoData.owner.avatar_url} alt="avatar" />
            <div>
              <h2>{repoData.full_name}</h2>
              <p>{repoData.description}</p>
            </div>
          </div>
          <div className="stats-grid">
            <div className="stat-item">
              <span>stars</span>
              <strong>{repoData.stargazers_count}</strong>
            </div>
            <div className="stat-item">
              <span>forks</span>
              <strong>{repoData.forks_count}</strong>
            </div>
            <div className="stat-item">
              <span>language</span>
              <strong>{repoData.language}</strong>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
