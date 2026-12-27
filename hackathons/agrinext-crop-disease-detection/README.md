# ![AgriNext Logo](asset/favicon.svg) AgriNext - AI Crop Disease Detection

<!-- uc-header:start -->

<p align="center">
  <img src="https://img.shields.io/badge/Hackathon-International%20Symposium%202025%20%C2%B7%203rd%20place-6b3fa0?style=flat-square" alt="Hackathon: International Symposium 2025 · 3rd place">
  <img src="https://img.shields.io/badge/Team-AgriNext-15131a?style=flat-square" alt="Team AgriNext">
  <img src="https://img.shields.io/badge/Status-Live-2f8f5b?style=flat-square" alt="Status: Live">
  <img src="https://img.shields.io/badge/Streamlit-30363d?style=flat-square" alt="Streamlit">
  <img src="https://img.shields.io/badge/TensorFlow-30363d?style=flat-square" alt="TensorFlow">
</p>

<p align="center"><a href="https://agrinext.streamlit.app/"><b>Open the live site</b></a> · <a href="../README.md">All hackathon projects</a></p>

<!-- uc-header:end -->


> Empowering farmers with instant crop disease detection using artificial intelligence

## 📋 Overview

AgriNext is an AI-powered web application that helps farmers identify crop diseases from images of plant leaves. The application uses deep learning to analyze uploaded images and provides instant disease diagnosis along with tailored treatment recommendations.

## ✨ Features

- **Instant Disease Detection**: Upload crop leaf images and get results in seconds
- **High Accuracy**: Model trained on thousands of images with 95%+ accuracy
- **Treatment Recommendations**: Receive customized treatment suggestions
- **User-Friendly Interface**: Clean, intuitive design accessible on all devices
- **Multi-Crop Support**: Detection for 38+ diseases across various crop types

## 🛠️ Technologies Used

- **Frontend**: Streamlit, HTML, CSS
- **Backend**: Python, TensorFlow, Keras
- **AI/ML**: Convolutional Neural Networks (CNN)
- **Image Processing**: PIL, NumPy
- **Data Visualization**: Streamlit components

## 🔍 Supported Crops & Diseases

The model can detect 38+ different classes of plant diseases including:

- Apple (Apple scab, Black rot, Cedar apple rust)
- Tomato (Early blight, Late blight, Leaf mold, Septoria leaf spot)
- Potato (Early blight, Late blight)
- Corn (Common rust, Northern Leaf Blight)
- Grape (Black rot, Esca/Black Measles)
- And many more...

## 🔧 Installation

### Prerequisites
- Python 3.9 to 3.11 (TensorFlow 2.15 does not support newer versions)
- pip package manager

### Setup Instructions

1. Clone the repository:
   ```bash
   git clone https://github.com/ZoroDev0/university-chronicles.git
   cd university-chronicles/hackathons/agrinext-crop-disease-detection
   ```

2. Create a virtual environment (optional but recommended):
   ```bash
   python -m venv venv
   source venv/bin/activate   # On Windows: venv\Scripts\activate
   ```

3. Install dependencies (Python 3.11 or newer; tested on 3.14 with TensorFlow 2.22):
   ```bash
   pip install -r requirements.txt
   ```
   To run the training and test notebooks too, install `requirements-notebooks.txt` instead.

4. The trained model, `trained_plant_disease_model_save.keras`, is already in this folder.

5. Run the application:
   ```bash
   streamlit run main.py
   ```

6. Open your browser and navigate to:
   ```
   http://localhost:8501
   ```

## 💻 Usage

1. Navigate to the **Disease Recognition** page
2. Upload a clear image of the crop leaf
3. Click on **Analyze Image** to process
4. View the disease detection results and treatment recommendations
5. Explore sample images to test the functionality

## 📊 Dataset

This project uses the **New Plant Diseases Dataset** from Kaggle, which includes:
- 38 different classes of healthy and diseased plant images
- Over 20,000 training images across various crop types
- Clean, high-quality leaf images for optimal training

[Dataset Source on Kaggle](https://www.kaggle.com/datasets/vipoooool/new-plant-diseases-dataset/data)

## 🔮 Future Roadmap

- [ ] Mobile app deployment for Android and iOS
- [ ] Offline functionality for use in areas with limited connectivity
- [ ] Support for regional Indian languages
- [ ] IoT integration for automated monitoring
- [ ] Weather data integration for context-aware recommendations

## 📷 Screenshots

<table>
  <tr>
    <td><img src="asset/screenshots/home.png" alt="Home Page" width="400"/></td>
    <td><img src="asset/screenshots/detection.png" alt="Disease Detection" width="400"/></td>
  </tr>
  <tr>
    <td><img src="asset/screenshots/results.png" alt="Detection Results" width="400"/></td>
    <td><img src="asset/screenshots/about.png" alt="About Page" width="400"/></td>
  </tr>
</table>


## 👨‍💻 Author

- **Sasanka Sekhar Kundu** - B.Tech, Computer Science
  - [GitHub](https://github.com/ZoroDev0)
  - [LinkedIn](https://www.linkedin.com/in/zorodev)
  - Email: zorodev.exe@gmail.com

## 🙏 Acknowledgements

- [New Plant Diseases Dataset](https://www.kaggle.com/datasets/vipoooool/new-plant-diseases-dataset) creators
- [Streamlit](https://streamlit.io/) for the incredible web app framework
- [TensorFlow](https://www.tensorflow.org/) team for the deep learning tools
- [Bootstrap Icons](https://icons8.com/) for the beautiful icons

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

<p align="center">Made with ❤️ to empower Indian farmers</p>

<!-- uc-footer:start -->

---

<p align="center"><a href="../README.md">← All hackathon projects</a> · <a href="../../README.md">University Chronicles</a> · Made by <a href="https://github.com/ZoroDev0">Zoro</a></p>

<!-- uc-footer:end -->
