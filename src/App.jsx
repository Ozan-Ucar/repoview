import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Star, GitFork, Eye, CircleDot, Activity, Clock, Calendar, CheckCircle2, XCircle, HardDrive, Shield, Users, Tag, GitPullRequest, Download } from 'lucide-react'
import { AreaChart, Area, ResponsiveContainer, Tooltip as RechartsTooltip, XAxis } from 'recharts'
import './App.css'

// modern tech color palette
const LANG_COLORS = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  HTML: '#e34c26',
  CSS: '#563d7c',
  Python: '#3572A5',
  Java: '#b07219',
  'C++': '#f34b7d',
  C: '#555555',
  'C#': '#178600',
  PHP: '#4F5D95',
  Ruby: '#701516',
  Go: '#00ADD8',
  Rust: '#dea584',
  Swift: '#F05138',
  Kotlin: '#A97BFF',
  Dart: '#00B4AB',
  Vue: '#41b883',
  React: '#61dafb',
  Svelte: '#ff3e00'
}

function App() {
  const [url, setUrl] = useState('')
  const [repoData, setRepoData] = useState(null)
  const [languages, setLanguages] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [advancedLoading, setAdvancedLoading] = useState(false)
  const [community, setCommunity] = useState(null)
  const [commits, setCommits] = useState([])
  const [contributors, setContributors] = useState([])
  const [releases, setReleases] = useState([])
  const [pullRequests, setPullRequests] = useState([])
  const [activeTab, setActiveTab] = useState('commits')
  const [commitActivity, setCommitActivity] = useState([])

  const parseRepoPath = (input) => {
    const clean = input.trim().replace(/\/$/, '')
    if (clean.includes('github.com/')) {
      return clean.split('github.com/')[1]
    }
    return clean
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
      if (!repoRes.ok) throw new Error('repository not found or private')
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

  // advanced insights fetch
  const fetchAdvanced = async () => {
    if (!repoData || advancedLoading) return
    
    setAdvancedLoading(true)
    const path = repoData.full_name

    try {
      const [commRes, healthRes, activityRes, contribRes, releaseRes, prRes] = await Promise.all([
        fetch(`https://api.github.com/repos/${path}/commits?per_page=5`),
        fetch(`https://api.github.com/repos/${path}/community/profile`, {
          headers: { 'Accept': 'application/vnd.github+json' }
        }),
        fetch(`https://api.github.com/repos/${path}/stats/participation`),
        fetch(`https://api.github.com/repos/${path}/contributors?per_page=5`),
        fetch(`https://api.github.com/repos/${path}/releases?per_page=5`),
        fetch(`https://api.github.com/repos/${path}/pulls?state=open&per_page=5`)
      ])

      const commJson = await commRes.ok ? await commRes.json() : []
      const healthJson = await healthRes.ok ? await healthRes.json() : null
      const actJson = await activityRes.ok ? await activityRes.json() : null
      const contribJson = await contribRes.ok ? await contribRes.json() : []
      const releaseJson = await releaseRes.ok ? await releaseRes.json() : []
      const prJson = await prRes.ok ? await prRes.json() : []
      
      // format commit activity for recharts
      if (actJson && actJson.all) {
        const formattedAct = actJson.all.slice(-12).map((count, i) => ({
          week: `w-${12 - i}`,
          commits: count
        }))
        setCommitActivity(formattedAct)
      }

      setCommits(commJson)
      setContributors(contribJson)
      setReleases(releaseJson)
      setPullRequests(prJson)
      setCommunity(healthJson)
      setShowAdvanced(true)
    } catch (err) {
      console.error('advanced fetch error', err)
    } finally {
      setAdvancedLoading(false)
    }
  }


  const calculateHealthScore = () => {
    if (!repoData) return 0
    let score = 0
    
    // community files check
    if (community) {
      if (community.files?.readme) score += 10
      if (community.files?.license) score += 10
      if (community.files?.contributing) score += 10
      if (community.files?.code_of_conduct) score += 10
    } else {
      score += 20
    }

    // star score
    const stars = repoData.stargazers_count || 0
    if (stars > 10000) score += 30
    else if (stars > 1000) score += 20
    else if (stars > 100) score += 10
    else if (stars > 0) score += 5

    // issue health
    const issues = repoData.open_issues_count || 0
    if (stars > 0) {
      const issueRatio = issues / stars
      if (issueRatio < 0.05) score += 30
      else if (issueRatio < 0.1) score += 20
      else if (issueRatio < 0.2) score += 10
    } else {
      if (issues === 0) score += 30
      else if (issues < 5) score += 20
      else score += 10
    }

    return Math.min(score, 100)
  }

  const handleExport = () => {
    if (!repoData) return
    const exportData = {
      repository: repoData.full_name,
      description: repoData.description,
      stats: {
        stars: repoData.stargazers_count,
        forks: repoData.forks_count,
        watchers: repoData.subscribers_count || repoData.watchers_count,
        open_issues: repoData.open_issues_count
      },
      health_score: calculateHealthScore(),
      languages: languages,
      community: community?.files || {},
      exported_at: new Date().toISOString()
    }
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${repoData.name}_analytics.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric'
    })
  }

  const getLanguageData = () => {
    if (!languages) return { total: 0, list: [] }
    const total = Object.values(languages).reduce((a, b) => a + b, 0)
    const list = Object.entries(languages)
      .map(([name, value]) => ({ 
        name, 
        value, 
        percent: ((value / total) * 100).toFixed(1),
        color: LANG_COLORS[name] || '#8b949e' 
      }))
      .sort((a, b) => b.value - a.value)
    return { total, list }
  }

  const langInfo = getLanguageData()

  // animation variants
  const containerVars = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4, staggerChildren: 0.1 } }
  }
  
  const itemVars = {
    hidden: { opacity: 0, y: 15 },
    visible: { opacity: 1, y: 0 }
  }

  return (
    <div className="app-container">
      <motion.header 
        className="app-header"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1><Activity size={36} color="#3b82f6" /> repoview</h1>
        <p>uncover deep insights for any github repository</p>
      </motion.header>

      <motion.div 
        className="search-container"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
      >
        <div className="search-input-wrapper">
          <Search className="search-icon" size={20} />
          <input 
            className="search-input"
            type="text" 
            placeholder="owner/repo (e.g. facebook/react)" 
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          />
        </div>
        <button className="search-button" onClick={handleSearch} disabled={loading}>
          {loading ? 'analyzing...' : 'analyze'}
        </button>
      </motion.div>

      <AnimatePresence mode="wait">
        {error && (
          <motion.div 
            className="error-message"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
          >
            {error}
          </motion.div>
        )}

        {repoData && !loading && (
          <motion.div 
            className="dashboard-layout"
            variants={containerVars}
            initial="hidden"
            animate="visible"
          >
            {/* main repo info */}
            <motion.section className="glass-card" variants={itemVars}>
              <div className="repo-info-row">
                <img src={repoData.owner.avatar_url} alt="owner avatar" className="repo-avatar" />
                <div className="repo-details">
                  <div className="repo-title-row">
                    <h2>{repoData.full_name}</h2>
                    <span className="badge">{repoData.visibility}</span>
                    <button className="export-btn" onClick={handleExport} title="export analytics as json">
                      <Download size={14} /> export
                    </button>
                  </div>
                  <p className="repo-desc">{repoData.description || 'no description provided'}</p>
                  
                  <div className="topics-list">
                    {repoData.topics?.map(t => <span key={t} className="topic-tag">{t}</span>)}
                  </div>
                </div>
              </div>

              {/* quick stats */}
              <div className="quick-stats">
                <div className="stat-box">
                  <Star className="stat-icon" size={24} />
                  <div className="stat-info">
                    <span className="stat-value">{repoData.stargazers_count.toLocaleString()}</span>
                    <span className="stat-label">stars</span>
                  </div>
                </div>
                <div className="stat-box">
                  <GitFork className="stat-icon" size={24} />
                  <div className="stat-info">
                    <span className="stat-value">{repoData.forks_count.toLocaleString()}</span>
                    <span className="stat-label">forks</span>
                  </div>
                </div>
                <div className="stat-box">
                  <Eye className="stat-icon" size={24} />
                  <div className="stat-info">
                    <span className="stat-value">{repoData.subscribers_count?.toLocaleString() || repoData.watchers_count.toLocaleString()}</span>
                    <span className="stat-label">watchers</span>
                  </div>
                </div>
                <div className="stat-box">
                  <CircleDot className="stat-icon" size={24} />
                  <div className="stat-info">
                    <span className="stat-value">{repoData.open_issues_count.toLocaleString()}</span>
                    <span className="stat-label">issues</span>
                  </div>
                </div>
              </div>
            </motion.section>

            {/* bento grid */}
            <div className="bento-grid">
              {/* languages */}
              <motion.section className="glass-card bento-card" variants={itemVars}>
                <h3><HardDrive size={18} /> languages</h3>
                
                <div className="lang-bar-container">
                  {langInfo.list.map(lang => (
                    <div 
                      key={lang.name} 
                      className="lang-segment" 
                      style={{ width: `${lang.percent}%`, backgroundColor: lang.color }}
                      title={`${lang.name} ${lang.percent}%`}
                    />
                  ))}
                </div>

                <div className="lang-legend">
                  {langInfo.list.slice(0, 6).map(lang => (
                    <div key={lang.name} className="lang-item">
                      <div className="lang-name-col">
                        <span className="lang-dot" style={{ backgroundColor: lang.color }}></span>
                        <span>{lang.name}</span>
                      </div>
                      <span className="lang-percent">{lang.percent}%</span>
                    </div>
                  ))}
                </div>
              </motion.section>

              {/* general info */}
              <motion.section className="glass-card bento-card" variants={itemVars}>
                <h3><Shield size={18} /> repository info</h3>
                <div className="info-list">
                  <div className="info-row">
                    <span className="info-label"><Clock size={16}/> last updated</span>
                    <span className="info-value">{formatDate(repoData.pushed_at)}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label"><Calendar size={16}/> created</span>
                    <span className="info-value">{formatDate(repoData.created_at)}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label"><GitFork size={16}/> default branch</span>
                    <span className="info-value">{repoData.default_branch}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label"><HardDrive size={16}/> size</span>
                    <span className="info-value">{(repoData.size / 1024).toFixed(1)} MB</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label"><Shield size={16}/> license</span>
                    <span className="info-value">{repoData.license?.spdx_id || 'None'}</span>
                  </div>
                </div>
              </motion.section>
            </div>

            {/* advanced insights trigger or content */}
            {!showAdvanced ? (
              <motion.button 
                className="advanced-btn"
                onClick={fetchAdvanced}
                disabled={advancedLoading}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
              >
                {advancedLoading ? 'fetching insights...' : 'reveal advanced insights'}
              </motion.button>
            ) : (
              <motion.div 
                className="bento-grid"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {/* recent commits */}
                <section className="glass-card bento-card">
                  <h3><Activity size={18}/> recent commits</h3>
                  <div className="commit-list">
                    {commits.map(c => (
                      <div key={c.sha} className="commit-item">
                        <span className="commit-msg">{c.commit.message.split('\n')[0]}</span>
                        <div className="commit-meta">
                          <span>{c.commit.author.name}</span>
                          <span>{formatDate(c.commit.author.date)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* top contributors */}
                <section className="glass-card bento-card">
                  <h3><Users size={18}/> top contributors</h3>
                  <div className="contributor-list">
                    {contributors.map(c => (
                      <div key={c.id} className="contributor-item">
                        <img src={c.avatar_url} alt={c.login} className="contrib-avatar" />
                        <div className="contrib-info">
                          <span className="contrib-login">{c.login}</span>
                          <span className="contrib-count">{c.contributions} commits</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

              <motion.div 
                className="bento-grid"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {/* health & activity */}
                <section className="glass-card bento-card">
                  <h3><Shield size={18}/> community health</h3>
                  <div className="health-section-wrapper">
                    <div className="health-dial-container">
                      <svg width="100" height="100" viewBox="0 0 100 100" className="health-svg">
                        <circle className="dial-bg" cx="50" cy="50" r="40" />
                        <motion.circle 
                          className="dial-fg" 
                          cx="50" 
                          cy="50" 
                          r="40" 
                          strokeDasharray="251.2"
                          initial={{ strokeDashoffset: 251.2 }}
                          animate={{ strokeDashoffset: 251.2 - (251.2 * calculateHealthScore()) / 100 }}
                          transition={{ duration: 1.2, ease: "easeOut" }}
                        />
                        <text x="50" y="56" className="dial-text">{calculateHealthScore()}%</text>
                      </svg>
                      <span className="health-score-label">health score</span>
                    </div>

                    <div className="health-checks">
                      <div className={`check-item ${community?.files?.readme ? 'passed' : ''}`}>
                        {community?.files?.readme ? <CheckCircle2 size={16}/> : <XCircle size={16}/>}
                        README
                      </div>
                      <div className={`check-item ${community?.files?.license ? 'passed' : ''}`}>
                        {community?.files?.license ? <CheckCircle2 size={16}/> : <XCircle size={16}/>}
                        License
                      </div>
                      <div className={`check-item ${community?.files?.contributing ? 'passed' : ''}`}>
                        {community?.files?.contributing ? <CheckCircle2 size={16}/> : <XCircle size={16}/>}
                        Contributing
                      </div>
                      <div className={`check-item ${community?.files?.code_of_conduct ? 'passed' : ''}`}>
                        {community?.files?.code_of_conduct ? <CheckCircle2 size={16}/> : <XCircle size={16}/>}
                        Conduct
                      </div>
                    </div>
                  </div>

                  {commitActivity.length > 0 && (
                    <div style={{ marginTop: '24px' }}>
                      <h3 style={{ fontSize: '0.85rem', marginBottom: '12px' }}>12-week commit activity</h3>
                      <div style={{ width: '100%', height: 120 }}>
                        <ResponsiveContainer>
                          <AreaChart data={commitActivity}>
                            <defs>
                              <linearGradient id="colorCommits" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                              </linearGradient>
                            </defs>
                            <XAxis dataKey="week" hide />
                            <RechartsTooltip 
                              contentStyle={{ background: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px' }}
                              itemStyle={{ color: '#f4f4f5' }}
                            />
                            <Area type="monotone" dataKey="commits" stroke="#3b82f6" fillOpacity={1} fill="url(#colorCommits)" />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}

                  <div className="clone-cmd">
                    <span>clone</span>
                    <code>git clone {repoData.clone_url}</code>
                  </div>
                </section>

                {/* tabbed insights */}
                <section className="glass-card bento-card tabbed-card">
                  <div className="tab-header">
                    <button 
                      className={`tab-btn ${activeTab === 'commits' ? 'active' : ''}`}
                      onClick={() => setActiveTab('commits')}
                    >
                      <Activity size={14}/> commits
                    </button>
                    <button 
                      className={`tab-btn ${activeTab === 'prs' ? 'active' : ''}`}
                      onClick={() => setActiveTab('prs')}
                    >
                      <GitPullRequest size={14}/> PRs
                    </button>
                    <button 
                      className={`tab-btn ${activeTab === 'contributors' ? 'active' : ''}`}
                      onClick={() => setActiveTab('contributors')}
                    >
                      <Users size={14}/> contributors
                    </button>
                    <button 
                      className={`tab-btn ${activeTab === 'releases' ? 'active' : ''}`}
                      onClick={() => setActiveTab('releases')}
                    >
                      <Tag size={14}/> releases
                    </button>
                  </div>

                  <div className="tab-content">
                    <AnimatePresence mode="wait">
                      {activeTab === 'commits' && (
                        <motion.div 
                          key="commits"
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 10 }}
                          transition={{ duration: 0.2 }}
                          className="commit-list"
                        >
                          {commits.map(c => (
                            <div key={c.sha} className="commit-item">
                              <span className="commit-msg">{c.commit.message.split('\n')[0]}</span>
                              <div className="commit-meta">
                                <span>{c.commit.author.name}</span>
                                <span>{formatDate(c.commit.author.date)}</span>
                              </div>
                            </div>
                          ))}
                        </motion.div>
                      )}

                      {activeTab === 'prs' && (
                        <motion.div 
                          key="prs"
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 10 }}
                          transition={{ duration: 0.2 }}
                          className="pr-list"
                        >
                          {pullRequests.length > 0 ? (
                            pullRequests.map(pr => (
                              <div key={pr.id} className="pr-item">
                                <span className="pr-title">{pr.title}</span>
                                <div className="pr-meta">
                                  <span>#{pr.number} by {pr.user.login}</span>
                                  <span>{formatDate(pr.created_at)}</span>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="empty-state">
                              <span>no active pull requests</span>
                            </div>
                          )}
                        </motion.div>
                      )}

                      {activeTab === 'contributors' && (
                        <motion.div 
                          key="contributors"
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 10 }}
                          transition={{ duration: 0.2 }}
                          className="contributor-list"
                        >
                          {contributors.map(c => (
                            <div key={c.id} className="contributor-item">
                              <img src={c.avatar_url} alt={c.login} className="contrib-avatar" />
                              <div className="contrib-info">
                                <span className="contrib-login">{c.login}</span>
                                <span className="contrib-count">{c.contributions} commits</span>
                              </div>
                            </div>
                          ))}
                        </motion.div>
                      )}

                      {activeTab === 'releases' && (
                        <motion.div 
                          key="releases"
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 10 }}
                          transition={{ duration: 0.2 }}
                          className="release-list"
                        >
                          {releases.length > 0 ? (
                            releases.map(r => (
                              <div key={r.id} className="release-item">
                                <div className="release-header">
                                  <span className="release-tag">{r.tag_name}</span>
                                  <span className="release-date">{formatDate(r.published_at)}</span>
                                </div>
                                {r.name && <span className="release-name">{r.name}</span>}
                              </div>
                            ))
                          ) : (
                            <div className="empty-state">
                              <span>no releases found</span>
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </section>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default App
