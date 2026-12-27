
# 🏦 Bank Management System (C)

<!-- uc-header:start -->

<p align="center">
  <img src="https://img.shields.io/badge/College%20project-15131a?style=flat-square" alt="College project">
  <img src="https://img.shields.io/badge/Status-Runs%20locally-5b5650?style=flat-square" alt="Status: Runs locally">
  <img src="https://img.shields.io/badge/C-30363d?style=flat-square" alt="C">
</p>

<p align="center"><a href="../README.md">All projects</a></p>

<!-- uc-header:end -->


A console bank management system in C: create accounts, deposit, withdraw, check balances and close accounts, with hidden PIN entry and SHA-256 PIN hashing. Accounts are saved to `accounts.dat` between runs.

---

<p align="center"><a href="https://chronicles-demos.vercel.app/bank-management-system/"><b>▶ Watch the demo video</b></a></p>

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
This project is a lightweight bank management system that demonstrates file-based data persistence, secure PIN handling (SHA-256), and common banking operations such as creating accounts, deposits, withdrawals, and balance enquiry.

---

## Features
- Hidden PIN entry (shown as `*`, Backspace works), confirmed twice when an account is opened
- PINs stored as SHA-256 hashes, never as plain digits
- Create accounts (savings or current), deposit, withdraw, check balance, close account
- Withdraw, balance and close all ask for the PIN
- Input is checked everywhere: letters instead of numbers just ask again
- File-based storage in `accounts.dat`, no database needed
- Works on Windows, Linux and macOS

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
├─ README.md            # Project documentation
```

---

## Installation
You need a C compiler and the OpenSSL development files (for SHA-256). It runs on Windows, Linux and macOS.

| System | Install | Build |
|---|---|---|
| Ubuntu / Debian | `sudo apt install build-essential libssl-dev` | `gcc bank.c -o bank -lcrypto` |
| macOS | `brew install openssl` | `gcc bank.c -o bank -I$(brew --prefix openssl)/include -L$(brew --prefix openssl)/lib -lcrypto` |
| Windows (MSYS2) | `pacman -S mingw-w64-ucrt-x86_64-gcc mingw-w64-ucrt-x86_64-openssl` | `gcc bank.c -o bank.exe -lcrypto` |

Then run `./bank` (or `bank.exe`) from this folder.

---

## Usage
1. Run the compiled binary.
2. Use the interactive menu to create accounts, deposit, withdraw, and view balances.
3. PIN entry is hidden and stored as a SHA-256 hash.

---

## Customization
- Limits such as `MAX_ACCOUNTS` and `PIN_LEN` are constants at the top of `bank.c`.
- PIN hashing is in `hashPIN()`, file storage in `saveAccountsToFile()` / `loadAccountsFromFile()`.

> **Security note:** this is a learning project. A 4-digit PIN hashed with plain SHA-256 can be guessed quickly by anyone who has `accounts.dat`, so never use a real bank PIN here.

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
