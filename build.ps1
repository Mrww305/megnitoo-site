$ErrorActionPreference = "Stop"
$base = "C:\Users\sajid\megnitoo-site"

function New-Page {
  param([string]$Title, [string]$SectionFile, [string]$OutFile, [bool]$IncludeScript)

  $section = [System.IO.File]::ReadAllText((Join-Path $base $SectionFile))

  $head = @"
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="color-scheme" content="dark" />
    <meta name="description" content="Megnitoo &mdash; an AI, machine learning and DevOps incubator training underprivileged youth in Pakistan." />
    <link rel="icon" href="data:," />
    <title>Megnitoo &mdash; $Title</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=IBM+Plex+Mono:wght@400;500;600&family=Public+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
    <link rel="stylesheet" href="style.css" />
    <style>
      /* per-page ambient canvas styles */
      .ambient-canvas { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: -2; opacity: 0.85; }
      .hero .ambient-canvas { display: none; }
    </style>
  </head>
  <body>
    <div id="progress" aria-hidden="true"></div>
    
    <nav class="rail" aria-label="Site navigation">
      <span>Navigate</span>
      <a href="index.html" data-rail="start">Home</a>
      <a href="tracks.html" data-rail="tracks">Tracks</a>
      <a href="ml-lab.html" data-rail="ml-lab">ML lab</a>
      <a href="pipeline.html" data-rail="pipeline">Pipeline</a>
      <a href="prompt-lab.html" data-rail="prompt-lab">Prompt lab</a>
      <a href="journey.html" data-rail="journey">Journey</a>
      <a href="faq.html" data-rail="faq">FAQ</a>
    </nav>

    <canvas id="ambient-canvas" class="ambient-canvas" aria-hidden="true"></canvas>
    <script src="ambient.js"></script>

"@

  $scriptTag = ""
  if ($IncludeScript) { $scriptTag = '<script src="script.js"></script>' }

  $footer = @"
<footer>
  <span><strong style="color:var(--text);font-family:var(--font-display)">Megnitoo</strong> &mdash; AI, machine learning &amp; DevOps incubator for underprivileged youth in Pakistan.</span>
  <span class="mono">
    <a href="index.html">Home</a> &middot;
    <a href="tracks.html">Tracks</a> &middot;
    <a href="ml-lab.html">ML lab</a> &middot;
    <a href="pipeline.html">Pipeline</a> &middot;
    <a href="prompt-lab.html">Prompt lab</a> &middot;
    <a href="journey.html">Journey</a> &middot;
    <a href="faq.html">FAQ</a> &middot;
    <a href="https://megnitoo.com/" target="_blank" rel="noopener">megnitoo.com</a> &middot;
    <a href="tel:+923119999978">0311 9999978</a>
  </span>
</footer>
"@

  $html = $head + "`n" + $section + "`n" + $footer + "`n" + $scriptTag + "</body></html>"
  [System.IO.File]::WriteAllText((Join-Path $base $OutFile), $html)
  Write-Output "Created $OutFile (script=$IncludeScript)"
}

# Generate all pages - script.js only on index (hero constellation)
# ambient.js runs on every page (shared scroll/reveal/rail + unique ambient animation)
New-Page -Title "Home" -SectionFile "hero.txt" -OutFile "index.html" -IncludeScript $true
New-Page -Title "Tracks" -SectionFile "tracks.txt" -OutFile "tracks.html" -IncludeScript $false
New-Page -Title "ML Lab" -SectionFile "ml-lab.txt" -OutFile "ml-lab.html" -IncludeScript $false
New-Page -Title "Pipeline" -SectionFile "pipeline.txt" -OutFile "pipeline.html" -IncludeScript $false
New-Page -Title "Prompt Lab" -SectionFile "prompt-lab.txt" -OutFile "prompt-lab.html" -IncludeScript $false
New-Page -Title "Journey" -SectionFile "journey.txt" -OutFile "journey.html" -IncludeScript $false
New-Page -Title "FAQ" -SectionFile "faq.txt" -OutFile "faq.html" -IncludeScript $false