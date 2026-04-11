import { useState } from 'react'
import './App.css'

function App() {
  const [url, setUrl] = useState('')
  const [repoData, setRepoData] = useState(null)
  const [languages, setLanguages] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const parseRepoPath = (input) => {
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
    setLanguages(null)

    const path = parseRepoPath(url)
    
    try {
      // fetch repo main data
      const repoRes = await fetch(`https://api.github.com/repos/${path}`)
      if (!repoRes.ok) throw new Error('repo not found')
      const repoJson = await repoRes.json()
      
      // fetch language breakdown
      const langRes = await fetch(repoJson.languages_url)
      const langJson = await langRes.ok ? await langRes.json() : {}

      setRepoData(repoJson)
      setLanguages(langJson)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString()
  }

  return (
    <div className="app-container">
      <header>
        <h1>repoview</h1>
        <p>quick stats for any repository</p>
      </header>

      <div className="search-section">
        <input 
          type="text" 
          placeholder="owner/repo" 
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        />
        <button onClick={handleSearch} disabled={loading}>
          {loading ? '...' : 'analyze'}
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      {repoData && (
        <div className="dashboard">
          <section className="main-info result-card">
            <div className="repo-header">
              <img src={repoData.owner.avatar_url} alt="avatar" />
              <div>
                <h2>{repoData.full_name}</h2>
                <p>{repoData.description || 'no description provided'}</p>
                <div className="topics">
                  {repoData.topics?.map(topic => (
                    <span key={topic} className="topic-tag">{topic}</span>
                  ))}
                </div>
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
                <span>watchers</span>
                <strong>{repoData.subscribers_count || repoData.watchers_count}</strong>
              </div>
              <div className="stat-item">
                <span>open issues</span>
                <strong>{repoData.open_issues_count}</strong>
              </div>
            </div>
          </section>

          <div className="details-grid">
            <section className="result-card">
              <h3>languages</h3>
              <div className="language-list">
                {languages && Object.entries(languages).map(([lang, bytes]) => (
                  <div key={lang} className="lang-row">
                    <span>{lang}</span>
                    <span>{Math.round(bytes / 1024)} KB</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="result-card">
              <h3>maintenance</h3>
              <div className="info-list">
                <div className="info-item">
                  <span>license</span>
                  <strong>{repoData.license?.name || 'none'}</strong>
                </div>
                <div className="info-item">
                  <span>last update</span>
                  <strong>{formatDate(repoData.pushed_at)}</strong>
                </div>
                <div className="info-item">
                  <span>created</span>
                  <strong>{formatDate(repoData.created_at)}</strong>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
