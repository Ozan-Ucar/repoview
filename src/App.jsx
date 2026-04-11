import { useState } from 'react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import './App.css'

const COLORS = ['#58a6ff', '#238636', '#f1e05a', '#f85149', '#8b949e', '#da3633']

function App() {
  const [url, setUrl] = useState('')
  const [repoData, setRepoData] = useState(null)
  const [languages, setLanguages] = useState(null)
  const [loading, setLoading] = useState(false)
  const [advancedLoading, setAdvancedLoading] = useState(false)
  const [error, setError] = useState(null)
  
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [community, setCommunity] = useState(null)
  const [commits, setCommits] = useState([])
  const [contributorsCount, setContributorsCount] = useState(0)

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
    setShowAdvanced(false)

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

  const fetchAdvanced = async () => {
    if (!repoData || advancedLoading) return
    
    setAdvancedLoading(true)
    const path = repoData.full_name

    try {
      const [commRes, healthRes, contribRes] = await Promise.all([
        fetch(`https://api.github.com/repos/${path}/commits?per_page=5`),
        fetch(`https://api.github.com/repos/${path}/community/profile`, {
          headers: { 'Accept': 'application/vnd.github+json' }
        }),
        fetch(`https://api.github.com/repos/${path}/contributors?per_page=1&anon=true`)
      ])

      const commJson = await commRes.ok ? await commRes.json() : []
      const healthJson = await healthRes.ok ? await healthRes.json() : null
      
      // extract total contributors from header
      const linkHeader = contribRes.headers.get('link')
      if (linkHeader) {
        const match = linkHeader.match(/page=(\d+)>; rel="last"/)
        if (match) setContributorsCount(match[1])
      } else {
        const cData = await contribRes.json()
        setContributorsCount(cData.length)
      }

      setCommits(commJson)
      setCommunity(healthJson)
      setShowAdvanced(true)
    } catch (err) {
      console.error('advanced fetch failed', err)
    } finally {
      setAdvancedLoading(false)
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
              <div className="header-text">
                <div className="title-row">
                  <h2>{repoData.full_name}</h2>
                  <span className="visibility-badge">{repoData.visibility}</span>
                </div>
                <p>{repoData.description || 'no description provided'}</p>
                {repoData.homepage && (
                  <a href={repoData.homepage} target="_blank" rel="noreferrer" className="homepage-link">
                    {repoData.homepage.replace(/^https?:\/\//, '')}
                  </a>
                )}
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
              <div style={{ width: '100%', height: 180 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={getLanguageData()} innerRadius={45} outerRadius={60} paddingAngle={5} dataKey="value">
                      {getLanguageData().map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ background: '#161b22', border: '1px solid #30363d', fontSize: '11px' }}
                      itemStyle={{ color: '#c9d1d9' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="language-legend">
                {getLanguageData().slice(0, 5).map((lang, index) => (
                  <div key={lang.name} className="legend-item">
                    <span className="dot" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                    <span className="lang-name">{lang.name}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="result-card">
              <h3>repository info</h3>
              <div className="info-list">
                <div className="info-item">
                  <span>size</span>
                  <strong>{(repoData.size / 1024).toFixed(2)} MB</strong>
                </div>
                <div className="info-item">
                  <span>default branch</span>
                  <strong>{repoData.default_branch}</strong>
                </div>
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

          {!showAdvanced ? (
            <div className="advanced-trigger">
              <button className="secondary-btn" onClick={fetchAdvanced} disabled={advancedLoading}>
                {advancedLoading ? 'fetching insights...' : 'show advanced insights'}
              </button>
            </div>
          ) : (
            <div className="advanced-grid">
               <section className="result-card">
                <h3>community & health</h3>
                <div className="health-score">
                  <div className="score-ring">{community?.health_percentage || 0}%</div>
                  <div className="score-text">
                    <p>documentation score</p>
                    <small>{contributorsCount} contributors</small>
                  </div>
                </div>
                <div className="check-list">
                  <div className={`check-item ${community?.files.readme ? 'checked' : ''}`}>readme</div>
                  <div className={`check-item ${community?.files.license ? 'checked' : ''}`}>license</div>
                  <div className={`check-item ${community?.files.contributing ? 'checked' : ''}`}>contributing</div>
                  <div className={`check-item ${community?.files.code_of_conduct ? 'checked' : ''}`}>conduct</div>
                </div>
                <div className="clone-box">
                  <span>clone</span>
                  <code>git clone {repoData.clone_url}</code>
                </div>
              </section>

              <section className="result-card">
                <h3>recent activity</h3>
                <div className="commit-list">
                  {commits.map(c => (
                    <div key={c.sha} className="commit-item">
                      <div className="commit-main">
                        <span className="commit-msg">{c.commit.message.split('\n')[0]}</span>
                        <small className="commit-author">by {c.commit.author.name}</small>
                      </div>
                      <span className="commit-date">{formatDate(c.commit.author.date)}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default App
