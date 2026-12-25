# Regex Forge - Regex Tester Web Application

<!-- uc-header:start -->

<p align="center">
  <img src="https://img.shields.io/badge/College%20project-15131a?style=flat-square" alt="College project">
  <img src="https://img.shields.io/badge/Status-Live-2f8f5b?style=flat-square" alt="Status: Live">
  <img src="https://img.shields.io/badge/HTML-30363d?style=flat-square" alt="HTML">
  <img src="https://img.shields.io/badge/CSS-30363d?style=flat-square" alt="CSS">
  <img src="https://img.shields.io/badge/JavaScript-30363d?style=flat-square" alt="JavaScript">
</p>

<p align="center"><a href="https://regex-forge.vercel.app/"><b>Open the live site</b></a> · <a href="../README.md">All projects</a></p>

<p align="center"><img src="docs/media/screenshot.jpg" width="100%" alt="regex-forge screenshot"></p>

<!-- uc-header:end -->


A visually striking, fully responsive regex testing web app built with pure HTML, CSS, and vanilla JavaScript. It includes live highlighting, saved patterns, replacement preview, beginner-friendly explanations, performance insights, and shareable URLs.

---

## 🚀 Live Demo

Live at **[regex-forge.vercel.app](https://regex-forge.vercel.app/)**. It is a static site, so you can also open `index.html` locally or serve the folder with any static server.

---

## 📋 Table of Contents

- [Features](#-features)
- [Technologies Used](#-technologies-used)
- [Project Structure](#-project-structure)
- [Installation](#-installation)
- [Usage](#-usage)
- [Customization](#-customization)
- [Responsive Behavior](#-responsive-behavior)
- [Contributing](#-contributing)
- [License](#-license)
- [Contact](#-contact)

---

## ✨ Features

### Core Features
- **Live Regex Testing** - See matches update instantly as you type
- **Match Highlighting** - Highlight matched text directly inside the test playground
- **Regex Flags** - Toggle `g`, `i`, `m`, and `s` flags with immediate feedback
- **Replace Preview** - Test replacement strings live with group references like `$1` and `$&`
- **Batch Test Cases** - Add multiple test strings and validate them independently
- **Saved Regex Library** - Save patterns locally and reuse them later

### Developer Tools
- **Regex Explanation Engine** - Breaks down literals, classes, quantifiers, anchors, and groups in simple English
- **Performance Insights** - Displays match count and execution time using `performance.now()`
- **Error Detection** - Shows friendly messages for invalid regex patterns
- **Copy / Share Tools** - Copy the regex or generate a shareable URL with query parameters
- **Cheat Sheet Sidebar** - Quick-insert patterns for email, phone, URL, and numbers
- **Python-Style Mode** - Simulates a few Python regex differences where possible

### Bonus UX
- **Neo-Brutalist Warm Theme** - Bold borders, hard shadows, and warm cream/orange tones
- **Dark Mode** - Toggle between light and dark themes
- **Keyboard Shortcuts** - Faster workflow for power users
- **Responsive Layout** - Optimized for desktop, tablet, and mobile screens

---

## 🛠 Technologies Used

### Frontend
| Technology | Purpose |
|------------|---------|
| HTML5 | Semantic page structure |
| CSS3 | Neo-brutalist layout, responsive styling, and animations |
| JavaScript (ES6+) | State management, regex execution, and UI updates |

### Browser APIs
| API | Purpose |
|-----|---------|
| `localStorage` | Persist saved regex patterns and theme preferences |
| `performance.now()` | Measure regex execution time |
| `URLSearchParams` | Build and restore shareable app state |
| Clipboard API | Copy regex, replacement, and share URL |

### Design
- **Primary Background**: Warm cream and beige gradients
- **Accent Color**: Orange-red highlight tones
- **Typography**: Space Grotesk for UI, IBM Plex Mono for code-like surfaces
- **Style Direction**: Neo-brutalism with thick borders and hard shadows

---

## 📁 Project Structure

```text
regex-tester/
├── index.html        # Main application markup
├── style.css         # Warm neo-brutalist UI styles
├── script.js         # Regex engine, storage, and UI behavior
├── README.md         # Project documentation
└── favicon.ico       # Browser favicon
```

---

## 🚀 Installation

### Prerequisites
- A modern web browser such as Chrome, Firefox, Safari, or Edge
- A local static server, optional but recommended

### Steps

1. **Clone or download the project**
   ```bash
   git clone https://github.com/ZoroDev0/university-chronicles.git
   cd university-chronicles/projects/regex-forge
   ```

2. **Start a local server**

   Using Python:
   ```bash
   python -m http.server 3000
   ```

   Using Node.js:
   ```bash
   npx serve
   ```

   Using VS Code Live Server:
   - Install the Live Server extension
   - Right-click `index.html`
   - Select Open with Live Server

3. **Open the app**
   ```text
   http://localhost:3000
   ```

---

## 💻 Usage

### Regex Input
- Type a regex pattern in the main input field
- Toggle flags using the `g`, `i`, `m`, and `s` buttons
- Switch between JavaScript and Python-style modes

### Live Testing
- Enter sample text in the playground
- Matches are highlighted instantly
- Match count and execution time update in real time

### Replacement Mode
- Enter a replacement string in the replace panel
- Use capture groups like `$1`, `$2`, and `$&`
- View the substituted result instantly

### Test Cases
- Add multiple test cases with different expectations
- Mark each test string as should-match or should-not-match
- Validate them individually with pass/fail feedback

### Saved Patterns
- Click Save to store the current pattern in localStorage
- Reuse saved patterns later with one click
- Delete patterns you no longer need

### Sharing
- Copy the regex directly to the clipboard
- Share the current app state through the generated URL
- The URL preserves pattern, flags, text, replacement, theme, and language mode

---

## 🎨 Customization

### Changing Theme Colors
Edit the CSS variables in `style.css`:
```css
:root {
  --bg: #f7e9d5;
  --accent: #e46e2e;
  --border: #17120f;
}
```

### Changing Typography
Update the font imports at the top of `style.css`:
```css
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700&family=IBM+Plex+Mono:wght@400;500;600;700&display=swap');
```

### Updating Default Regex State
Edit the initial values in `script.js`:
- `state.pattern`
- `state.text`
- `state.replacement`
- `state.language`
- `state.flags`

### Adding More Cheat Sheet Items
Add new buttons inside the cheat sheet section in `index.html` and provide:
- `data-pattern`
- `data-sample`

---

## 📱 Responsive Behavior

| Breakpoint | Behavior |
|------------|----------|
| `≤1180px` | Sidebar columns stack into a single vertical layout |
| `≤760px` | Inputs and helper controls compress for mobile screens |
| Small screens | Cards expand to full width and controls stack cleanly |

---

## 🤝 Contributing

Contributions are welcome. A simple workflow is:

1. Fork the repository
2. Create a feature branch
   ```bash
   git checkout -b feature/amazing-update
   ```
3. Commit your changes
   ```bash
   git commit -m "Add amazing update"
   ```
4. Push to the branch
   ```bash
   git push origin feature/amazing-update
   ```
5. Open a pull request

---

## 📜 License

This project is provided as part of a case study and can be adapted for personal or educational use.

---

## 📞 Contact

**Zoro Dev**

- GitHub: [@ZoroDev0](https://github.com/ZoroDev0)
- Portfolio: [zorodev.in](https://zorodev.in/)
- Instagram: [@zorodev.exe](https://www.instagram.com/zorodev.exe)

---

## 🙏 Acknowledgments

- Regex references and syntax conventions inspired by common developer tooling
- Warm neo-brutalist presentation influenced by modern utility dashboards
- Built entirely with HTML, CSS, and vanilla JavaScript

---

<p align="center">
  Made with ❤️ for developers
</p>

<!-- uc-footer:start -->

---

<p align="center"><a href="../README.md">← All projects</a> · <a href="../../README.md">University Chronicles</a> · Made by <a href="https://github.com/ZoroDev0">Zoro</a></p>

<!-- uc-footer:end -->
