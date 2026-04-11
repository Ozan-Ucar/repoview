import { useState } from 'react'
import './App.css'

function App() {
  const [url, setUrl] = useState('')

  const handleSearch = () => {
    console.log('searching for:', url)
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
        />
        <button onClick={handleSearch}>analyze</button>
      </div>
    </div>
  )
}

export default App
