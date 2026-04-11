import { useState } from 'react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import './App.css'

const COLORS = ['#58a6ff', '#238636', '#f1e05a', '#f85149', '#8b949e', '#da3633']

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
      const repoRes = await fetch(`https://api.github.com/repos/${path}`)
      if (!repoRes.ok) throw new Error('repo not found')
      const repoJson = await repoRes.json()
      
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

  const getLanguageData = () => {
    if (!languages) return []
    return Object.entries(languages).map(([name, value]) => ({ name, value }))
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
            <section className="result-card chart-container">
              <h3>languages</h3>
              <div style={{ width: '100%', height: 250 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={getLanguageData()}
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {getLanguageData().map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ background: '#161b22', border: '1px solid #30363d', borderRadius: '4px' }}
                      itemStyle={{ color: '#c9d1d9' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="language-legend">
                {getLanguageData().map((lang, index) => (
                  <div key={lang.name} className="legend-item">
                    <span className="dot" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                    {lang.name}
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
