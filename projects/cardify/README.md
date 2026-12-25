# Cardify - Premium Digital Identity Card

<!-- uc-header:start -->

<p align="center">
  <img src="https://img.shields.io/badge/College%20project-15131a?style=flat-square" alt="College project">
  <img src="https://img.shields.io/badge/Status-Live-2f8f5b?style=flat-square" alt="Status: Live">
  <img src="https://img.shields.io/badge/React-30363d?style=flat-square" alt="React">
  <img src="https://img.shields.io/badge/Vite-30363d?style=flat-square" alt="Vite">
</p>

<p align="center"><a href="https://cardify-apps.vercel.app/"><b>Open the live site</b></a> · <a href="../README.md">All projects</a></p>

<!-- uc-header:end -->


![Cardify](./public/preview.png)

A modern, fully responsive digital identity card application with neumorphic design, QR code generation, and vCard export functionality. Perfect for professionals, portfolios, and digital networking.

---

## 🎯 Live Demo

[View Live Demo](https://cardify-apps.vercel.app/)

---

## 📋 Table of Contents

- [Features](#-features)
- [Technologies Used](#-technologies-used)
- [Project Structure](#-project-structure)
- [Installation](#-installation)
- [Usage](#-usage)
- [Customization](#-customization)
- [Screenshots](#-screenshots)
- [Contributing](#-contributing)
- [License](#-license)
- [Contact](#-contact)

---

## ✨ Features

### Core Features
- **Premium Neumorphic Design** - Soft depth, subtle shadows, and modern UI aesthetics
- **Dark Mode Interface** - Eye-friendly dark theme with warm accent colors
- **Striped Background** - Inspired by Aceternity UI for visual sophistication
- **Fully Responsive** - Optimized for desktop, tablet, and mobile devices

### Interactive Elements
- **Editable Profile** - Update name, role, email, GitHub, and LinkedIn in real-time
- **QR Code Generation** - Encoded vCard data for instant contact sharing
- **vCard Download** - Export profile as `.vcf` file for contact import
- **Local Storage** - Profile data persists across sessions
- **Smooth Animations** - Framer Motion interactions for polished UX

### Design Highlights
- **Glassmorphism Effects** - Modern frosted glass UI elements
- **Warm Accents** - Strategic color highlights for visual appeal
- **Custom Styling** - Tailwind CSS for rapid, consistent design
- **Hover Effects** - Interactive states on all clickable elements
- **Form Validation** - Smart input handling and feedback

---

## 🛠 Technologies Used

### Frontend
| Technology | Purpose |
|------------|---------|
| React (JSX) | UI components and state management |
| Tailwind CSS | Utility-first styling framework |
| Framer Motion | Smooth animations and transitions |
| qrcode.react | QR code generation |
| Vite | Fast build tool and dev server |

### Development
| Tool | Purpose |
|------|---------|
| npm | Package management |
| ESLint | Code quality and consistency |
| Vite Config | Build optimization |

### Design System
- **Primary Color**: Warm accents with dark theme
- **Background**: Dark with subtle stripe pattern
- **Font**: System font stack for optimal readability

---

## 📁 Project Structure

```
cardify/
├── src/
│   ├── components/
│   │   ├── BackgroundManager.js    # Striped background renderer
│   │   ├── DigitalCard.jsx         # Main card display component
│   │   └── ProfileForm.jsx         # Editable profile form
│   ├── App.jsx                      # Root application component
│   ├── main.jsx                     # React entry point
│   ├── index.css                    # Global styles
│   └── assets/                      # Images and static files
├── public/                          # Static assets
├── index.html                       # HTML entry point
├── package.json                     # Dependencies and scripts
├── vite.config.js                   # Vite configuration
├── eslint.config.js                 # ESLint configuration
├── README.md                        # Project documentation
└── .gitignore                       # Git ignore rules
```

---

## 🚀 Installation

### Prerequisites
- Node.js 14+ and npm installed
- A modern web browser
- Git installed

### Steps

1. **Clone the repository**
   ```bash
   git clone https://github.com/ZoroDev0/university-chronicles.git
   cd university-chronicles/projects/cardify
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run development server**
   ```bash
   npm run dev
   ```

4. **Open in browser**
   ```
   http://localhost:5173
   ```

5. **Build for production**
   ```bash
   npm run build
   ```

---

## 💻 Usage

### Editing Your Profile
1. Click on any field in the form to edit your information
2. Update your:
   - Full Name
   - Professional Role
   - Email Address
   - GitHub Profile URL
   - LinkedIn Profile URL
3. Changes are automatically saved to browser storage

### Sharing Your Card
- **QR Code** - Display the QR code to others for instant contact import
- **vCard Export** - Click the download button to export as `.vcf` file
- **URL Sharing** - Share the application link with your profile data

### QR Code Functionality
- Encodes complete vCard data (v3.0 format)
- Compatible with all major contact import tools
- Automatically updates when profile changes

---

## 🎨 Customization

### Modifying the Background Pattern
Update `BackgroundManager.js`:
```javascript
// Change stripe width, spacing, or pattern
const stripeWidth = 2; // pixels
const stripeSpacing = 10; // pixels
```

### Adjusting Card Layout
Edit `DigitalCard.jsx`:
- Customize card dimensions
- Modify shadow effects
- Adjust spacing and padding
- Update accent placements

### Adding New Profile Fields
1. Update the form in `ProfileForm.jsx`
2. Add the field to state management
3. Include in vCard generation in `DigitalCard.jsx`
4. Update localStorage persistence

---

## 📱 Responsive Breakpoints

| Breakpoint | Target Devices |
|------------|----------------|
| `≥1024px` | Desktop and large laptops |
| `768px-1023px` | Tablets and medium devices |
| `480px-767px` | Mobile phones |
| `<480px` | Small phones |

---


## 🤝 Contributing

Contributions are welcome! Here's how you can help:

1. **Fork the repository**
2. **Create a feature branch**
   ```bash
   git checkout -b feature/AmazingFeature
   ```
3. **Commit your changes**
   ```bash
   git commit -m 'Add some AmazingFeature'
   ```
4. **Push to the branch**
   ```bash
   git push origin feature/AmazingFeature
   ```
5. **Open a Pull Request**

---

## 📜 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 📞 Contact

**Sasanka** - [@zorodev](https://www.linkedin.com/in/zorodev/)

- 🌐 Portfolio: [zorodev.in](https://zorodev.in/)
- 📸 Instagram: [@zorodev.exe](https://www.instagram.com/zorodev.exe)
- 💻 GitHub: [@ZoroDev0](https://github.com/ZoroDev0)


## 🙏 Acknowledgments

- [React](https://react.dev/) for the UI library
- [Tailwind CSS](https://tailwindcss.com/) for styling
- [Framer Motion](https://www.framer.com/motion/) for animations
- [Aceternity UI](https://aceternity.com/) for design inspiration
- [Vite](https://vitejs.dev/) for the build tool

---


<p align="center">
  Made with ❤️ by <a href="https://zorodev.in/">Zoro</a>
</p>

<p align="center">
  ⭐ Star this repository if you found it helpful!
</p>

<!-- uc-footer:start -->

---

<p align="center"><a href="../README.md">← All projects</a> · <a href="../../README.md">University Chronicles</a> · Made by <a href="https://github.com/ZoroDev0">Zoro</a></p>

<!-- uc-footer:end -->
