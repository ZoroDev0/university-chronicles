
# 🏦 Bank Management System (C)

<!-- uc-header:start -->

<p align="center">
  <img src="https://img.shields.io/badge/College%20project-15131a?style=flat-square" alt="College project">
  <img src="https://img.shields.io/badge/Status-Runs%20locally-5b5650?style=flat-square" alt="Status: Runs locally">
  <img src="https://img.shields.io/badge/C-30363d?style=flat-square" alt="C">
</p>

<p align="center"><a href="../README.md">All projects</a></p>

<!-- uc-header:end -->


A clean, well-documented console-based bank management system implemented in C with secure PIN hashing, account management, and transaction logging.

---

📌 Live demo: Local console application (compile and run locally)

---

## 📚 Table of Contents
- [About](#about)
- [Features](#features)
- [Technologies Used](#technologies-used)
- [Project Structure](#project-structure)
- [Installation](#installation)
- [Usage](#usage)
- [Customization](#customization)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)
- [Contact](#contact)

---

## About
This project is a lightweight bank management system that demonstrates file-based data persistence, secure PIN handling (SHA-256), and common banking operations such as creating accounts, deposits, withdrawals, balance enquiry, and transaction logging.

---

## Features
- Secure PIN handling with SHA-256 hashing and masked input
- Create, read, update, and delete bank accounts
- Deposit and withdrawal operations with validation
- Transaction logging for auditability
- File-based persistence for simple storage (no external DB)
- Simple interest calculation for savings accounts

---

## Technologies Used
- C (ISO C)
- OpenSSL (for SHA-256 hashing)

---

## Project Structure
```
Bank-Management-System/
├─ bank.c               # Main source
├─ accounts.dat         # Binary file storing account records
├─ transactions.log     # Plaintext transaction history
├─ README.md            # Project documentation
```

---

## Installation
Prerequisites:
- GCC (or other C compiler)
- OpenSSL development libraries (for `-lssl -lcrypto`)

Build and run:

```bash
gcc bank.c -o bank.exe -lssl -lcrypto
./bank.exe
```

Notes:
- On macOS you may need to install OpenSSL via Homebrew: `brew install openssl` and use compiler flags pointing to OpenSSL include/lib paths if needed.

---

## Usage
1. Run the compiled binary.
2. Use the interactive menu to create accounts, deposit, withdraw, and view balances.
3. PIN entry is hidden and stored as a SHA-256 hash.

---

## Customization
- Change interest rates or default settings inside `bank.c` constants.
- To switch hashing or storage behaviour edit the corresponding functions in `bank.c`.

---

## Roadmap
- Add optional encrypted storage for account files
- Add a simple GUI or web frontend
- Improve cross-platform input handling for POSIX terminals

---

## Contributing
Contributions are welcome — please fork, create a branch, and open a pull request. Keep changes small and focused.

---

## 📜 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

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
