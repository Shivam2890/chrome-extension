import React, { useState, useEffect } from 'react'

const App = () => {
  const [resumeName, setResumeName] = useState('')
  const [statusMsg, setStatusMsg] = useState('')
  const [analysis, setAnalysis] = useState(null)

  useEffect(() => {
    if (
      typeof chrome !== 'undefined' &&
      chrome.storage &&
      chrome.storage.local
    ) {
      // Get resume and latest analysis
      chrome.storage.local.get(
        ["resume", "latestAnalysis"],
        (result) => {
          if (result.resume && result.resume.name) {
            setResumeName(result.resume.name)
          }

          if (result.latestAnalysis) {
            setAnalysis(result.latestAnalysis)
          }
        }
      )

      // Listen for storage changes
      const handleStorageChange = (changes, areaName) => {
        if (areaName === "local" && changes.latestAnalysis) {
          setAnalysis(changes.latestAnalysis.newValue ?? null)
        }
      }

      chrome.storage.onChanged.addListener(handleStorageChange)

      // Cleanup listener
      return () => {
        chrome.storage.onChanged.removeListener(handleStorageChange)
      }
    }
  }, [])


  //funtion triggered by the input onchange
  function getResume(e) {

    // console.log(e.target.files[0], 'files info')

    //file is for only giving the name and form the fileReader webapi its reads the pdf only
    const file = e.target.files[0]
    if (!file) {
      return
    }

    if (file.type !== 'application/pdf') {
      setStatusMsg('Please select a PDF file.')
      return
    }

    const reader = new FileReader() //a webapi read file content (raw data buffer)

    //2- after browser reads the files asynchronously in the background then only this onload event fire
    reader.onload = function (event) {

      // console.log(event.target.result , 'event of reader onload')

      const pdfIntoString = event.target.result

      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {

        //it store in the devTool of extension(npm run build) in application-extension-local
        chrome.storage.local.set(
          {
            resume: { name: file.name, content: pdfIntoString },
            latestAnalysis: null //Clear the previous analysis from Chrome Storage
          },
          () => {

            console.log('chrome pdfIntoString saved data')

            setResumeName(file.name)
            setAnalysis(null) //Clear the previous analysis from React state

            setStatusMsg('Resume uploaded successfully!')

            setTimeout(() => setStatusMsg('Stored chrome extension'), 3000)
          }
        )

      }

      else {
        //Fallback for development/non-extension context
        setResumeName(file.name)
        setStatusMsg('Resume saved locally (dev mode)!')
        setTimeout(() => setStatusMsg(''), 3000)
      }
    }

    //1 -first it read the file then reader.onload runs
    reader.readAsDataURL(file)
    //readAsDataURL does not give the data sync. the actual data comes in the event obj inside onload
  }

  //1App.jsx
  //2content.js

  return (
    <div className="w-[380px] min-h-[220px] max-h-[600px] bg-slate-950 text-slate-100 p-5 font-sans flex flex-col border border-slate-800 shadow-2xl rounded-lg overflow-y-auto">

      {/* Header */}
      <div className="flex items-center space-x-2 mb-4">
        <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse"></div>

        <h1 className="text-xl font-bold bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
          AI Resume Analyzer
        </h1>
      </div>

      {/* Subtitle */}
      <p className="text-xs text-slate-400 mb-5 leading-relaxed">
        Upload your PDF resume here. Then select job description text on any webpage, click the button to analyze and get your ATS match.
      </p>

      {/* Current File Display */}
      {resumeName ? (
        <div className="mb-4 p-3 bg-emerald-950/40 border border-emerald-800/60 rounded-lg flex items-center justify-between">
          <div className="flex items-center space-x-2 truncate">
            <svg
              className="w-5 h-5 text-emerald-400 shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>

            <span
              className="text-xs font-medium text-emerald-300 truncate"
              title={resumeName}
            >
              {resumeName}
            </span>
          </div>

          <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-semibold border border-emerald-500/30">
            Active
          </span>
        </div>
      ) : (
        <div className="mb-4 p-3 bg-slate-900 border border-dashed border-slate-700 rounded-lg flex items-center justify-center">
          <span className="text-xs text-slate-500 font-medium">
            No resume uploaded yet
          </span>
        </div>
      )}

      {/* File Upload Button */}
      <div className="relative mt-2">
        <label className="w-full flex items-center justify-center px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-semibold rounded-lg cursor-pointer transition-all duration-200 shadow-lg shadow-teal-900/20 border border-emerald-500/30 text-center select-none active:scale-[0.98]">

          <svg
            className="w-4 h-4 mr-2"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
            />
          </svg>

          {resumeName ? 'Replace Resume (PDF)' : 'Upload Resume (PDF)'}

          <input
            type="file"
            accept="application/pdf"
            name="Resume"
            className="hidden"
            onChange={getResume}
          />
        </label>

        {statusMsg && (
          <p className="text-[11px] text-emerald-400 text-center mt-2 animate-fade-in font-medium">
            {statusMsg}
          </p>
        )}
      </div>

      {/* Analysis Results */}
      <div className="mt-5 border-t border-slate-800 pt-4">

        {analysis ? (
          <div className="space-y-5">

            <h2 className="text-lg font-bold text-white">
              Resume Analysis
            </h2>

            {/* ATS Score */}
            <div className="bg-slate-900 p-4 rounded-lg border border-slate-800">
              <p className="text-xs text-slate-400 mb-2">
                ATS Match Score
              </p>

              <p className="text-3xl font-bold text-emerald-400">
                {analysis.ats}
              </p>
            </div>

            {/* Matching Keywords */}
            <div>
              <h3 className="text-sm font-semibold text-emerald-400 mb-2">
                Matching Keywords
              </h3>

              <div className="flex flex-wrap gap-2">
                {Array.isArray(analysis.matchingKeywords) &&
                  analysis.matchingKeywords.length > 0 ? (
                  analysis.matchingKeywords.map((keyword, index) => (
                    <span
                      key={`${keyword}-${index}`}
                      className="text-xs px-2 py-1 rounded-md bg-emerald-950 text-emerald-300 border border-emerald-800"
                    >
                      {keyword}
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">
                    No matching keywords found.
                  </p>
                )}
              </div>
            </div>

            {/* Missing Keywords */}
            <div>
              <h3 className="text-sm font-semibold text-red-400 mb-2">
                Missing Keywords
              </h3>

              <div className="flex flex-wrap gap-2">
                {Array.isArray(analysis.missingKeywords) &&
                  analysis.missingKeywords.length > 0 ? (
                  analysis.missingKeywords.map((keyword, index) => (
                    <span
                      key={`${keyword}-${index}`}
                      className="text-xs px-2 py-1 rounded-md bg-red-950 text-red-300 border border-red-900"
                    >
                      {keyword}
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">
                    No missing keywords found.
                  </p>
                )}
              </div>
            </div>

            {/* AI Suggestions */}
            <div className="bg-slate-900 p-3 rounded-lg border border-slate-800">
              <h3 className="text-sm font-semibold text-teal-400 mb-2">
                AI Improvement Suggestions
              </h3>

              <p className="text-xs text-slate-300 leading-relaxed">
                {analysis.suggestion || 'No suggestions available.'}
              </p>
            </div>

          </div>
        ) : (
          <div className="text-center py-5">
            <p className="text-sm text-slate-400">
              No analysis available yet.
            </p>

            <p className="text-xs text-slate-500 mt-1">
              Select a job description and click Analyze Resume.
            </p>
          </div>
        )}

      </div>

    </div>
  )

}

export default App