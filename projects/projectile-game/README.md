# 🎯 Projectile Target Practice

<!-- uc-header:start -->

<p align="center">
  <img src="https://img.shields.io/badge/College%20project-15131a?style=flat-square" alt="College project">
  <img src="https://img.shields.io/badge/Status-Live-2f8f5b?style=flat-square" alt="Status: Live">
  <img src="https://img.shields.io/badge/Flask-30363d?style=flat-square" alt="Flask">
  <img src="https://img.shields.io/badge/JavaScript-30363d?style=flat-square" alt="JavaScript">
</p>

<p align="center"><a href="https://projectile-games.vercel.app/"><b>Open the live site</b></a> · <a href="../README.md">All projects</a></p>

<!-- uc-header:end -->


A physics-based educational game that helps students understand projectile motion through interactive simulation and engaging gameplay.

![Game Preview](frontend/assets/Home.png)

## 🚀 Features

- **Interactive Physics Simulation**
  - Real-time trajectory visualization
  - Advanced physics parameters (wind, air resistance)
  - Accurate motion calculations

- **Scoring System**
  - Multiple target zones with different multipliers
  - Score tracking and high score system
  - Progressive difficulty

- **Educational Tools**
  - Real-time parameter adjustments
  - Trajectory analysis
  - Instant feedback on shots

- **Modern UI/UX**
  - Glass morphism design
  - Particle effects
  - Smooth animations
  - Responsive layout

## 🛠️ Technology Stack

### Frontend
- HTML5 Canvas for rendering
- Vanilla JavaScript for game logic
- CSS3 with modern features
  - Glass morphism effects
  - CSS Grid layouts
  - Custom animations

### Backend
- Python Flask API
- Advanced physics calculations
- Real-time trajectory computation

### Libraries
- Particles.js for background effects
- GSAP for animations
- Animate.css for transitions

## 🎮 How to Play

1. **Set Your Parameters**
   - Adjust initial velocity
   - Set launch angle
   - Configure environmental factors

2. **Aim for the Target**
   - Calculate optimal trajectory
   - Consider wind effects
   - Target different scoring zones

3. **Launch and Learn**
   - Watch your projectile's path
   - Analyze the results
   - Adjust for better accuracy

## 🚀 Getting Started

### Prerequisites
- Python 3.9 or higher
- Modern web browser
- npm (optional, for development)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/ZoroDev0/university-chronicles.git
   cd university-chronicles/projects/projectile-game
   ```

2. Install Python dependencies:
   ```bash
   pip install flask flask-cors numpy
   ```

3. Start the backend server:
   ```bash
   cd backend
   python app.py
   ```

4. Start the frontend (using Python's built-in server):
   ```bash
   cd frontend
   python -m http.server 8080
   ```

5. Open in browser:
   ```
   http://localhost:8080/landing.html
   ```

## 📐 Physics Simulation

The game simulates projectile motion with:
- Gravity effects
- Air resistance
- Wind influence
- Multiple environmental factors

### Parameters
- Initial velocity (v0)
- Launch angle (θ)
- Gravity (g)
- Air density (ρ)
- Wind speed and direction
- Projectile mass and radius

### Calculations
- Trajectory computation using numerical integration
- Real-time path prediction
- Collision detection with target zones

## 🎨 Design Features

- **Glass Morphism UI**
  - Transparent panels
  - Blur effects
  - Modern aesthetics

- **Responsive Design**
  - Mobile-friendly layout
  - Adaptive controls
  - Cross-browser compatibility

- **Visual Feedback**
  - Trajectory visualization
  - Score animations
  - Parameter feedback

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request. For major changes, please open an issue first to discuss what you would like to change.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Particles.js for background effects
- GSAP for smooth animations
- Font Awesome for icons
- Google Fonts for typography

## 📞 Contact

**Sasanka** - [@zorodev](https://www.linkedin.com/in/zorodev/)

- 🌐 Portfolio: [zorodev.in](https://zorodev.in/)
- 📸 Instagram: [@zorodev.exe](https://www.instagram.com/zorodev.exe)
- 💻 GitHub: [@ZoroDev0](https://github.com/ZoroDev0)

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
